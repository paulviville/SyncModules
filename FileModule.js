import ModuleTypes from "./Core/ModuleTypes.js";
import ModuleCore from "./Core/ModuleCore.js";

/**
 * File `{ name, type, data }`, sent as a whole.
 * Legacy, kept for compatibility.
 */
export default class FileModule extends ModuleCore {
	static type = "FileModule";
	static commands = {
		...super.commands,
		updateFile: "UPDATE_FILE",
	};

	#file = undefined; 
	// { name, type, data }

	constructor ( UUID, label ) {
		super( UUID, label );
		this.setOnCommand( this.commands.updateFile,
			( { file } ) => this.updateFile( file )
		);
	}

	updateFile ( file, sync = false ) {
		// console.log( `FileModule - updateFile` );
		
		/// delete previous file?
		this.#file = file;

		this.onChange( this.commands.updateFile, this.file );

		if ( sync ) {
			this.output( this.commands.updateFile, { file: this.file } );
		}
	}

	get file ( ) {
		return { ...this.#file };
	}

	getState ( ) {
		return {
			...super.getState( ),
			file: this.file,
		};
	}

	setState ( state ) {
		super.setState( state );
		if ( state.file !== undefined ) {
			this.updateFile( state.file );
		}
	}
}

ModuleTypes.register( FileModule );
