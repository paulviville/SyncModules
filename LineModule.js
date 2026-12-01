import ModuleTypes from "./Core/ModuleTypes.js";
import ModuleCore from "./Core/ModuleCore.js";

/**
 * Segment from origin to end.
 */
export default class LineModule extends ModuleCore {
	static type = "LineModule";
	static commands = {
		...super.commands,
		updateLine: "UPDATE_LINE",
		/// ORIGIN & END?
	};

	#origin = [ 0, 0, 0 ]; /// vec3
	#end = [ 0, 0, 0 ]; /// vec3

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.updateLine,
			( { line } ) => this.updateLine( line )
		);
	}

	/**
	 * @param {{ origin?: number[], end?: number[] }} line - missing fields are unchanged
	 * @param {boolean} [sync]
	 */
	updateLine ( line, sync = false ) {
		const { origin, end } = line;
		if ( origin ) {
			this.#origin.forEach( ( _, i ) => this.#origin[ i ] = origin[ i ] || 0 );
		}
		if ( end ) {
			this.#end.forEach( ( _, i ) => this.#end[ i ] = end[ i ] || 0 );
		}

		this.onChange( this.commands.updateLine, { line: this.line } );

		if ( sync ) {
			this.output( this.commands.updateLine, { line: this.line } );
		}
	}

	/** @returns {{ origin: number[], end: number[] }} copy */
	get line ( ) {
		return {
			origin: [ ...this.#origin ],
			end: [ ...this.#end ],
		}
	}

	/** @returns {Object} */
	getState ( ) {
		return {
			...super.getState( ),
			line: this.line,
		};
	}

	/** @param {Object} state */
	setState ( state ) {
		super.setState( state );
		if ( state.line !== undefined ) {
			this.updateLine( state.line );
		}
	}
}

ModuleTypes.register( LineModule );
