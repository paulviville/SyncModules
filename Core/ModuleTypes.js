import ModuleCore from "./ModuleCore.js";

const types = new Map( ); /// type -> module class

/**
 * Registry of module classes by type name, used by ModulesRegistry to create modules.
 * Each module file registers its class when imported.
 */
const ModuleTypes = {
	/**
	 * Registers a module class under its static type.
	 * Registering the same class again is a no-op ( a file imported twice ).
	 * @param {typeof ModuleCore} Module
	 * @returns {typeof ModuleCore} Module
	 * @throws {Error} if another class already uses the type
	 */
	register ( Module ) {
		const type = Module.type;
		const registered = types.get( type );

		if ( registered === Module ) {
			return Module;
		}

		if ( registered !== undefined ) {
			throw new Error( `ModuleTypes.register: ${ type } is already registered by another class` );
		}

		types.set( type, Module );
		return Module;
	},

	/**
	 * @param {string} type
	 * @returns {typeof ModuleCore|undefined}
	 */
	get ( type ) {
		return types.get( type );
	},

	/**
	 * @param {string} type
	 * @returns {boolean}
	 */
	has ( type ) {
		return types.has( type );
	},

	/** @returns {string[]} registered type names */
	get list ( ) {
		return [ ...types.keys( ) ];
	}
}

ModuleTypes.register( ModuleCore );

export default ModuleTypes;
