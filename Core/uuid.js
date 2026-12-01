/**
 * Random UUID ( version 4 ).
 *
 * crypto.randomUUID only exists in secure contexts ( https, localhost ): a client served over
 * plain http on the network does not have it. Falls back on crypto.getRandomValues, which is
 * available everywhere, then on Math.random.
 * @returns {string}
 */
export default function uuid ( ) {
	if ( globalThis.crypto?.randomUUID ) {
		return globalThis.crypto.randomUUID( );
	}

	const bytes = new Uint8Array( 16 );
	if ( globalThis.crypto?.getRandomValues ) {
		globalThis.crypto.getRandomValues( bytes );
	} else {
		bytes.forEach( ( _, i ) => bytes[ i ] = Math.random( ) * 256 | 0 );
	}

	bytes[ 6 ] = ( bytes[ 6 ] & 0x0f ) | 0x40; /// version 4
	bytes[ 8 ] = ( bytes[ 8 ] & 0x3f ) | 0x80; /// variant 10xx

	const hex = [ ...bytes ].map( byte => byte.toString( 16 ).padStart( 2, "0" ) ).join( "" );
	return `${ hex.slice( 0, 8 ) }-${ hex.slice( 8, 12 ) }-${ hex.slice( 12, 16 ) }-${ hex.slice( 16, 20 ) }-${ hex.slice( 20 ) }`;
}
