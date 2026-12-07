# SyncModules

SyncModules is a library of small state objects ("modules") that stay in sync across peers: clients, and the server that relays their messages. It has no dependencies and uses ES modules.

```js
import ModulesRegistry, { TransformModule } from "./SyncModules/index.js";

const registry = new ModulesRegistry( ( payload ) => network.send( payload ) );
const transform = registry.addModule( TransformModule.type, crypto.randomUUID( ), true );
transform.updateTransform( { translation: [ 0, 1, 0 ] }, true );

/// incoming payloads
network.onPayload = ( payload ) => registry.getModule( payload.moduleUUID )?.input( payload );
```

Import `index.js` once: it registers every module type. `ModulesRegistry` can only create types that were imported somewhere.

Architecture, life cycle of a module and how to add one: [ARCHITECTURE.md](ARCHITECTURE.md).

## How it works
- **Changes**: every change is a method `( value, sync = false )`. It updates the state, calls the change callbacks (`onChange`) with the same data as the command ( `{ transform }`, `{ value }`, ... ), and sends the command if `sync` is true.
- **Received commands**: `input( payload )` calls the same method with `sync = false`, so a remote change is never sent back. A handler that throws is reported with `console.error` and does not throw further.
- **Payload**: `{ moduleUUID, timestamp, command, data }`. Command strings and data shapes are the wire format: never rename them, because deployed peers depend on them.
- **State**: `getState( )` / `setState( state )` carry the full state, and `outputState( )` makes a `SET_STATE` payload for late joiners. `setState` only applies the fields that are present, because older peers send partial states.
- **Lock**: every module has a synced `lock` flag ( `setLock( lock, sync )`, command `SET_LOCK`, in the state ). It is advisory: modules still accept changes, views / GUIs / controllers decide what locked means. GLTFModule keeps sending its legacy `LOCK` command.
- **Registry**: `ModulesRegistry` is itself a module (fixed UUID `00000000-0000-0000-0000-000000000000`) that syncs `ADD_MODULE` / `REMOVE_MODULE`.

## Listening to changes
```js
const unsubscribe = module.setOnChange( module.commands.updateTransform, ( { transform } ) => { ... } );
module.setOnChange( module.commands.any, ( data, change ) => { ... } ); /// every change
unsubscribe( );                                   /// removes this subscription only, safe to call twice
module.removeOnChange( change, callback );        /// same, by reference
```
`setOnCommand` / `removeOnCommand` work the same way for received commands. When the registry removes a module, it calls `commands.removeModule` change callbacks first, then `module.delete( sync )`, which clears the module's change callbacks.

## Adding a module
Copy `Core/TemplateModule.js`, which has the full checklist:
1. extend `ModuleCore` or a child, set `static type`, and extend `static commands` with `{ ...super.commands, ... }`;
2. add one handler per command in the constructor `( UUID, label )`;
3. write one method `setX ( value, sync = false )` per property. The `onChange` data has the same shape as the command data;
4. extend `getState` / `setState` with `super`, and guard each field with `!== undefined`;
5. extend `delete( sync )` if needed, calling `super.delete( sync )` last;
6. call `ModuleTypes.register( Class )` and add the file to `index.js`.

## Modules
| Module | Base | Data |
|---|---|---|
| ScalarModule, Vector3Module, TextModule, SwitchModule, TriggerModule | ModuleCore | value, vec3, string, boolean, event |
| TextLogModule | ModuleCore | ordered text entries |
| PingModule | ModuleCore | ping / pong round trips to every peer ( and the server ), local only |
| LineModule | ModuleCore | origin / end |
| TransformModule | ModuleCore | translation, rotation, scale |
| CameraModule, DisplaysModule | TransformModule | |
| ObjectModule | TransformModule | scene graph: parent / children |
| AmbientLightModule, PointLightModule, SpotLightModule, DirectionalLightModule | LightModule ( ObjectModule ) | |
| OPrimitiveModule, MeshModule, ImageModule, Image360Module | ObjectModule | |
| NoteModule | ObjectModule | string ( same as TextModule ), in the scene graph |
| AudioModule | ObjectModule | audio file, loop, volume, playback `{ playing, offset, startTime }`: each peer computes the position from its own clock ( late joiners included ) |
| PositionalAudioModule | AudioModule | ref / max distance, rolloff, distance model, directional cone; helper visibility ( local ) |
| AvatarModule | ObjectModule | tracked user: role -> child part ( head, left, right, chest ), one `UPDATE_POSE` moves every part |
| *Legacy*: FileModule, GLTFModule, PointsModule, BezierCurveModule, BezierPatchModule, PrimitiveModule, SkeletonModule | | kept for compatibility |

## Tests
Tests live in the separate `SyncModules_TestClient` repository, a browser test client with this repository as a submodule. They cover the bugs fixed so far, listener behavior, compatibility with recorded payloads from earlier versions, and end-to-end sync in memory or against a running `SyncModules_Server`.




##TODO:
ModuleCore: base class for all synchronization modules
ModulesRegistry: managers add/remove of modules 

Base types:
- ScalarModule: single number value
- ArrayModule: numbers in an array of size n
- Vector3Module: ArrayModule(3)
- Vector4Module: ArrayModule(4)
- Matrix44Module: ArrayModule(16)
- TextModule: string data
- ColorModule: ArrayModule(4)
- QuaternionModule: ArrayModule(4)
- BooleanModule
  
Actuator types
- TriggerModule
- ButtonModule: TriggerModule with graphics
- SwitchModule: booleanModule
- SliderModule: scalarModule
- JoystickModule
- InputModule
- mouseModule
- pointerModule

Other
- TransformModule
- PrimitivesModule
- MarkersModule
- CameraModule
- GLTFModule
- AnimationModule




##DONE:
