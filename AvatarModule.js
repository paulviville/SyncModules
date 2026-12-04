import ModuleTypes from "./Core/ModuleTypes.js";
import ObjectModule from "./ObjectModule.js";

/**
 * @typedef {Object} Pose
 * @property {number[]} translation - vec3, in the avatar space
 * @property {number[]} rotation - quaternion [ x, y, z, w ], in the avatar space
 */

/**
 * @typedef {Object} AvatarPose - missing roles are unchanged, null: not tracked
 * @property {Pose|null} [head]
 * @property {Pose|null} [left]
 * @property {Pose|null} [right]
 */

/**
 * Tracked user ( VR headset and hands ) placed in the scene graph.
 *
 * Each role ( head, left, right, chest ) is a child ObjectModule, the "part", assigned with setParts.
 * The part transform is the pose of the role: updatePose sets it on every peer and on the server,
 * without sending the part transforms, so a whole avatar moves with one command.
 * What a part looks like is up to its own children ( primitives, meshes, ... ), placed with an
 * offset under the part.
 *
 * The chest is not tracked: it follows the head translation, turning only around the vertical axis.
 */
export default class AvatarModule extends ObjectModule {
	static type = "AvatarModule";

	static commands = {
		...super.commands,
		setParts: "SET_PARTS",
		setTracked: "SET_TRACKED",
		updatePose: "UPDATE_POSE",
	};

	static roles = Object.freeze( {
		head: "head",
		left: "left",
		right: "right",
		chest: "chest",
	} );

	/// roles set by updatePose
	static trackedRoles = Object.freeze( [ "head", "left", "right" ] );

