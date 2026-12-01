import ModuleTypes from "./Core/ModuleTypes.js";
import ObjectModule from "./ObjectModule.js";

/**
 * Basic shape with a color, placed in the scene graph.
 */
export default class OPrimitiveModule extends ObjectModule {
	static type = "OPrimitiveModule";
	static commands = {
		...super.commands,
		setPrimitive: "SET_PRIMITIVE",
		setColor: "SET_COLOR",
	};

	static primitiveTypes = Object.freeze( {
		Sphere: "Sphere",
		Cube: "Cube",
		Cone: "Cone",
		Cylinder: "Cylinder",
		Capsule: "Capsule",
		Quad: "Quad",
	} );

	#primitive = OPrimitiveModule.primitiveTypes.Sphere;
	#color = [ 1, 1, 1, 1 ];

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.setPrimitive,
			( { primitive } ) => this.setPrimitive( primitive )
		);

		this.setOnCommand( this.commands.setColor,
			( { color } ) => this.setColor( color )
		);
	}

	/** @returns {string} one of primitiveTypes */
	get primitive ( ) {
		return this.#primitive;
	}

	/** @returns {number[]} rgba copy */
	get color ( ) {
		return [ ...this.#color ];
	}

	/** @returns {Object<string, string>} same as OPrimitiveModule.primitiveTypes */
	get primitiveTypes ( ) {
		return OPrimitiveModule.primitiveTypes;
	}

	/**
	 * Unknown primitives are ignored with a warning.
	 * @param {string} primitive - one of primitiveTypes
	 * @param {boolean} [sync]
	 */
	setPrimitive ( primitive, sync = false ) {
		if ( !Object.values( OPrimitiveModule.primitiveTypes ).includes( primitive ) ) {
			console.warn( `OPrimitiveModule.setPrimitive - unknown primitive ${ primitive }` );
			return;
		}

		this.#primitive = primitive;

		this.onChange( this.commands.setPrimitive, { primitive: this.primitive } );

		if ( sync ) {
			this.output( this.commands.setPrimitive, { primitive: this.primitive } );
		}
	}

	/**
	 * @param {number[]} color - rgba, 0 to 1
	 * @param {boolean} [sync]
	 */
	setColor ( color, sync = false ) {
		this.#color.forEach( ( _, i ) => this.#color[ i ] = color[ i ] || 0 );

		this.onChange( this.commands.setColor, { color: this.color } );

		if ( sync ) {
			this.output( this.commands.setColor, { color: this.color } );
		}
	}

	/** @returns {Object} */
	getState ( ) {
		return {
			...super.getState( ),
			primitive: this.primitive,
			color: this.color,
		};
	}

	/** @param {Object} state */
	setState ( state ) {
		super.setState( state );
		if ( state.primitive !== undefined ) {
			this.setPrimitive( state.primitive );
		}
		if ( state.color !== undefined ) {
			this.setColor( state.color );
		}
	}
}

ModuleTypes.register( OPrimitiveModule );
