import ModuleTypes from "./Core/ModuleTypes.js";
import ModuleCore from "./Core/ModuleCore.js";

/**
 * Single number value.
 */
export default class ScalarModule extends ModuleCore {
	static type = "ScalarModule";
	static commands = {
		...super.commands,
		updateValue: "UPDATE_VALUE",
	};

	#value = 0;

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.updateValue,
			( { value } ) => this.updateValue( value )
		);
	}

	/**
	 * @param {number} value
	 * @param {boolean} [sync]
	 */
	updateValue ( value, sync = false ) {
		this.#value = value;
		this.onChange( this.commands.updateValue, { value: this.value } );

		if ( sync ) {
			this.output( this.commands.updateValue, { value } );
		}
	}

	/** @returns {number} */
	get value ( ) {
		return this.#value;
	}

	/** @returns {Object} */
	getState ( ) {
		return {
			...super.getState( ),
			value: this.#value,
		};
	}

	/** @param {Object} state */
	setState ( state ) {
		super.setState( state );
		if ( state.value !== undefined ) {
			this.updateValue( state.value );
		}
	}
}

ModuleTypes.register( ScalarModule );
