import ModuleTypes from "./Core/ModuleTypes.js";
import PointLightModule from "./PointLightModule.js";

/**
 * Cone light from the module position, along the module's local -Y axis ( down when not rotated ):
 * rotate the module to aim it.
 */
export default class SpotLightModule extends PointLightModule {
	static type = "SpotLightModule";
	static commands = {
		...super.commands,
		setPenumbra: "SET_PENUMBRA",
		setAngle: "SET_ANGLE",
	}

	#penumbra = 0;
	#angle = Math.PI / 3;

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.setPenumbra,
			( { penumbra } ) => this.setPenumbra( penumbra )
		);

		this.setOnCommand( this.commands.setAngle,
			( { angle } ) => this.setAngle( angle )
		);
	}

	/**
	 * @param {number} penumbra - 0 to 1
	 * @param {boolean} [sync]
	 */
	setPenumbra ( penumbra, sync = false ) {
		this.#penumbra = penumbra;

		this.onChange( this.commands.setPenumbra, { penumbra: this.penumbra } );

		if ( sync ) {
			this.output( this.commands.setPenumbra, { penumbra: this.penumbra } );
		}
	}

	/**
	 * @param {number} angle - radians
	 * @param {boolean} [sync]
	 */
	setAngle ( angle, sync = false ) {
		this.#angle = angle;

		this.onChange( this.commands.setAngle, { angle: this.angle } );

		if ( sync ) {
			this.output( this.commands.setAngle, { angle: this.angle } );
		}
	}

	/** @returns {number} */
	get penumbra ( ) {
		return this.#penumbra;
	}

	/** @returns {number} */
	get angle ( ) {
		return this.#angle;
	}

	/** @returns {Object} */
	getState ( ) {
		return {
			...super.getState( ),
			angle: this.angle,
			penumbra: this.penumbra,
		}
	}

	/** @param {Object} state */
	setState ( state ) {
		super.setState( state );
		if ( state.penumbra !== undefined ) {
			this.setPenumbra( state.penumbra );
		}
		if ( state.angle !== undefined ) {
			this.setAngle( state.angle );
		}
	}
}

ModuleTypes.register( SpotLightModule );
