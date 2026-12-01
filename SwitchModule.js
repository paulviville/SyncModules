import ModuleTypes from "./Core/ModuleTypes.js";
import ModuleCore from "./Core/ModuleCore.js";

/**
 * Boolean value.
 */
export default class SwitchModule extends ModuleCore {
	static type = "SwitchModule";
	static commands = {
		...super.commands,
		toggle: "TOGGLE"
	}

	#value = false;

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.toggle,
			( { value } ) => this.toggle( value )
		);
	}

	/** @returns {boolean} */
	get value ( ) {
		return this.#value;
	}

	/**
	 * Sets the value ( despite the name, the value is explicit ).
	 * @param {boolean} value
	 * @param {boolean} [sync]
	 */
	toggle ( value, sync = false ) {
		this.#value = value;
		this.onChange( this.commands.toggle, { value } );

		if ( sync ) {
			this.output( this.commands.toggle, { value } );
		}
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
			this.toggle( state.value );
		}
	}
}

ModuleTypes.register( SwitchModule );
