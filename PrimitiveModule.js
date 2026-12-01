import ModuleTypes from "./Core/ModuleTypes.js";
import TransformModule from "./TransformModule.js";

/**
 * Basic shape with a color and a transform. OPrimitiveModule is the scene graph version.
 * Legacy, kept for compatibility.
 */
export default class PrimitiveModule extends TransformModule {
	static type = "PrimitiveModule";
	static commands = {
		...super.commands,
		updatePrimitive: "UPDATE_PRIMITIVE",
		updateColor: "UPDATE_COLOR",
	};

	#primitiveTypes = {
		Sphere: "Sphere",
		Cube: "Cube",
		Cone: "Cone",
		Cylinder: "Cylinder",
		Capsule: "Capsule",
		Quad: "Quad",
	};

	#primitive = this.#primitiveTypes.Sphere;
	#color = [ 1, 1, 1, 1 ];

	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.updatePrimitive,
			( { primitive } ) => this.updatePrimitive( primitive )
		);

		this.setOnCommand( this.commands.updateColor,
			( { color } ) => this.updateColor( color )
		);
	}

	get primitive ( ) {
		return this.#primitive;
	}

	get color ( ) {
		return [ ...this.#color ];
	}

	get primitiveTypes ( ) {
		return { ...this.#primitiveTypes };
	}

	updatePrimitive ( primitive, sync = false ) {
		// console.log( `PrimitiveModule - updatePrimitive` );

		this.#primitive = primitive; /// TODO: TYPE CHECK?

		this.onChange( this.commands.updatePrimitive, primitive );

		if ( sync ) {
			this.output( this.commands.updatePrimitive, { primitive: this.primitive } );
		}
	}

	updateColor ( color, sync = false ) {
		this.#color.forEach( ( _, i ) => this.#color[ i ] = color[ i ] || 0 );

		this.onChange( this.commands.updateColor, this.color );

		if ( sync ) {
			this.output( this.commands.updateColor, { color: this.color } );
		}
	}

	getState ( ) {
		return {
			...super.getState( ),
			primitive: this.primitive,
			color: this.color,
		};
	}

	setState ( state ) {
		super.setState( state );
		if ( state.primitive !== undefined ) {
			this.updatePrimitive( state.primitive );
		}
		if ( state.color !== undefined ) {
			this.updateColor( state.color );
		}
	}
}

ModuleTypes.register( PrimitiveModule );
