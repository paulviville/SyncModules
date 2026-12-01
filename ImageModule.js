import ModuleTypes from "./Core/ModuleTypes.js";
import TransformModule from "./TransformModule.js";

/**
 * Image ( data URL or URL ) placed with a transform.
 */
export default class ImageModule extends TransformModule {
	static type = "ImageModule";
	static commands = {
		...super.commands,
		setImage: "SET_IMAGE",
	};

	#image; /// file

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.setImage,
			( { image } ) => this.setImage( image )
		);
	}

	/** @returns {string|undefined} */
	get image ( ) {
		return this.#image;
	}

	/**
	 * @param {string} image
	 * @param {boolean} [sync]
	 */
	setImage ( image, sync = false ) {
		this.#image = image;

		this.onChange( this.commands.setImage, { image: this.image } );

		if ( sync ) {
			this.output( this.commands.setImage, { image: this.image } );
		}
	}

	/** @returns {Object} */
	getState ( ) {
		return {
			...super.getState( ),
			image: this.image
		};
	}

	/** @param {Object} state */
	setState ( state ) {
		super.setState( state );
		if ( state.image !== undefined ) {
			this.setImage( state.image );
		}
	}
}

ModuleTypes.register( ImageModule );
