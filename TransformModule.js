import ModuleTypes from "./Core/ModuleTypes.js";
import ModuleCore from "./Core/ModuleCore.js";

/**
 * @typedef {Object} Transform
 * @property {number[]} translation - vec3
 * @property {number[]} rotation - quaternion [ x, y, z, w ]
 * @property {number[]} scale - vec3
 */

/**
 * Translation, rotation, scale. Base of every placed module.
 */
export default class TransformModule extends ModuleCore {
	static type = "TransformModule";
	static commands = {
		...super.commands,
		updateTransform: "UPDATE_TRANSFORM",
	};

	#translation = [ 0, 0, 0 ]; // vec3
	#rotation = [ 0, 0, 0, 1 ]; // quat
	#scale = [ 1, 1, 1 ]; // vec3

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.updateTransform,
			( { transform } ) => this.updateTransform( transform )
		);
	}

	/**
	 * @param {Partial<Transform>} transform - missing fields are unchanged, missing components
	 * default to 0 ( scale: 1 )
	 * @param {boolean} [sync]
	 */
	updateTransform ( transform, sync = false ) {
		const { translation, rotation, scale } = transform;
		if ( translation ) {
			this.#translation.forEach( ( _, i ) => this.#translation[ i ] = translation[ i ] ?? 0 );
		}
		if ( rotation ) {
			this.#rotation.forEach( ( _, i ) => this.#rotation[ i ] = rotation[ i ] ?? 0 );
		}
		if ( scale ) {
			this.#scale.forEach( ( _, i ) => this.#scale[ i ] = scale[ i ] ?? 1 );
		}

		this.onChange( this.commands.updateTransform, { transform: this.transform } );

		if ( sync ) {
			this.output( this.commands.updateTransform, { transform: this.transform } );
		}
	}

	/** @returns {Transform} copy */
	get transform ( ) {
		return {
			translation: [ ...this.#translation ],
			rotation: [ ...this.#rotation ],
			scale: [ ...this.#scale ],
		}
	}

	/** @returns {Object} */
	getState ( ) {
		return {
			...super.getState( ),
			transform: this.transform,
		};
	}

	/** @param {Object} state */
	setState ( state ) {
		super.setState( state );
		if ( state.transform !== undefined ) {
			this.updateTransform( state.transform );
		}
	}
}

ModuleTypes.register( TransformModule );
