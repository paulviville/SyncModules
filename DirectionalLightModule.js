import ModuleTypes from "./Core/ModuleTypes.js";
import LightModule from "./LightModule.js";

/**
 * Parallel light from the module position toward target, given in the module space
 * ( it turns with the module ). [ 0, 0, 0 ], the default, shines along the local -Y axis ( down ).
 */
export default class DirectionalLightModule extends LightModule {
	static type = "DirectionalLightModule";
	static commands = {
		...super.commands,
		setTarget: "SET_TARGET",
	}

	#target = [ 0, 0, 0 ];

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.setTarget,
			( { target } ) => this.setTarget( target )
		);
	}

	/**
	 * @param {number[]} target - vec3
	 * @param {boolean} [sync]
	 */
	setTarget ( target, sync = false ) {
		this.#target.forEach( ( _, i ) => this.#target[ i ] = target[ i ] || 0 );
		this.onChange( this.commands.setTarget, { target: this.target } );

		if ( sync ) {
			this.output( this.commands.setTarget, { target: this.target } );
		}
	}

	/** @returns {number[]} copy */
	get target ( ) {
		return [ ...this.#target ];
	}

	/** @returns {Object} */
	getState ( ) {
		return {
			...super.getState( ),
			target: this.target,
		}
	}

	/** @param {Object} state */
	setState ( state ) {
		super.setState( state );
		if ( state.target !== undefined ) {
			this.setTarget( state.target );
		}
	}
}

ModuleTypes.register( DirectionalLightModule );
