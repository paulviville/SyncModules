import ModuleTypes from "./Core/ModuleTypes.js";
import AudioModule from "./AudioModule.js";

/// Web Audio PannerNode distance models
const DISTANCE_MODELS = Object.freeze( [ "linear", "inverse", "exponential" ] );

/**
 * @typedef {Object} DirectionalCone - Web Audio PannerNode cone, around the module +Z axis
 * @property {number} innerAngle - degrees, full volume inside
 * @property {number} outerAngle - degrees, outerGain outside
 * @property {number} outerGain - 0 to 1
 */

/**
 * Audio spatialized at the module position ( three.js PositionalAudio, Web Audio PannerNode ):
 * distance attenuation and directional cone.
 */
export default class PositionalAudioModule extends AudioModule {
	static type = "PositionalAudioModule";

	static distanceModels = DISTANCE_MODELS;

	static commands = {
		...super.commands,
		setRefDistance: "SET_REF_DISTANCE",
		setMaxDistance: "SET_MAX_DISTANCE",
		setRolloffFactor: "SET_ROLLOFF_FACTOR",
		setDistanceModel: "SET_DISTANCE_MODEL",
		setDirectionalCone: "SET_DIRECTIONAL_CONE",
	};

	/// local changes, not commands: notified with setOnChange, never sent
	static changes = Object.freeze( {
		...super.changes,
		showHelper: "SHOW_HELPER", /// data { visible }, cone helper of the views
	} );

	#refDistance = 1;
	#maxDistance = 10000;
	#rolloffFactor = 1;
	#distanceModel = "inverse";
	/** @type {DirectionalCone} */
	#cone = { innerAngle: 360, outerAngle: 360, outerGain: 0 };
	#helperVisible = true;

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.setRefDistance,
			( { refDistance } ) => this.setRefDistance( refDistance )
		);

		this.setOnCommand( this.commands.setMaxDistance,
			( { maxDistance } ) => this.setMaxDistance( maxDistance )
		);

		this.setOnCommand( this.commands.setRolloffFactor,
			( { rolloffFactor } ) => this.setRolloffFactor( rolloffFactor )
		);

		this.setOnCommand( this.commands.setDistanceModel,
			( { distanceModel } ) => this.setDistanceModel( distanceModel )
		);

		this.setOnCommand( this.commands.setDirectionalCone,
			( { cone } ) => this.setDirectionalCone( cone )
		);
	}

	/** @returns {number} distance at which the attenuation starts */
	get refDistance ( ) {
		return this.#refDistance;
	}

	/** @returns {number} distance after which the volume stops decreasing ( linear model: silent ) */
	get maxDistance ( ) {
		return this.#maxDistance;
	}

	/** @returns {number} attenuation speed */
	get rolloffFactor ( ) {
		return this.#rolloffFactor;
	}

	/** @returns {"linear"|"inverse"|"exponential"} */
	get distanceModel ( ) {
		return this.#distanceModel;
	}

	/** @returns {DirectionalCone} copy */
	get cone ( ) {
		return { ...this.#cone };
	}

	/** @returns {boolean} local, not synced */
	get helperVisible ( ) {
		return this.#helperVisible;
	}

	/**
	 * @param {number} refDistance
	 * @param {boolean} [sync]
	 */
	setRefDistance ( refDistance, sync = false ) {
		this.#refDistance = refDistance;

		this.onChange( this.commands.setRefDistance, { refDistance: this.refDistance } );

		if ( sync ) {
			this.output( this.commands.setRefDistance, { refDistance: this.refDistance } );
		}
	}

	/**
	 * @param {number} maxDistance
	 * @param {boolean} [sync]
	 */
	setMaxDistance ( maxDistance, sync = false ) {
		this.#maxDistance = maxDistance;

		this.onChange( this.commands.setMaxDistance, { maxDistance: this.maxDistance } );

		if ( sync ) {
			this.output( this.commands.setMaxDistance, { maxDistance: this.maxDistance } );
		}
	}

	/**
	 * @param {number} rolloffFactor
	 * @param {boolean} [sync]
	 */
	setRolloffFactor ( rolloffFactor, sync = false ) {
		this.#rolloffFactor = rolloffFactor;

		this.onChange( this.commands.setRolloffFactor, { rolloffFactor: this.rolloffFactor } );

		if ( sync ) {
			this.output( this.commands.setRolloffFactor, { rolloffFactor: this.rolloffFactor } );
		}
	}

	/**
	 * Unknown models are ignored with a warning.
	 * @param {"linear"|"inverse"|"exponential"} distanceModel
	 * @param {boolean} [sync]
	 */
	setDistanceModel ( distanceModel, sync = false ) {
		if ( !DISTANCE_MODELS.includes( distanceModel ) ) {
			console.warn( `PositionalAudioModule - ${ this.UUID } - unknown distance model ${ distanceModel }` );
			return;
		}

		this.#distanceModel = distanceModel;

		this.onChange( this.commands.setDistanceModel, { distanceModel: this.distanceModel } );

		if ( sync ) {
			this.output( this.commands.setDistanceModel, { distanceModel: this.distanceModel } );
		}
	}

	/**
	 * Missing fields keep their value.
	 * @param {Partial<DirectionalCone>} cone
	 * @param {boolean} [sync]
	 */
	setDirectionalCone ( cone, sync = false ) {
		this.#cone = { ...this.#cone, ...cone };

		this.onChange( this.commands.setDirectionalCone, { cone: this.cone } );

		if ( sync ) {
			this.output( this.commands.setDirectionalCone, { cone: this.cone } );
		}
	}

	/**
	 * Local only: notifies PositionalAudioModule.changes.showHelper, never sent.
	 * @param {boolean} visible
	 */
	showHelper ( visible ) {
		this.#helperVisible = visible;

		this.onChange( PositionalAudioModule.changes.showHelper, { visible } );
	}

	/** @returns {Object} */
	getState ( ) {
		return {
			...super.getState( ),
			refDistance: this.refDistance,
			maxDistance: this.maxDistance,
			rolloffFactor: this.rolloffFactor,
			distanceModel: this.distanceModel,
			cone: this.cone,
		};
	}

	/** @param {Object} state */
	setState ( state ) {
		super.setState( state );
		if ( state.refDistance !== undefined ) {
			this.setRefDistance( state.refDistance );
		}
		if ( state.maxDistance !== undefined ) {
			this.setMaxDistance( state.maxDistance );
		}
		if ( state.rolloffFactor !== undefined ) {
			this.setRolloffFactor( state.rolloffFactor );
		}
		if ( state.distanceModel !== undefined ) {
			this.setDistanceModel( state.distanceModel );
		}
		if ( state.cone !== undefined ) {
			this.setDirectionalCone( state.cone );
		}
	}
}

ModuleTypes.register( PositionalAudioModule );
