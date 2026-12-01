import ModuleTypes from "./Core/ModuleTypes.js";
import LightModule from "./LightModule.js";

/**
 * Uniform light, the transform is unused.
 */
export default class AmbientLightModule extends LightModule {
	static type = "AmbientLightModule";
	static commands = {
		...super.commands,
	}

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );
	}
}

ModuleTypes.register( AmbientLightModule );
