import ModuleTypes from "./Core/ModuleTypes.js";
import ObjectModule from "./ObjectModule.js";

/**
 * Mesh data ( WIP format ) placed in the scene graph.
 */
export default class MeshModule extends ObjectModule {
	static type = "MeshModule";

	static commands = {
		...super.commands,
		setData: "SET_DATA",
	};

	#data;

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.setData,
			( { data } ) => this.setData( data )
		);
	}

	/** @returns {*} */
	get data ( ) {
		return this.#data;
	}

	/**
	 * @param {*} data
	 * @param {boolean} [sync]
	 */
	setData ( data, sync = false ) {
		this.#data = data;

		this.onChange( this.commands.setData, { data: this.data } );

		if ( sync ) {
			this.output( this.commands.setData, { data: this.data } );
		}
	}

	/// Compatibility with GLTFImportController ( used by MeshGUI ), remove when it targets MeshModule directly
	/** @deprecated use setData */
	updateFile ( data, sync = false ) { this.setData ( data, sync ) }
	/** @deprecated no-op */
	setNodesMap ( ) { }
	/** @deprecated no-op */
	setNodes ( ) { }
	///

	/** @returns {Object} */
	getState ( ) {
		return {
			...super.getState( ),
			data: this.data,
		};
	}

	/** @param {Object} state */
	setState ( state ) {
		super.setState( state );
		if ( state.data !== undefined ) {
			this.setData( state.data );
		}
	}
}

ModuleTypes.register( MeshModule );
