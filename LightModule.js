import ModuleTypes from "./Core/ModuleTypes.js";
import ObjectModule from "./ObjectModule.js";

/**
 * Abstract light: color and intensity. Not registered, use a concrete light type.
 */
export default class LightModule extends ObjectModule {
	static type = "LightModule";
	static commands = {
		...super.commands,
		setColor: "SET_COLOR",
		setIntensity: "SET_INTENSITY",
	}

	#color = [ 1, 1, 1 ];
	#intensity = 1;

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.setColor,
			( { color } ) => this.setColor( color )
		);

		this.setOnCommand( this.commands.setIntensity,
			( { intensity } ) => this.setIntensity( intensity )
		);
	}

	/**
	 * @param {number[]} color - rgb, 0 to 1
	 * @param {boolean} [sync]
	 */
	setColor ( color, sync = false ) {
		this.#color.forEach( ( _, i ) => this.#color[ i ] = color[ i ] || 0 );

		this.onChange( this.commands.setColor, { color: this.color } );

		if ( sync ) {
			this.output( this.commands.setColor, { color: this.color } );
		}
	}

	/**
	 * @param {number} intensity
	 * @param {boolean} [sync]
	 */
	setIntensity ( intensity, sync = false ) {
		this.#intensity = intensity;

		this.onChange( this.commands.setIntensity, { intensity: this.intensity } );

		if ( sync ) {
			this.output( this.commands.setIntensity, { intensity: this.intensity } );
		}
	}

	/** @returns {number[]} copy */
	get color ( ) {
		return [ ...this.#color ];
	}

	/** @returns {number} */
	get intensity ( ) {
		return this.#intensity;
	}

	/** @returns {Object} */
	getState ( ) {
		return {
			...super.getState( ),
			color: this.color,
			intensity: this.intensity,
		}
	}

	/** @param {Object} state */
	setState ( state ) {
		super.setState( state );
		if ( state.color !== undefined ) {
			this.setColor( state.color );
		}
		if ( state.intensity !== undefined ) {
			this.setIntensity( state.intensity );
		}
	}
}

/// Abstract type, skip register
// ModuleTypes.register( LightModule );
