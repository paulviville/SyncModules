import ModuleTypes from "./Core/ModuleTypes.js";
import FileModule from "./FileModule.js";

const ROOT_UUID = "00000000-0000-0000-0000-000000000000";

/**
 * glTF file with synchronized node transforms and a lock.
 * Legacy, kept for compatibility.
 */
export default class GLTFModule extends FileModule {
	static rootUUID =  "00000000-0000-0000-0000-000000000000";

	static type = "GLTFModule";
	static commands = {
		...super.commands,
		setSceneGraph: "SET_SCENE_GRAPH",
		setNodes: "SET_NODES",
		updateNodes: "UPDATE_NODES",
		setNodesMap: "SET_NODES_MAP",
		clear: "CLEAR",
		lock: "LOCK",
		/// TODO
	};

	#sceneGraph = new SceneGraph( );
	#nodesMap = new Map( );

	constructor ( UUID, label ) {
		super( UUID, label );

		this.setOnCommand( this.commands.setNodes,
			( { nodes } ) => this.setNodes( nodes )
		);

		this.setOnCommand( this.commands.updateNodes,
			( { nodes } ) => this.updateNodes( nodes )
		);

		this.setOnCommand( this.commands.setNodesMap,
			( { nodesMap } ) => this.setNodesMap( nodesMap )
		);

		this.setOnCommand( this.commands.lock,
			( { lock } ) => this.setLock( lock )
		);
	}

	get nodeUUIDs ( ) {
		return this.#sceneGraph.nodeUUIDs;
	}

	get nodesMap ( ) {
		const nodesMapData = [ ];
		for ( const [ nodeId, nodeUUID ] of this.#nodesMap ) {
			nodesMapData.push( { nodeId, nodeUUID } );
		}
		return nodesMapData;
	}

	nodeTransform ( nodeUUID ) {
		return this.#sceneGraph.nodeTransform( nodeUUID );
	}

	setNodesMap ( nodesMap, sync = false ) {
		for ( const { nodeId, nodeUUID } of nodesMap ) {
			this.#nodesMap.set( parseInt( nodeId ), nodeUUID );
		}

		this.onChange( this.commands.setNodesMap, { nodesMap } );

		if ( sync ) {
			this.output( this.commands.setNodesMap, { nodesMap: nodesMap } );
		}
	}

	setNodes ( nodes, sync = false ) {
		const nodeUUIDs = [ ];
		for ( const node of nodes ) {
			this.#sceneGraph.addNode( node );
			nodeUUIDs.push( node.UUID );
		}

		const nodesData = this.#sceneGraph.nodesData( nodeUUIDs );

		this.onChange( this.commands.setNodes, { nodes: nodesData } );

		if ( sync ) {
			this.output( this.commands.setNodes, { nodes: nodesData } );
		}
	}

	updateNodes ( nodes, sync = false ) {
		const nodeUUIDs = [ ];
		for ( const node of nodes ) {
			this.#sceneGraph.updateNode( node );
			nodeUUIDs.push( node.UUID );
		}

		const nodesData = this.#sceneGraph.nodesData( nodeUUIDs );

		this.onChange( this.commands.updateNodes, { nodes: nodesData } );

		if ( sync ) {
			this.output( this.commands.updateNodes, { nodes: nodesData } );
		}
	}

	/**
	 * Stored by ModuleCore ( notifies commands.setLock too ), sent as LOCK: the command deployed
	 * peers know for GLTFModule.
	 * @param {boolean} lock
	 * @param {boolean} [sync]
	 */
	setLock ( lock, sync = false ) {
		super.setLock( lock );

		this.onChange( this.commands.lock, { lock: this.lock } );

		if ( sync ) {
			this.output( this.commands.lock, { lock: this.lock } );
		}
	}

    get nodes ( ) {
        return this.#sceneGraph.nodes;
    }

	getState ( ) {
		return { 
			...super.getState( ),
			nodesMap: this.nodesMap,
			nodes: this.#sceneGraph.nodes,
		};
	}

	setState ( state ) {
		super.setState( state );
		if ( state.nodesMap !== undefined ) {
			this.setNodesMap( state.nodesMap, false );
		}
		if ( state.nodes !== undefined ) {
			this.setNodes( state.nodes, false );
		}
	}
}

/**
 * Node hierarchy, transforms and lock flags of a GLTFModule, not synchronized by itself.
 * Legacy, kept for compatibility.
 */
export class SceneGraph {

	#nodes = new Set( );
	#roots = new Set( );
	#parent = new Map( );
	#children = new Map( );
	#transform = new Map( );
	#locked = new Map( );

	constructor ( ) {

	}

