import ModuleTypes from "./Core/ModuleTypes.js";
import ObjectModule from "./ObjectModule.js";

/**
 * @typedef {Object} AudioData - audio file, sent as a whole
 * @property {string} name
 * @property {string} type - mime type
 * @property {string} data - data URL
 * @property {number} [duration] - seconds, set by the importer: without it a non looping track never ends
 */

/**
 * @typedef {Object} Playback
 * @property {boolean} playing
 * @property {number} offset - seconds: position at startTime when playing, paused position otherwise
 * @property {number|null} startTime - sender Date.now( ) when playing started, null when not playing
 */

/**
 * Audio file played by every peer, placed in the scene graph ( three.js Audio: not spatialized ).
 *
 * Playback is shared as a starting point, not as a stream: a playing track holds the position
 * `offset` it had at the sender time `startTime`, and every peer ( late joiners included ) computes
 * the current position from its own clock: offset + ( now - startTime ), modulo the duration when
 * looping. Peers clocks are not synchronized: positions differ by the clock offsets.
 */
export default class AudioModule extends ObjectModule {
	static type = "AudioModule";

	static commands = {
		...super.commands,
		setData: "SET_DATA",
		setLoop: "SET_LOOP",
		setVolume: "SET_VOLUME",
		play: "PLAY", /// data: Playback, also sent by pause and stop
	};

	/** @type {AudioData|undefined} */
	#data;
	#loop = false;
	#volume = 1;
	/** @type {Playback} */
	#playback = { playing: false, offset: 0, startTime: null };

	/**
	 * @param {string} [UUID]
	 * @param {string} [label]
	 */
	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.setData,
			( { data } ) => this.setData( data )
		);

		this.setOnCommand( this.commands.setLoop,
			( { loop } ) => this.setLoop( loop )
		);

		this.setOnCommand( this.commands.setVolume,
			( { volume } ) => this.setVolume( volume )
		);

		this.setOnCommand( this.commands.play,
			( playback ) => this.setPlayback( playback )
		);
	}

	/** @returns {AudioData|undefined} */
	get data ( ) {
		return this.#data;
	}

	/** @returns {boolean} */
	get loop ( ) {
		return this.#loop;
	}

	/** @returns {number} gain, 1: file volume */
	get volume ( ) {
		return this.#volume;
	}

	/** @returns {Playback} copy */
	get playback ( ) {
		return { ...this.#playback };
	}

	/** @returns {boolean} true from play until pause / stop, even once a non looping track ended */
	get playing ( ) {
		return this.#playback.playing;
	}

	/** @returns {number} seconds, Infinity if unknown */
	get duration ( ) {
		return this.#data?.duration ?? Infinity;
	}

	/** @returns {boolean} playing and past the end of a non looping track */
	get ended ( ) {
		return this.playing && !this.loop && this.#elapsed( ) >= this.duration;
	}

	/**
	 * Position in the track now, by this peer clock.
	 * @returns {number} seconds, from 0 to duration
	 */
	get currentTime ( ) {
		const elapsed = this.#elapsed( );
		if ( !Number.isFinite( this.duration ) || this.duration <= 0 ) {
			return elapsed;
		}

		return this.loop ? elapsed % this.duration : Math.min( elapsed, this.duration );
	}

	/**
	 * New file. A local change ( sync ) stops the playback first.
	 * @param {AudioData} data
	 * @param {boolean} [sync]
	 */
	setData ( data, sync = false ) {
		if ( sync && ( this.playing || this.#playback.offset != 0 ) ) {
			this.stop( true );
		}

		this.#data = data;

		this.onChange( this.commands.setData, { data: this.data } );

		if ( sync ) {
			this.output( this.commands.setData, { data: this.data } );
		}
	}

	/**
	 * A local change ( sync ) while playing first restarts the playback from the current position,
	 * so that the position computed with the new loop value does not jump.
	 * @param {boolean} loop
	 * @param {boolean} [sync]
	 */
	setLoop ( loop, sync = false ) {
		if ( sync && this.playing ) {
			this.#rebase( );
		}

		this.#loop = loop;

		this.onChange( this.commands.setLoop, { loop: this.loop } );

		if ( sync ) {
			this.output( this.commands.setLoop, { loop: this.loop } );
		}
	}

	/**
	 * @param {number} volume - gain, 1: file volume
	 * @param {boolean} [sync]
	 */
	setVolume ( volume, sync = false ) {
		this.#volume = volume;

		this.onChange( this.commands.setVolume, { volume: this.volume } );

		if ( sync ) {
			this.output( this.commands.setVolume, { volume: this.volume } );
		}
	}

	/**
	 * Sets the playback as is ( received commands, states ). Use play / stop for local changes.
	 * @param {Playback} playback
	 * @param {boolean} [sync]
	 */
	setPlayback ( { playing, offset, startTime }, sync = false ) {
		this.#playback = {
			playing: !!playing,
			offset: offset ?? 0,
			startTime: playing ? startTime ?? Date.now( ) : null,
		};

		this.onChange( this.commands.play, this.playback );

		if ( sync ) {
			this.output( this.commands.play, this.playback );
		}
	}

	/**
	 * play( true ): plays from the current position, from the start once a non looping track ended.
	 * play( false ): pauses at the current position.
	 * @param {boolean} [playing]
	 * @param {boolean} [sync]
	 */
	play ( playing = true, sync = false ) {
		if ( playing ) {
			if ( this.playing && !this.ended ) {
				return;
			}
			const offset = this.ended || this.currentTime >= this.duration ? 0 : this.currentTime;
			this.setPlayback( { playing: true, offset, startTime: Date.now( ) }, sync );
		}
		else {
			this.setPlayback( { playing: false, offset: this.currentTime, startTime: null }, sync );
		}
	}

	/**
	 * Pauses at the start: play( false ) with offset 0.
	 * @param {boolean} [sync]
	 */
	stop ( sync = false ) {
		this.setPlayback( { playing: false, offset: 0, startTime: null }, sync );
	}

	/** @returns {Object} */
	getState ( ) {
		return {
			...super.getState( ),
			data: this.data,
			loop: this.loop,
			volume: this.volume,
			playback: this.playback,
		};
	}

	/** @param {Object} state */
	setState ( state ) {
		super.setState( state );
		if ( state.data !== undefined ) {
			this.setData( state.data );
		}
		if ( state.loop !== undefined ) {
			this.setLoop( state.loop );
		}
		if ( state.volume !== undefined ) {
			this.setVolume( state.volume );
		}
		if ( state.playback !== undefined ) {
			this.setPlayback( state.playback );
		}
	}

	/** Restarts the playback from the current position, now ( synced ). */
	#rebase ( ) {
		this.setPlayback( { playing: true, offset: this.currentTime, startTime: Date.now( ) }, true );
	}

	/** @returns {number} seconds since the playback offset, by this peer clock, without loop */
	#elapsed ( ) {
		const { playing, offset, startTime } = this.#playback;
		return playing ? offset + Math.max( 0, Date.now( ) - startTime ) / 1000 : offset;
	}
}

ModuleTypes.register( AudioModule );
