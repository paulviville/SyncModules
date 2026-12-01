/*
	Template to copy to add a new module.

	1. Extend ModuleCore ( or a child of ModuleCore ), set the type, inherit the commands and add yours.
	2. In the constructor, add one command handler per command.
	3. Write one method per synchronized property: `setX ( value, sync = false )`.
	   Convention: onChange data and command data have the same shape ( `{ x }` ).
	4. Extend getState / setState, always calling super; guard each field with `!== undefined`
	   ( states from older peers may not have it ).
	5. Extend delete if the module holds references, calling super.delete( sync ) last.
	6. Register the class in ModuleTypes and add the file to SyncModules/index.js.
*/

import ModuleTypes from "./ModuleTypes.js";
import ModuleCore from "./ModuleCore.js";

/**
 * Example module synchronizing one string property.
 * Not registered, only an example.
 */
export default class TemplateModule extends ModuleCore {
	/// module type, unique, used on the network to create the module
	static type = "TemplateModule";

	/// inherit parent commands and add your own, values are sent on the network: never rename
	static commands = {
		...super.commands,
		templateCommand: "TEMPLATE_COMMAND",
	};

	/// new properties of the module type
	#templateProperty = "templateProperty";

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		/// call the parent constructor
		super( UUID, label );

		/// one handler per new command, calling the method without sync
		this.setOnCommand( this.commands.templateCommand,
			( templateData ) => this.templateMethod( templateData )
		);
	}

	/**
	 * Sets the property.
	 * @param {{ templateProperty: string }} templateData - same shape as the command data
	 * @param {boolean} [sync] - send the command to the other peers
	 */
	templateMethod ( templateData, sync = false ) {
		/// extract the properties to change from the data
		const { templateProperty } = templateData;
		if ( templateProperty === undefined ) {
			return;
		}

		this.#templateProperty = templateProperty;

		/// call the change callbacks for views / gui / local changes
		this.onChange( this.commands.templateCommand, { templateProperty: this.templateProperty } );

		/// if synchronized, output the command and the data
		if ( sync ) {
			this.output( this.commands.templateCommand, { templateProperty: this.templateProperty } );
		}
	}

	/** @returns {string} when pertinent, return a deep copy */
	get templateProperty ( ) {
		return this.#templateProperty;
	}

	/** @returns {Object} */
	getState ( ) {
		return {
			/// get parent state
			...super.getState( ),
			/// add the new properties
			templateProperty: this.templateProperty,
		};
	}

	/** @param {Object} state */
	setState ( state ) {
		/// set parent state
		super.setState( state );
		/// set the new properties, only when present
		if ( state.templateProperty !== undefined ) {
			this.templateMethod( { templateProperty: state.templateProperty } );
		}
	}

	/** @param {boolean} [sync] */
	delete ( sync = false ) {
		/// release what the module holds, then
		super.delete( sync );
	}
}

/// register the new type in ModuleTypes
// ModuleTypes.register( TemplateModule );
/// commented to not add the example module in types
