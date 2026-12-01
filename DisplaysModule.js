import ModuleTypes from "./Core/ModuleTypes.js";
import TransformModule from "./TransformModule.js";

/**
 * @typedef {Object} Display
 * @property {string} label
 * @property {string} UUID
 * @property {number[][]} corners - 4 vec3, order below
 * @property {{ view?: number[], projection?: number[] }} [matrices] - 16 floats each
 *
 *		2 ------- 3
 *		| Corners |
 *		0 ------- 1
 */

/**
 * Set of physical displays ( screens, walls ) and their view / projection matrices.
 */
export default class DisplaysModule extends TransformModule {
	static type = "DisplaysModule";
	static commands = {
		...super.commands,
		addDisplay: "ADD_DISPLAY",
		setMatrices: "SET_MATRICES",
	};

	#displays = new Map( ); /// UUID -> Display

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.addDisplay,
			( { display } ) => this.addDisplay( display )
		);

		this.setOnCommand( this.commands.setMatrices,
			( { matrices } ) => this.setMatrices( matrices )
		);
	}

	/** @returns {Display[]} deep copies */
	get displays ( ) {
		const displays = [ ];
		for ( const display of this.#displays.values( ) ) {
			displays.push( DisplaysModule.#copyDisplay( display ) );
		}

		return displays;
	}

	/**
	 * @param {{ label?: string, UUID: string, corners: number[][] }} displayData
	 * @param {boolean} [sync]
	 */
	addDisplay ( displayData, sync = false ) {
		const { label, UUID, corners } = displayData;
		const display = {
			label: label || `${ UUID }`,
			UUID: UUID,
			corners: corners.map( corner => {
				return [ ...corner ];
			} ),
		}

		this.#displays.set( display.UUID, display );

		this.onChange( this.commands.addDisplay, { display: DisplaysModule.#copyDisplay( display ) } );

		if( sync ) {
			this.output( this.commands.addDisplay, { display: DisplaysModule.#copyDisplay( display ) } );
		}
	}

	/**
	 * @param {{ UUID: string, view?: number[], projection?: number[] }} matrices - display UUID and its matrices
	 * @param {boolean} [sync]
	 */
	setMatrices ( matrices, sync = false ) {
		const { projection, view, UUID } = matrices;

		const display = this.#displays.get( UUID );
		if ( display === undefined )
			return;

		display.matrices ??= { };

		if ( view )
			display.matrices.view = [ ...view ];
		if ( projection )
			display.matrices.projection = [ ...projection ];

		this.onChange( this.commands.setMatrices, { matrices } );

		if( sync ) {
			this.output( this.commands.setMatrices, { matrices } );
		}
	}

	/** @returns {Object} */
	getState ( ) {
		return {
			...super.getState( ),
			displays: this.displays,
		};
	}

	/** @param {Object} state */
	setState ( state ) {
		super.setState( state );

		for ( const display of state.displays ?? [ ] ) {
			this.addDisplay( display );
			if ( display.matrices ) {
				this.setMatrices( {
					UUID: display.UUID,
					projection: display.matrices.projection,
					view: display.matrices.view,
				} );
			}
		}
	}

	/**
	 * @param {Display} display
	 * @returns {Display} deep copy, matrices only when present
	 */
	static #copyDisplay ( display ) {
		const copy = {
			label: display.label,
			UUID: display.UUID,
			corners: display.corners.map( corner => [ ...corner ] ),
		};
		if ( display.matrices ) {
			copy.matrices = { };
			if ( display.matrices.view ) copy.matrices.view = [ ...display.matrices.view ];
			if ( display.matrices.projection ) copy.matrices.projection = [ ...display.matrices.projection ];
		}
		return copy;
	}
}

ModuleTypes.register( DisplaysModule );
