import ModuleTypes from "./Core/ModuleTypes.js";
import ImageModule from "./ImageModule.js";

/**
 * 360° image ( equirectangular ), same data as ImageModule, its own type for views.
 */
export default class Image360Module extends ImageModule {
	static type = "Image360Module";
	static commands = {
		...super.commands,
	};

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );
	}
}

ModuleTypes.register( Image360Module );
