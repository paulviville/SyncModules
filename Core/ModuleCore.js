import uuid from "./uuid.js";

/**
 * Message exchanged between peers for one module.
 * @typedef {Object} Payload
 * @property {string} moduleUUID - target module
 * @property {number} timestamp - ms, sender clock
 * @property {string} command - one of the module commands values
 * @property {Object} data - command dependent
 */

/**
 * Called when a command is received ( input ).
 * @callback CommandCallback
 * @param {Object} data - command data
 */

/**
 * Called after a local change, synced or not. Used by views / GUIs.
 * @callback ChangeCallback
 * @param {Object} data - same shape as the command data, ex: `{ value }` for updateValue
 * @param {string} change - name of the change ( commands value ), useful for commands.any
 */

/**
 * Base class of every synchronized module.
 *
 * A module holds a piece of shared state. Each change is a method `( value, sync = false )`:
 * it updates the state, calls the change callbacks ( onChange ), and if sync is true sends the
 * matching command ( output ). Received commands ( input ) call the same method with sync = false,
 * so a remote change never gets sent back.
 *
 * Subclasses:
 * - set `static type` and extend `static commands` ( `{ ...super.commands, myCommand: "MY_COMMAND" }` ),
 * - register command handlers in the constructor with setOnCommand,
 * - extend getState / setState calling super, guard every field with `!== undefined`,
 * - extend delete calling super.delete( sync ) last,
 * - call ModuleTypes.register( Class ) after the class.
 *
 * See Core/TemplateModule.js.
 */
export default class ModuleCore {
	static type = "ModuleCore";
	static commands = {
		/// change name: callbacks registered with it are called on every change
		any: "ANY",
		setState: "SET_STATE",
		setLabel: "SET_LABEL",
		setLock: "SET_LOCK",
	}

	#UUID;
	#label;
	#lock = false;

	#outputFn;
	#commandCallbacks = new Map( ); /// command -> [ CommandCallback ]
	#changeCallbacks = new Map( ); /// change -> [ ChangeCallback ]

	#registry;

	/**
	 * @param {string} [UUID] - random if omitted
	 * @param {string} [label] - type if omitted
	 */
	constructor ( UUID = uuid( ), label ) {
		this.#UUID = UUID;

		this.#label = label ?? this.type;

		this.setOnCommand( this.commands.setState, ( stateData ) => {
			this.setState( stateData );
		} );

		this.setOnCommand( this.commands.setLabel, ( { label } ) => {
			this.setLabel( label );
		} );

		this.setOnCommand( this.commands.setLock, ( { lock } ) => {
			this.setLock( lock );
		} );
	}

	/** @returns {string} */
	get UUID ( ) {
		return this.#UUID;
	}

	/** @returns {string} */
	get type ( ) {
		return this.constructor.type;
	}

	/**
	 * Commands of the module class, frozen.
	 * @returns {Object<string, string>}
	 */
	get commands ( ) {
		const commands = this.constructor.commands;
		if ( !Object.isFrozen( commands ) ) {
			Object.freeze( commands );
		}
		return commands;
	}

	/** @returns {import( "./ModulesRegistry.js" ).default|undefined} */
	get registry ( ) {
		return this.#registry;
	}

	/**
	 * @param {( payload: Payload ) => void} outputFn - sends payloads to the network
	 */
	setOutputFn ( outputFn ) {
		this.#outputFn = outputFn;
	}

	/**
	 * @param {import( "./ModulesRegistry.js" ).default} registry
	 */
	setRegistry ( registry ) {
		this.#registry = registry;
	}

	/**
	 * Applies a received payload. A failing handler is reported, never thrown:
	 * one malformed message must not take down a client or the server.
	 * @param {Payload} payload
	 */
	input ( payload ) {
		const { command, data } = this.decode( payload );

		try {
			this.onCommand( command, data );
		} catch ( error ) {
			console.error( `${ this.type } - ${ this.#UUID } - ${ command } failed`, error );
		}
	}

	/**
	 * Sends a command.
	 * @param {string} command
	 * @param {Object} data
	 */
	output ( command, data ) {
		const payload = this.encode( command, data );
		this.#outputFn?.( payload );
	}

	/// placeholders
	/**
	 * @param {Payload} payload
	 * @returns {{ command: string, data: Object }}
	 */
	decode ( payload ) {
		/// data -> commandDataDecoder( command, data )
		return payload;
	}