	addNode ( node ) {
		const { UUID, parent, children, transform } = node;
		this.#nodes.add( UUID );
		
		if ( this.#parent.get( UUID ) === undefined ) {
			this.#parent.set( UUID, parent ?? ROOT_UUID );
			this.#roots.add( UUID ); 
		}
		// if ( this.#parent.get( UUID ) == ROOT_UUID )

		this.#children.set( UUID, new Set( children ?? [ ] ) );
		for ( const childUUID of this.#children.get( UUID ) ) {
			this.#parent.set( childUUID, UUID );
			this.#roots.delete( childUUID ); 
		}
		
		this.#transform.set( UUID, {
			translation: [ ...( transform?.translation ?? [ 0, 0, 0 ] ) ],
			rotation: [ ...( transform?.rotation ?? [ 0, 0, 0, 1 ] ) ],
			scale: [ ...( transform?.scale ?? [ 1, 1, 1 ] ) ],
		} );

		this.#locked.set( UUID, false );
	}

	updateNode ( node ) {
		const { UUID, parent, children, transform, locked } = node;
		if ( !this.#nodes.has( UUID ) ) {
			return;
		}

		if ( parent ) {
			this.#parent.set( UUID, parent );
		}

		if ( children ) {
			this.#children.get( UUID ).clear( );			
			this.#children.set( UUID, new Set( children ) );			
		}

		if ( transform ) {
			const { translation, rotation, scale } = transform;
			const nodeTransform = this.#transform.get( UUID );
			if ( translation ) {
				nodeTransform.translation.forEach( ( _, i ) => nodeTransform.translation[ i ] = translation[ i ] || 0 );
			}
			if ( rotation ) {
				nodeTransform.rotation.forEach( ( _, i ) => nodeTransform.rotation[ i ] = rotation[ i ] || 0 );
			}
			if ( scale ) {
				nodeTransform.scale.forEach( ( _, i ) => nodeTransform.scale[ i ] = scale[ i ] || 1 );
			}
		}

		if ( locked ) {
			this.#locked.set( UUID, locked );
		}
	}

	get nodeUUIDs ( ) {
		return [ ...this.#nodes ];
	}

	nodeTransform ( nodeUUID ) {
		const transform = this.#transform.get( nodeUUID );

		return {
			translation: [ ...transform.translation ],
			rotation: [ ...transform.rotation ],
			scale: [ ...transform.scale ],
		}
	}

	nodeParent ( nodeUUID ) {
		return this.#parent.get( nodeUUID );
	}

	nodeChildren ( nodeUUID ) {
		const children = this.#children.get( nodeUUID );
		return [ ...( children ?? [ ] ) ];
	}

	nodeLocked ( nodeUUID ) {
		return this.#locked.get( nodeUUID );
	}

	nodesData ( nodeUUIDs ) {
		const nodes = [ ];

		for ( const UUID of nodeUUIDs ) {
			nodes.push( {
				UUID: UUID,
				parent: this.nodeParent( UUID ),
				children: this.nodeChildren( UUID ),
				transform: this.nodeTransform( UUID ),
				locked: this.nodeLocked( UUID ),
			} );
		}
		return nodes;
	}

	clear ( ) {
		this.#nodes.clear( );
		this.#roots.clear( );
		this.#parent.clear( );
		this.#children.clear( );
		this.#locked.clear( );
	}

	get nodes ( ) {
		const nodes = this.nodesData( [ ...this.#nodes ] );

		return nodes;
	}

    #forAllParents ( nodeUUID, func ) {
		let parentUUID = this.#parent.get( nodeUUID );
        while( parentUUID != ROOT_UUID ) {
            func( parentUUID );
            parentUUID = this.#parent[ parentUUID ];
        }
    }

    #forAllChildren ( nodeUUID, func ) {
        const childrenUUIDs = [ ...this.#children[ nodeUUID ] ];
        for( let i = 0; i < childrenUUIDs.length; ++i ) {
            const childUUID = childrenUUIDs[ i ];
            func( childUUID );
            childrenUUIDs.push( ...this.#children[ childUUID ] )
        }
    }

	lockNode ( nodeUUID ) {
		this.#locked.set( nodeUUID, true );
	}

	unlockNode ( nodeUUID ) {
		this.#locked.set( nodeUUID, false );
	}

	locked ( nodeUUID ) {
		let locked = this.#locked.get( nodeUUID );
		this.#forAllParents( nodeUUID, parentUUID => { locked |= this.#locked.get( parentUUID ) } );
		this.#forAllChildren( nodeUUID, childUUID => { locked |= this.#locked.get( childUUID ) } );
		return locked;
	}
}

ModuleTypes.register( GLTFModule );
