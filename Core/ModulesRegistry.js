import ModuleCore from "./ModuleCore.js";
import ModuleTypes from "./ModuleTypes.js";

/**
 * Module holding every module of an instance, itself synchronized under a fixed UUID.
 *
 * Creates modules from their type name ( ModuleTypes ), gives them the registry output and
 * removes them. Views / GUIs listen to commands.addModule and commands.removeModule changes.
 * Only types imported somewhere are known: import SyncModules/index.js to get all of them.
 */
export default class ModulesRegistry extends ModuleCore {
	static type = "ModulesRegistry";
	static UUID = "00000000-0000-0000-0000-000000000000";
	static commands = {
		...super.commands,
		addModule: "ADD_MODULE",
		removeModule: "REMOVE_MODULE",
	}

	#modules = new Map( ); /// UUID -> module
	#outputFn;

	/**
	 * @param {( payload: import( "./ModuleCore.js" ).Payload ) => void} [outputFn] - sends payloads of the registry and of every module
	 */
	constructor ( outputFn ) {
		super ( ModulesRegistry.UUID );

		this.#modules.set( this.UUID, this );

		this.setOutputFn( outputFn );

		this.setOnCommand( this.commands.addModule, ( data ) => this.onAddModule( data ) );
		this.setOnCommand( this.commands.removeModule, ( data ) => this.onRemoveModule( data ) );
	}

	/**
	 * Sets the output of the registry and of every module, current and future.
	 * @param {( payload: import( "./ModuleCore.js" ).Payload ) => void} outputFn
	 */
	setOutputFn ( outputFn ) {
		super.setOutputFn( outputFn );
		this.#outputFn = outputFn;
	}

	/**
	 * ADD_MODULE handler.
	 * @param {{ type: string, UUID: string, label?: string }} data
	 */
	onAddModule ( data ) {
		const { type, UUID, label } = data;
		this.addModule( type, UUID, false, label );
	}

	/**
	 * REMOVE_MODULE handler.
	 * @param {{ UUID: string }} data
	 */
	onRemoveModule ( data ) {
		const { UUID } = data;
		this.removeModule( UUID );
	}

	/**
	 * Creates a module, or returns the existing one with that UUID.
	 * @param {string} type - registered module type
	 * @param {string} UUID
	 * @param {boolean} [sync]
	 * @param {string} [label] - type if omitted
	 * @returns {ModuleCore|undefined} undefined if the type is unknown
	 */
	addModule ( type, UUID, sync = false, label ) {
		const existing = this.#modules.get( UUID );
		if ( existing ) {
			return existing;
		}

		const constructor = ModuleTypes.get( type );
		if ( constructor === undefined ) {
			console.warn( `ModulesRegistry.addModule - unknown type ${ type }` );
			return;
		}

		const module = new constructor( UUID, label );
		/// closure: a later setOutputFn reaches existing modules
		module.setOutputFn( ( payload ) => this.#outputFn?.( payload ) );
		module.setRegistry( this );

		this.#modules.set( module.UUID, module );

		const moduleData = { type, UUID: module.UUID };
		if ( label !== undefined ) {
			moduleData.label = label;
		}

		if ( sync ) {
			this.output( this.commands.addModule, moduleData );
		}

		this.onChange( this.commands.addModule, moduleData );

		return module;
	}

	/**
	 * Removes a module. commands.removeModule change callbacks run before the module is deleted.
	 * @param {string} UUID
	 * @param {boolean} [sync]
	 */
	removeModule ( UUID, sync = false ) {
		const module = this.#modules.get( UUID );
		if ( module === undefined || module === this ) {
			return;
		}

		this.onChange( this.commands.removeModule, { UUID: module.UUID } );

		module.delete( sync );
		this.#modules.delete( UUID );

		if ( sync ) {
			this.output( this.commands.removeModule, { UUID } );
		}
	}

	/**
	 * Every module by UUID, the registry included. Do not modify.
	 * @returns {Map<string, ModuleCore>}
	 */
	get modules ( ) {
		return this.#modules;
	}

	/** @returns {string[]} UUIDs of every module, the registry included */
	get modulesList ( ) {
		return [ ...this.#modules.keys( ) ];
	}

	/**
	 * @param {string} moduleUUID
	 * @returns {ModuleCore|undefined}
	 */
	getModule ( moduleUUID ) {
		return this.#modules.get( moduleUUID );
	}

	/**
	 * @returns {{ modulesData: Array<{ UUID: string, type: string }> }}
	 */
	getState ( ) {
		const modulesData = [];
		for ( const [ UUID, module ] of this.#modules ) {
			if ( module === this ) {
				continue;
			}

			modulesData.push( { UUID, type: module.type } );
		}

		return { modulesData };
	}

	/**
	 * Adds the modules of the state. Modules absent from the state are kept: joining clients
	 * send their own registry state, which must not clear the instance.
	 * @param {{ modulesData?: Array<{ UUID: string, type: string }> }} state
	 */
	setState ( state ) {
		for ( const { UUID, type } of state.modulesData ?? [ ] ) {
			this.addModule( type, UUID );
		}
	}
}
