import ModuleTypes from "./Core/ModuleTypes.js";
import ModuleCore from "./Core/ModuleCore.js";

/**
 * Single string.
 */
export default class TextModule extends ModuleCore {
	static type = "TextModule";
	static commands = {
		...super.commands,
		updateText: "UPDATE_TEXT",
	}

	#text = "";

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.updateText,
			( { text } ) => this.updateText( text )
		);
	}

	/**
	 * @param {string} text
	 * @param {boolean} [sync]
	 */
	updateText ( text, sync = false ) {
		this.#text = text

		this.onChange( this.commands.updateText, { text: this.text } );

		if ( sync ) {
			this.output( this.commands.updateText, { text: this.text } );
		}
	}

	/** @returns {string} */
	get text ( ) {
		return this.#text;
	}

	/** @returns {Object} */
	getState ( ) {
		return {
			...super.getState( ),
			text: this.text,
		};
	}

	/** @param {Object} state */
	setState ( state ) {
		super.setState( state );
		if ( state.text !== undefined ) {
			this.updateText( state.text );
		}
	}
}

ModuleTypes.register( TextModule );
