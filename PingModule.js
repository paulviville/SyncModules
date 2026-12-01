import ModuleTypes from "./Core/ModuleTypes.js";
import ModuleCore from "./Core/ModuleCore.js";
import uuid from "./Core/uuid.js";

/**
 * @typedef {Object} PingData
 * @property {number} pingTime - ms, pinger clock
 * @property {string} pinger - localUUID of the pinging module
 */

/**
 * @typedef {Object} PongData
 * @property {number} pingTime - ms, pinger clock ( from the ping )
 * @property {string} pinger - localUUID of the pinging module ( from the ping )
 * @property {number} pongTime - ms, ponger clock
 * @property {string} ponger - localUUID of the answering module
 */

/**
 * Round trip measure between the peers sharing the module.
 *
 * Each instance has its own localUUID ( not synchronized ). ping( true ) sends PING; every peer
 * receiving it answers PONG with the ping data plus its pongTime and localUUID. The pinger stores
 * the round trip ( now - pingTime, its own clock ) of each ponger in pongs.
 * The server copy of the module answers too: its pong is the round trip to the server.
 */
export default class PingModule extends ModuleCore {
	static type = "PingModule";
	static commands = {
		...super.commands,
		ping: "PING",
		pong: "PONG",
	};

	/// local changes, not commands: notified with setOnChange, never sent
	static changes = Object.freeze( {
		pongReceived: "PONG_RECEIVED", /// data { ponger, roundTrip }, for this instance's pings only
	} );

	#localUUID = uuid( ); /// identifies this instance, not synchronized
	#pongs = new Map( ); /// ponger localUUID -> round trip ( ms )

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );

		/// answering is the point of a ping: the received ping is answered synced
		this.setOnCommand( this.commands.ping,
			( pingData ) => this.pong( pingData, true )
		);

		this.setOnCommand( this.commands.pong,
			( pongData ) => this.#receivePong( pongData )
		);
	}

	/** @returns {string} UUID of this instance, different on every peer */
	get localUUID ( ) {
		return this.#localUUID;
	}

	/** @returns {Map<string, number>} copy, ponger localUUID -> last round trip ( ms ) */
	get pongs ( ) {
		return new Map( this.#pongs );
	}

	/**
	 * Sends a ping stamped with this instance's clock and localUUID.
	 * @param {boolean} [sync]
	 */
	ping ( sync = false ) {
		const pingData = { pingTime: Date.now( ), pinger: this.#localUUID };

		this.onChange( this.commands.ping, pingData );

		if ( sync ) {
			this.output( this.commands.ping, pingData );
		}
	}

	/**
	 * Answers a ping: its data, plus this instance's clock and localUUID.
	 * @param {PingData} pingData
	 * @param {boolean} [sync]
	 */
	pong ( pingData, sync = false ) {
		const { pingTime, pinger } = pingData ?? { };
		const pongData = { pingTime, pinger, pongTime: Date.now( ), ponger: this.#localUUID };

		this.onChange( this.commands.pong, pongData );

		if ( sync ) {
			this.output( this.commands.pong, pongData );
		}
	}

	/**
	 * Stores the round trip when the pong answers this instance's ping, ignores the others.
	 * @param {PongData} pongData
	 */
	#receivePong ( pongData ) {
		const { pingTime, pinger, ponger } = pongData ?? { };
		if ( pinger != this.#localUUID || ponger === undefined || typeof pingTime != "number" ) {
			return;
		}

		const roundTrip = Date.now( ) - pingTime;
		this.#pongs.set( ponger, roundTrip );

		this.onChange( PingModule.changes.pongReceived, { ponger, roundTrip } );
	}

	/**
	 * Forgets the stored round trips ( local ).
	 */
	clearPongs ( ) {
		this.#pongs.clear( );
	}
}

ModuleTypes.register( PingModule );
