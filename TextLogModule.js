import ModuleTypes from "./Core/ModuleTypes.js";
import ModuleCore from "./Core/ModuleCore.js";
import uuid from "./Core/uuid.js";

/**
 * @typedef {Object} TextLog
 * @property {string} UUID - entry UUID
 * @property {string} text
 * @property {string} id - author: the TextLogModule instance that added the entry
 */

/**
 * Ordered list of text entries ( chat, log ).
 */
export default class TextLogModule extends ModuleCore {
	static type = "TextLogModule";
	static commands = {
		...super.commands,
		addText: "ADD_TEXT",
		removeText: "REMOVE_TEXT",
		updateText: "UPDATE_TEXT",
		clear: "CLEAR",
	}

	#id = uuid( ); /// Individual ID, not synchronized
	#textLogs = new Map( ); /// textUUID -> TextLog
	#textList = [ ]; /// ordered list of textUUIDs

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.addText,
			( { textLog } ) => this.#addText( textLog )
		);
		this.setOnCommand( this.commands.removeText,
			( { textLog } ) => this.removeText( textLog )
		);
		this.setOnCommand( this.commands.updateText,
			( { textLog } ) => this.updateText( textLog )
		);
		this.setOnCommand( this.commands.clear,
			( ) => this.clear( )
		);
	}

	/** @returns {TextLog[]} copies, in order */
	get textLogs ( ) {
		return this.#textList.map( UUID => this.getTextLog( UUID ) );
	}

	/**
	 * @param {string} textUUID
	 * @returns {TextLog} copy
	 */
	getTextLog ( textUUID ) {
		return { ...this.#textLogs.get( textUUID ) };
	}

	/**
	 * Adds an entry authored by this instance.
	 * @param {string} text
	 * @param {boolean} [sync]
	 */
	addText ( text, sync = false ) {
		const textLog = {
			UUID: uuid( ),
			text: text,
			id: this.#id,
		};
		this.#addText( textLog, sync );
	}

	/**
	 * Adds or replaces an entry, keeping its author. Also used for received entries.
	 * @param {TextLog} textLog
	 * @param {boolean} [sync]
	 */
	#addText ( textLog, sync = false ) {
		const { UUID, text, id } = textLog;

		if ( !this.#textLogs.has( UUID ) ) {
			this.#textList.push( UUID );
		}
		this.#textLogs.set( UUID, { UUID, text, id } );

		this.onChange( this.commands.addText, { textLog: this.getTextLog( UUID ) } );

		if ( sync ) {
			this.output( this.commands.addText, { textLog: this.getTextLog( UUID ) } );
		}
	}

	/**
	 * @param {{ UUID: string }} textLog
	 * @param {boolean} [sync]
	 */
	removeText ( textLog, sync = false ) {
		const { UUID } = textLog;

		if ( !this.#textLogs.has( UUID ) ) {
			return;
		}

		this.#textList = this.#textList.filter( logUUID => logUUID != UUID );
		this.#textLogs.delete( UUID );

		this.onChange( this.commands.removeText, { textLog: { UUID } } );

		if ( sync ) {
			this.output( this.commands.removeText, { textLog: { UUID } } );
		}
	}

	/**
	 * Changes the text of an entry, the author is kept.
	 * @param {{ UUID: string, text: string }} textLog
	 * @param {boolean} [sync]
	 */
	updateText ( textLog, sync = false ) {
		const { UUID, text } = textLog;

		const previous = this.#textLogs.get( UUID );
		if ( previous === undefined ) {
			return;
		}

		this.#textLogs.set( UUID, { ...previous, text } );

		this.onChange( this.commands.updateText, { textLog: this.getTextLog( UUID ) } );

		if ( sync ) {
			this.output( this.commands.updateText, { textLog: this.getTextLog( UUID ) } );
		}
	}

	/**
	 * Removes every entry.
	 * @param {boolean} [sync]
	 */
	clear ( sync = false ) {
		this.#textLogs.clear( );
		this.#textList.length = 0;

		this.onChange( this.commands.clear, { } );
		if ( sync ) {
			this.output( this.commands.clear, { } );
		}
	}

	/** @returns {Object} */
	getState ( ) {
		return {
			...super.getState( ),
			textLogs: this.textLogs,
		};
	}

	/**
	 * Replaces every entry.
	 * @param {Object} state
	 */
	setState ( state ) {
		super.setState( state );
		if ( state.textLogs !== undefined ) {
			this.clear( );
			for ( const textLog of state.textLogs ) {
				/// old peers could send null entries for removed texts
				if ( textLog ) {
					this.#addText( textLog );
				}
			}
		}
	}
}

ModuleTypes.register( TextLogModule );
