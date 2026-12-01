# SyncModules architecture

SyncModules keeps small pieces of shared state, **modules**, identical on every peer of an instance. Peers never share memory: they only exchange **payloads**, and every peer applies them to its own copy.

```mermaid
flowchart LR
    subgraph Client A
        GA[GUIs / views] -- user change --> MA[module]
        MA -- onChange --> GA
    end
    subgraph Server
        I[Instance: server copy of the modules]
    end
    subgraph Client B
        MB[module] -- onChange --> GB[GUIs / views]
    end
    MA -- payload --> I
    I -- forwarded payload --> MB
    I -- state for late joiners --> MB
```

## Building blocks
| Piece | Role |
|---|---|
| `ModuleCore` | Base class: UUID, label, lock, command handlers ( `setOnCommand` ), change listeners ( `setOnChange` ), `input` / `output`, `getState` / `setState`. |
| Module classes | One per kind of state ( `TransformModule`, `ObjectModule`, `PingModule`, ... ). They extend `ModuleCore` or another module and add properties and commands. |
| `ModulesRegistry` | A module itself ( fixed UUID `00000000-0000-0000-0000-000000000000` ). Creates and removes modules ( `ADD_MODULE` / `REMOVE_MODULE` ) and gives them its output. |
| `ModuleTypes` | Type name -> class. Each module file registers its class when imported; `index.js` imports them all. |
| Payload | `{ moduleUUID, timestamp, command, data }`. The only thing that travels. |
| Server ( `SyncModules_Server` ) | Keeps one registry per instance, applies every payload to it, forwards it to the other users, and sends the instance state to users who join later. |
| Views / GUIs | `SyncModulesViews` ( three.js ) and `SyncModulesTUI` ( lil-gui ) listen to module changes and call module methods. They are not part of the sync. |

## Commands and changes
Every property has one method `setX ( value, sync = false )`:

1. it updates the module,
2. calls the **change** listeners: `onChange( command, data )`,
3. if `sync` is true, sends the **command**: `output( command, data )`.

A received payload goes through `input`, which calls the same method with `sync = false`: the change is applied and notified locally, never sent back. Changes and commands carry the same data ( `{ value }`, `{ transform }`, ... ). Some changes are local only ( `ObjectModule.changes.setParent`, `PingModule.changes.pongReceived` ): they are notified, never sent.

`commands.any` listeners receive every change as `( data, change )`. `setOnChange` / `setOnCommand` return an unsubscribe function.

## Life cycle of a module
```mermaid
sequenceDiagram
    participant A as Client A
    participant S as Server
    participant B as Client B
    participant L as Late joiner
    A->>A: registry.addModule( type, UUID, true )
    A->>S: ADD_MODULE { type, UUID }
    S->>B: ADD_MODULE
    A->>A: module.setX( value, true ): update, onChange
    A->>S: SET_X { x }
    S->>S: server copy applies it
    S->>B: SET_X ( B applies it, sends nothing )
    L->>S: INSTANCE_JOIN
    S->>L: registry SET_STATE, then each module SET_STATE
    A->>A: registry.removeModule( UUID, true )
    A->>S: REMOVE_MODULE { UUID }
    S->>B: REMOVE_MODULE
    S->>L: REMOVE_MODULE
```

1. **Creation**: `registry.addModule( type, UUID, sync, label )` looks the type up in `ModuleTypes`, builds the module, gives it the registry output and the registry itself, then notifies `commands.addModule` ( views and GUIs create theirs ) and, if synced, sends `ADD_MODULE`. Peers receiving it run the same `addModule` without sync. Unknown types are ignored with a warning: a peer must import the module file ( or `index.js` ) to know the type.
2. **Changes**: method -> change listeners -> command, then on every other peer and on the server: `input` -> same method -> change listeners.
3. **Late join**: the server sends the registry state ( module list ), then the full state of each module ( `SET_STATE`, from `getState` ). `setState` applies only the fields present, so states from older peers still work.
4. **Removal**: `registry.removeModule( UUID, sync )` notifies `commands.removeModule` first ( views and GUIs remove theirs while the module still exists ), then calls `module.delete( sync )`, which clears its change listeners, and sends `REMOVE_MODULE` if synced.

The server only relays and stores: it never originates changes, except in answer to a command ( `PingModule` pongs, `INSTANCE_CLEAR` ).

## Adding a module
Copy `Core/TemplateModule.js`, then:

```js
import ModuleTypes from "./Core/ModuleTypes.js";
import ModuleCore from "./Core/ModuleCore.js";

/**
 * Synchronized color.
 */
export default class ColorModule extends ModuleCore {
	static type = "ColorModule";                       /// unique, sent in ADD_MODULE
	static commands = {
		...super.commands,
		setColor: "SET_COLOR",                         /// sent on the wire: never rename
	};

	#color = [ 1, 1, 1 ];

	constructor ( UUID, label ) {
		super( UUID, label );
		this.setOnCommand( this.commands.setColor, ( { color } ) => this.setColor( color ) );
	}

	/** @returns {number[]} copy */
	get color ( ) {
		return [ ...this.#color ];
	}

	/**
	 * @param {number[]} color - rgb, 0 to 1
	 * @param {boolean} [sync]
	 */
	setColor ( color, sync = false ) {
		this.#color = [ ...color ];
		this.onChange( this.commands.setColor, { color: this.color } );
		if ( sync ) {
			this.output( this.commands.setColor, { color: this.color } );
		}
	}

	getState ( ) {
		return { ...super.getState( ), color: this.color };
	}

	setState ( state ) {
		super.setState( state );
		if ( state.color !== undefined ) {
			this.setColor( state.color );
		}
	}
}

ModuleTypes.register( ColorModule );
```

Checklist:
1. extend `ModuleCore` ( or a module with the behavior you need, e.g. `ObjectModule` for the scene graph ), set a unique `static type`, extend `static commands`;
2. one command handler per command in the constructor, calling the method without sync;
3. one method `setX ( value, sync = false )` per property, change and command with the same data;
4. extend `getState` / `setState` with `super`, guard each field with `!== undefined`;
5. extend `delete( sync )` if the module holds references, calling `super.delete( sync )` last;
6. `ModuleTypes.register( Class )`, and add the file to `index.js`;
7. optional: a view ( `SyncModulesViews`, `ViewTypes.register` ) and a GUI ( `SyncModulesTUI`, `GUITypes.register` ). Without them the closest parent type's view and GUI are used;
8. tests in `SyncModules_TestClient` ( `tests/Modules.test.js` ); every type is already checked for label round trip, partial state and logs;
9. bump the `SyncModules` submodule in the server and the clients: a peer that does not know the type ignores it, and the server only keeps types it knows for late joiners.

## Compatibility rules
- Command strings and data shapes are the wire format: never rename or reshape them. Add new commands and new state fields instead.
- Older peers ignore unknown commands, unknown types and unknown state fields; newer peers apply only the state fields present.
- `tests/fixtures/wire.json` in the test client holds the payloads of the deployed version: the wire compatibility tests fail when an existing command changes.
