/// SyncModules entry point: importing this file registers every module type in ModuleTypes.
/// Servers and clients that receive ADD_MODULE for any type must import it ( a type that was
/// never imported is unknown to ModulesRegistry ).
///
/// import ModulesRegistry from "./SyncModules/index.js";
/// import { ModulesRegistry, TransformModule } from "./SyncModules/index.js";

export { default as ModuleCore } from "./Core/ModuleCore.js";
export { default as ModuleTypes } from "./Core/ModuleTypes.js";
export { default as ModulesRegistry, default } from "./Core/ModulesRegistry.js";
export { default as uuid } from "./Core/uuid.js";

/// Abstract, not registered
export { default as LightModule } from "./LightModule.js";

export { default as AmbientLightModule } from "./AmbientLightModule.js";
export { default as AudioModule } from "./AudioModule.js";
export { default as AvatarModule } from "./AvatarModule.js";
export { default as BezierCurveModule } from "./BezierCurveModule.js";
export { default as BezierPatchModule } from "./BezierPatchModule.js";
export { default as CameraModule } from "./CameraModule.js";
export { default as DirectionalLightModule } from "./DirectionalLightModule.js";
export { default as DisplaysModule } from "./DisplaysModule.js";
export { default as FileModule } from "./FileModule.js";
export { default as GLTFModule } from "./GLTFModule.js";
export { default as Image360Module } from "./Image360Module.js";
export { default as ImageModule } from "./ImageModule.js";
export { default as LineModule } from "./LineModule.js";
export { default as MeshModule } from "./MeshModule.js";
export { default as NoteModule } from "./NoteModule.js";
export { default as OPrimitiveModule } from "./OPrimitiveModule.js";
export { default as PingModule } from "./PingModule.js";
export { default as ObjectModule } from "./ObjectModule.js";
export { default as PointLightModule } from "./PointLightModule.js";
export { default as PointsModule } from "./PointsModule.js";
export { default as PositionalAudioModule } from "./PositionalAudioModule.js";
export { default as PrimitiveModule } from "./PrimitiveModule.js";
export { default as ScalarModule } from "./ScalarModule.js";
export { default as SkeletonModule } from "./SkeletonModule.js";
export { default as SpotLightModule } from "./SpotLightModule.js";
export { default as SwitchModule } from "./SwitchModule.js";
export { default as TextLogModule } from "./TextLogModule.js";
export { default as TextModule } from "./TextModule.js";
export { default as TransformModule } from "./TransformModule.js";
export { default as TriggerModule } from "./TriggerModule.js";
export { default as Vector3Module } from "./Vector3Module.js";
