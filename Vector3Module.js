import ModuleTypes from "./Core/ModuleTypes.js";
import ModuleCore from "./Core/ModuleCore.js";

/**
 * Three numbers, missing components are 0.
 */
export default class Vector3Module extends ModuleCore {
	static type = "Vector3Module";
	static commands = {
		...super.commands,
		updateVector: "UPDATE_VECTOR",
	};

	#vector = [0, 0, 0];

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.updateVector,
			( { vector } ) => this.updateVector( vector )
		);
	}

	/**
	 * @param {number[]} vector - [ x, y, z ]
	 * @param {boolean} [sync]
	 */
	updateVector ( vector, sync = false ) {
		this.#vector.forEach( ( _, i ) => this.#vector[ i ] = vector[ i ] || 0 );
		this.onChange( this.commands.updateVector, { vector: this.vector } );

		if ( sync ) {
			this.output( this.commands.updateVector, { vector: this.vector } );
		}
	}

	/** @returns {number[]} copy */
	get vector ( ) {
		return [ ...this.#vector ];
	}

	/** @returns {Object} */
	getState ( ) {
		return {
			...super.getState( ),
			vector: this.vector,
		};
	}

	/** @param {Object} state */
	setState ( state ) {
		super.setState( state );
		if ( state.vector !== undefined ) {
			this.updateVector( state.vector );
		}
	}
}

ModuleTypes.register( Vector3Module );