	#parts = { head: null, left: null, right: null, chest: null }; /// role -> child UUID or null
	#tracked = { head: false, left: false, right: false }; /// role -> boolean

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.setParts,
			( { parts } ) => this.setParts( parts )
		);

		this.setOnCommand( this.commands.setTracked,
			( { tracked } ) => this.setTracked( tracked )
		);

		this.setOnCommand( this.commands.updatePose,
			( { pose } ) => this.updatePose( pose )
		);

		/// a part removed or moved to another parent loses its role, on every peer
		this.setOnChange( this.commands.removeChildren,
			( { children } ) => this.#releaseParts( children )
		);
	}

	/** @returns {Object<string, string|null>} role -> child UUID, copy */
	get parts ( ) {
		return { ...this.#parts };
	}

	/** @returns {Object<string, boolean>} role -> tracked, copy */
	get tracked ( ) {
		return { ...this.#tracked };
	}

	/** @returns {Object<string, string>} same as AvatarModule.roles */
	get roles ( ) {
		return AvatarModule.roles;
	}

	/**
	 * @param {string} role - one of roles
	 * @returns {ObjectModule|undefined} the part module of the role
	 */
	getPart ( role ) {
		const UUID = this.#parts[ role ];
		if ( !UUID ) {
			return undefined;
		}
		return this.registry?.getModule( UUID );
	}

	/**
	 * Assigns child modules to roles. A module that is not a child yet is added as a child, locally:
	 * every peer applies the same command. Unknown roles are ignored with a warning.
	 * @param {Object<string, string|null>} parts - role -> module UUID, null to unassign, missing roles unchanged
	 * @param {boolean} [sync]
	 */
	setParts ( parts, sync = false ) {
		const changed = { };

		for ( const [ role, UUID ] of Object.entries( parts ) ) {
			if ( !( role in this.#parts ) ) {
				console.warn( `AvatarModule.setParts - unknown role ${ role }` );
				continue;
			}

			if ( UUID && !this.children.includes( UUID ) ) {
				this.addChildren( [ UUID ] );
			}

			this.#parts[ role ] = UUID ?? null;
			changed[ role ] = UUID ?? null;
		}

		this.onChange( this.commands.setParts, { parts: changed } );

		if ( sync ) {
			this.output( this.commands.setParts, { parts: changed } );
		}
	}

	/**
	 * Unknown roles are ignored.
	 * @param {Object<string, boolean>} tracked - role -> tracked, missing roles unchanged
	 * @param {boolean} [sync]
	 */
	setTracked ( tracked, sync = false ) {
		const changed = { };

		for ( const [ role, value ] of Object.entries( tracked ) ) {
			if ( !( role in this.#tracked ) ) {
				continue;
			}

			this.#tracked[ role ] = !!value;
			changed[ role ] = !!value;
		}

		this.onChange( this.commands.setTracked, { tracked: changed } );

		if ( sync ) {
			this.output( this.commands.setTracked, { tracked: changed } );
		}
	}

	/**
	 * Sets the part transforms ( translation and rotation, scale is kept ) without sending them,
	 * places the chest from the head and updates the tracked roles ( notified, not sent: every peer
	 * derives them from the pose ).
	 * @param {AvatarPose} pose
	 * @param {boolean} [sync]
	 */
	updatePose ( pose, sync = false ) {
		const applied = { };
		const tracked = { };

		for ( const role of AvatarModule.trackedRoles ) {
			const rolePose = pose[ role ];
			if ( rolePose === undefined ) {
				continue;
			}

			if ( rolePose === null ) {
				applied[ role ] = null;
				tracked[ role ] = false;
				continue;
			}

			const { translation, rotation } = rolePose;
			applied[ role ] = { translation: [ ...translation ], rotation: [ ...rotation ] };
			tracked[ role ] = true;

			this.getPart( role )?.updateTransform( applied[ role ] );
		}

		if ( applied.head ) {
			this.getPart( AvatarModule.roles.chest )?.updateTransform( AvatarModule.chestPose( applied.head ) );
		}

		const trackedChanged = Object.keys( tracked ).some( role => tracked[ role ] != this.#tracked[ role ] );
		if ( trackedChanged ) {
			this.setTracked( tracked );
		}

		this.onChange( this.commands.updatePose, { pose: applied } );

		if ( sync ) {
			this.output( this.commands.updatePose, { pose: applied } );
		}
	}

	/** @returns {Object} */
	getState ( ) {
		return {
			...super.getState( ),
			parts: this.parts,
			tracked: this.tracked,
		};
	}

	/** @param {Object} state */
	setState ( state ) {
		super.setState( state );
		if ( state.parts !== undefined ) {
			this.setParts( state.parts );
		}
		if ( state.tracked !== undefined ) {
			this.setTracked( state.tracked );
		}
	}

	/**
	 * Chest pose from the head pose: same translation, rotation around the vertical axis only,
	 * identity when the head looks toward -z. Undefined when looking straight up or down.
	 * @param {Pose} head
	 * @returns {Pose}
	 */
	static chestPose ( head ) {
		const [ x, y, z, w ] = head.rotation;
		/// back ( 0, 0, 1 ) rotated by the head, projected on the floor: a rotation of yaw around y
		/// sends ( 0, 0, 1 ) to ( sin yaw, 0, cos yaw )
		const backX = 2 * ( x * z + w * y );
		const backZ = 1 - 2 * ( x * x + y * y );
		const yaw = Math.atan2( backX, backZ );

		return {
			translation: [ ...head.translation ],
			rotation: [ 0, Math.sin( yaw / 2 ), 0, Math.cos( yaw / 2 ) ],
		};
	}

	/**
	 * Unassigns the roles of children that left the avatar, locally.
	 * @param {string[]} children - module UUIDs
	 */
	#releaseParts ( children ) {
		const released = { };
		for ( const [ role, UUID ] of Object.entries( this.#parts ) ) {
			if ( UUID && children.includes( UUID ) ) {
				released[ role ] = null;
			}
		}

		if ( Object.keys( released ).length ) {
			this.setParts( released );
		}
	}
}

ModuleTypes.register( AvatarModule );
