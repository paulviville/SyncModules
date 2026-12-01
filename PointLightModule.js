import ModuleTypes from "./Core/ModuleTypes.js";
import LightModule from "./LightModule.js";

/**
 * Omnidirectional light at the module position.
 */
export default class PointLightModule extends LightModule {
	static type = "PointLightModule";
	static commands = {
		...super.commands,
		setDistance: "SET_DISTANCE",
		setDecay: "SET_DECAY",
	}

	#distance = 0;
	#decay = 2;

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.setDistance,
			( { distance } ) => this.setDistance( distance )
		);

		this.setOnCommand( this.commands.setDecay,
			( { decay } ) => this.setDecay( decay )
		);
	}

	/**
	 * @param {number} distance - 0: no limit
	 * @param {boolean} [sync]
	 */
	setDistance ( distance, sync = false ) {
		this.#distance = distance;

		this.onChange( this.commands.setDistance, { distance: this.distance } );

		if ( sync ) {
			this.output( this.commands.setDistance, { distance: this.distance } );
		}
	}

	/**
	 * @param {number} decay
	 * @param {boolean} [sync]
	 */
	setDecay ( decay, sync = false ) {
		this.#decay = decay;

		this.onChange( this.commands.setDecay, { decay: this.decay } );

		if ( sync ) {
			this.output( this.commands.setDecay, { decay: this.decay } );
		}
	}

	/** @returns {number} */
	get distance ( ) {
		return this.#distance;
	}

	/** @returns {number} */
	get decay ( ) {
		return this.#decay;
	}

	/** @returns {Object} */
	getState ( ) {
		return {
			...super.getState( ),
			distance: this.distance,
			decay: this.decay,
		}
	}

	/** @param {Object} state */
	setState ( state ) {
		super.setState( state );
		if ( state.distance !== undefined ) {
			this.setDistance( state.distance );
		}
		if ( state.decay !== undefined ) {
			this.setDecay( state.decay );
		}
	}
}

ModuleTypes.register( PointLightModule );
