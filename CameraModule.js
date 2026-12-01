import ModuleTypes from "./Core/ModuleTypes.js";

import TransformModule from "./TransformModule.js";

/**
 * @typedef {Object} Camera
 * @property {number} fov - degrees
 * @property {number} aspect
 * @property {number} near
 * @property {number} far
 */

/**
 * Perspective camera with a transform.
 */
export default class CameraModule extends TransformModule {
	static type = "CameraModule";
	static commands = {
		...super.commands,
		updateCamera: "UPDATE_CAMERA",
	};

	#fov = 50;
	#aspect = 4/3;
	#near = 0.1;
	#far = 1; /// TODO: confirm, three.js default is 2000

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.updateCamera,
			( { camera } ) => this.updateCamera( camera )
		);
	}

	/** @returns {Camera} copy */
	get camera ( ) {
		return {
			fov: this.#fov,
			aspect: this.#aspect,
			near: this.#near,
			far: this.#far,
		}
	}

	/**
	 * @param {Partial<Camera>} camera - missing fields are unchanged
	 * @param {boolean} [sync]
	 */
	updateCamera ( camera, sync = false ) {
		const { fov, aspect, near, far } = camera;
		if ( fov !== undefined ) this.#fov = fov;
		if ( aspect !== undefined ) this.#aspect = aspect;
		if ( near !== undefined ) this.#near = near;
		if ( far !== undefined ) this.#far = far;

		this.onChange( this.commands.updateCamera, { camera: this.camera } );

		if ( sync ) {
			this.output( this.commands.updateCamera, { camera: this.camera } );
		}
	}

	/** @returns {Object} */
	getState ( ) {
		return {
			...super.getState( ),
			camera: this.camera
		};
	}

	/** @param {Object} state */
	setState ( state ) {
		super.setState( state );
		if ( state.camera !== undefined ) {
			this.updateCamera( state.camera );
		}
	}
}

ModuleTypes.register( CameraModule );
