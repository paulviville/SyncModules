import ModuleTypes from "./Core/ModuleTypes.js";
import PointsModule from "./PointsModule.js";

/**
 * Control points of a Bezier curve, see PointsModule.
 * Legacy, kept for compatibility.
 */
export default class BezierCurveModule extends PointsModule {
	static type = "BezierCurveModule";
	static commands = {
		...super.commands,
	};

	constructor ( UUID, label ) {
		super( UUID, label );
	}
}

ModuleTypes.register( BezierCurveModule );