	/**
	 * @param {string} command
	 * @param {Object} data
	 * @returns {Payload}
	 */
	encode ( command, data ) {
		const payload = { moduleUUID: this.#UUID, timestamp: Date.now( ), command, data };
		/// data -> commandDataEncoder( command, data )
		return payload;
	}
	///

	/**
	 * Adds a handler for a received command.
	 * @param {string} command
	 * @param {CommandCallback} callback
	 * @returns {( ) => void} unsubscribe, removes this subscription only, safe to call twice
	 */
	setOnCommand ( command, callback ) {
		return this.#subscribe( this.#commandCallbacks, command, callback );
	}

	/**
	 * Removes one subscription of callback for command.
	 * @param {string} command
	 * @param {CommandCallback} callback
	 * @returns {boolean} true if a subscription was removed
	 */
	removeOnCommand ( command, callback ) {
		return this.#unsubscribe( this.#commandCallbacks, command, callback );
	}

	/**
	 * Calls the handlers of a received command.
	 * @param {string} command
	 * @param {Object} data
	 */
	onCommand ( command, data ) {
		const callbacks = this.#commandCallbacks.get( command );
		if ( callbacks ) {
			[ ...callbacks ].forEach( callback => callback( data ) );
		} else {
			console.warn( `${ this.type } - ${ this.#UUID }  - has no handler for ${ command }`);
		}
	}

	/**
	 * Adds a callback for a local change. Use commands.any to get every change.
	 * @param {string} change - commands value
	 * @param {ChangeCallback} callback
	 * @returns {( ) => void} unsubscribe, removes this subscription only, safe to call twice
	 */
	setOnChange ( change, callback ) {
		return this.#subscribe( this.#changeCallbacks, change, callback );
	}

	/**
	 * Removes one subscription of callback for change.
	 * @param {string} change
	 * @param {ChangeCallback} callback
	 * @returns {boolean} true if a subscription was removed
	 */
	removeOnChange ( change, callback ) {
		return this.#unsubscribe( this.#changeCallbacks, change, callback );
	}

	/**
	 * Calls the callbacks of change, then the commands.any callbacks.
	 * @param {string} change
	 * @param {*} data
	 */
	onChange ( change, data ) {
		const callbacks = this.#changeCallbacks.get( change );
		if ( callbacks ) {
			[ ...callbacks ].forEach( callback => callback( data, change ) );
		}

		const anyCallbacks = this.#changeCallbacks.get( this.commands.any );
		if ( anyCallbacks && change != this.commands.any ) {
			[ ...anyCallbacks ].forEach( callback => callback( data, change ) );
		}
	}

	/** @returns {string} */
	get label ( ) {
		return this.#label;
	}

	/**
	 * @param {string} label
	 * @param {boolean} [sync]
	 */
	setLabel ( label, sync = false ) {
		this.#label = label;

		this.onChange( this.commands.setLabel, { label: this.label } );

		if ( sync ) {
			this.output( this.commands.setLabel, { label: this.label } );
		}
	}

	/** @returns {boolean} */
	get lock ( ) {
		return this.#lock;
	}

	/**
	 * Lock flag, synced like any property. Advisory: a locked module still accepts changes,
	 * views, GUIs and controllers decide what locked means ( not pickable, read only ... ).
	 * @param {boolean} lock
	 * @param {boolean} [sync]
	 */
	setLock ( lock, sync = false ) {
		this.#lock = Boolean( lock );

		this.onChange( this.commands.setLock, { lock: this.lock } );

		if ( sync ) {
			this.output( this.commands.setLock, { lock: this.lock } );
		}
	}

	/**
	 * Full state, extend in children: `{ ...super.getState( ), myField }`.
	 * @returns {Object}
	 */
	getState ( ) {
		return { label: this.#label, lock: this.#lock };
	}

	/**
	 * Applies a full state, extend in children calling super.setState( state ) first.
	 * Fields can be missing ( states from older peers ): only defined fields are applied.
	 * @param {Object} state
	 */
	setState ( state ) {
		if ( state.label !== undefined ) {
			this.setLabel( state.label );
		}
		if ( state.lock !== undefined ) {
			this.setLock( state.lock );
		}
	}

	/**
	 * SET_STATE payload of the full state, sent to peers joining late.
	 * @returns {Payload}
	 */
	outputState ( ) {
		const state = this.getState( );
		return this.encode( this.commands.setState, state );
	}

	/**
	 * Called by the registry when the module is removed. Extend in children calling
	 * super.delete( sync ) last: it clears the change callbacks so views still holding
	 * the module are not called anymore.
	 * @param {boolean} [sync] - true when the removal is local and synced, false when received
	 */
	delete ( sync = false ) {
		this.#changeCallbacks.clear( );
	}

	/**
	 * @param {Map<string, Function[]>} callbacksMap
	 * @param {string} key - command or change
	 * @param {Function} callback
	 * @returns {( ) => void} unsubscribe
	 */
	#subscribe ( callbacksMap, key, callback ) {
		if ( !callbacksMap.has( key ) ) {
			callbacksMap.set( key, [ ] );
		}
		callbacksMap.get( key ).push( callback );

		let subscribed = true;
		return ( ) => {
			if ( subscribed ) {
				subscribed = false;
				this.#unsubscribe( callbacksMap, key, callback );
			}
		};
	}

	/**
	 * Removes the first subscription of callback, and the key once empty.
	 * @param {Map<string, Function[]>} callbacksMap
	 * @param {string} key - command or change
	 * @param {Function} callback
	 * @returns {boolean} true if a subscription was removed
	 */
	#unsubscribe ( callbacksMap, key, callback ) {
		const callbacks = callbacksMap.get( key );
		const index = callbacks?.indexOf( callback ) ?? -1;
		if ( index == -1 ) {
			return false;
		}

		callbacks.splice( index, 1 );
		if ( callbacks.length == 0 ) {
			callbacksMap.delete( key );
		}
		return true;
	}
}
