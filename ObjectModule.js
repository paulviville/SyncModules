import ModuleTypes from "./Core/ModuleTypes.js";
import TransformModule from "./TransformModule.js";

const rootUUID = "00000000-0000-0000-0000-000000000000";

/**
 * Node of the scene graph: a transform with a parent and children.
 * Children are other ObjectModules of the same registry, by UUID. A module without parent has
 * the root UUID ( the registry UUID ) as parent.
 */
export default class ObjectModule extends TransformModule {
	static type = "ObjectModule";

	static commands = {
		...super.commands,
		addChildren: "ADD_CHILDREN",
		removeChildren: "REMOVE_CHILDREN",
	};

	/// local changes, not commands: notified with setOnChange, never sent
	static changes = Object.freeze( {
		setParent: "SET_PARENT", /// data { parent }, set by the parent addChildren / removeChildren
	} );

	#parent = rootUUID;
	#children = new Set( ); /// children modules UUID

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.addChildren,
			( { children } ) => this.addChildren( children )
		);

		this.setOnCommand( this.commands.removeChildren,
			( { children } ) => this.removeChildren( children )
		);
	}

	/** @returns {string[]} children UUIDs, copy */
	get children ( ) {
		return [ ...this.#children ];
	}

	/** @returns {string} parent UUID, root UUID if none */
	get parent ( ) {
		return this.#parent;
	}

	/**
	 * Internal: only set by the parent's addChildren / removeChildren.
	 * Notifies ObjectModule.changes.setParent.
	 * @param {string} parentUUID
	 */
	set _parent ( parentUUID ) {
		if ( parentUUID == this.#parent ) {
			return;
		}

		this.#parent = parentUUID;
		this.onChange( ObjectModule.changes.setParent, { parent: parentUUID } );
	}

	/** @returns {boolean} duck typing for scene graph members */
	get isObject ( ) {
		return true;
	}

	/**
	 * Adds children. A child already under another parent is moved ( removed from the previous
	 * parent locally, every peer applies the same command ). Ignored: self, unknown or non
	 * ObjectModule UUIDs, and ancestors ( would create a cycle ).
	 * @param {string[]} children - module UUIDs
	 * @param {boolean} [sync]
	 */
	addChildren ( children, sync = false ) {
		const addedChildren = [ ];

		for ( const child of children ) {
			if ( child == this.UUID || this.#isAncestor( child ) ) {
				continue;
			}

			const module = this.registry?.getModule( child );
			if ( !module?.isObject ) {
				continue;
			}

			if ( module.parent != rootUUID && module.parent != this.UUID ) {
				const previousParent = this.registry.getModule( module.parent );
				if ( previousParent && #detachChild in previousParent ) {
					previousParent.#detachChild( child );
				}
			}

			module._parent = this.UUID;
			addedChildren.push( child );
			this.#children.add( child );
		}

		this.onChange( this.commands.addChildren, { children: addedChildren } );

		if ( sync ) {
			this.output( this.commands.addChildren, { children: addedChildren } );
		}
	}

	/**
	 * Removes children, they go back to the root.
	 * @param {string[]} children - module UUIDs
	 * @param {boolean} [sync]
	 */
	removeChildren ( children, sync = false ) {
		const removedChildren = [ ];

		for ( const child of children ) {
			if ( !this.#children.has( child ) ) {
				continue;
			}

			const module = this.registry?.getModule( child );
			if ( module ) {
				module._parent = rootUUID;
			}
			removedChildren.push( child );
			this.#children.delete( child );
		}

		this.onChange( this.commands.removeChildren, { children: removedChildren } );

		if ( sync ) {
			this.output( this.commands.removeChildren, { children: removedChildren } );
		}
	}

	/** @returns {Object} */
	getState ( ) {
		return {
			...super.getState( ),
			children: this.children,
		}
	}

	/** @param {Object} state */
	setState ( state ) {
		super.setState( state );
		if ( state.children !== undefined ) {
			this.addChildren( state.children );
		}
	}

	/**
	 * Detaches from the parent and releases the children.
	 * @param {boolean} [sync] - true only for a local synced removal: received removals are
	 * applied locally by every peer and must not be sent back
	 */
	delete ( sync = false ) {
		if ( this.parent != rootUUID ) {
			const parentModule = this.registry?.getModule( this.parent );
			parentModule?.removeChildren( [ this.UUID ], sync );
		}

		this.removeChildren( this.children, sync );

		super.delete( sync );
	}

	/**
	 * Local removal from the children set, without sync ( the child is being moved ).
	 * @param {string} child
	 */
	#detachChild ( child ) {
		if ( this.#children.delete( child ) ) {
			this.onChange( this.commands.removeChildren, { children: [ child ] } );
		}
	}

	/**
	 * @param {string} UUID
	 * @returns {boolean} true if UUID is this module's parent, grand parent, ...
	 */
	#isAncestor ( UUID ) {
		const visited = new Set( );
		let current = this.#parent;
		while ( current != rootUUID && current !== undefined && !visited.has( current ) ) {
			if ( current == UUID ) {
				return true;
			}
			visited.add( current );
			current = this.registry?.getModule( current )?.parent;
		}
		return false;
	}
}

ModuleTypes.register( ObjectModule );
