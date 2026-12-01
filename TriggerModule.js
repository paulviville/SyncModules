import ModuleTypes from "./Core/ModuleTypes.js";
import ModuleCore from "./Core/ModuleCore.js";

/**
 * Stateless event: every peer is notified when it is triggered.
 */
export default class TriggerModule extends ModuleCore {
	static type = "TriggerModule";
	static commands = {
		...super.commands,
		trigger: "TRIGGER"
	}

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.trigger,
			( ) => this.trigger( )
		);
	}

	/**
	 * Note: sync is the only parameter.
	 * @param {boolean} [sync]
	 */
	trigger ( sync = false ) {
		this.onChange( this.commands.trigger, { } );

		if ( sync ) {
			this.output( this.commands.trigger, { } );
		}
	}
}

ModuleTypes.register( TriggerModule );
