/**
 * Projection helpers for the "look around the sky" view.
 *
 * `gnomonicProject` projects a sky position (az, alt) onto a tangent plane
 * at the view centre — a gnomonic projection. Unlike the
 * stereographic-from-zenith projection used in the planisphere, this is
 * the natural projection for "look through a window at the sky."
 * Straight celestial lines stay straight on screen, and angular distances
 * near the view centre are preserved.
 */

const DEG = Math.PI / 180;

export interface ViewDirection {
	azDeg: number;
	altDeg: number;
	/** Roll about the line of sight, used to keep "up" sensible on screen. */
	rollDeg: number;
}

/**
 * Gnomonic projection of a sky position onto the tangent plane at the view
 * centre. Returns screen offsets in pixels from the centre, plus a
 * visibility flag (false when the point is behind the observer).
 *
 * `focal` is the effective focal length in pixels, derived from the desired
 * field of view: `focal = (canvasWidth / 2) / tan(fovDeg / 2)`.
 *
 * `rollRad` rotates the projected plane to compensate for phone roll, so
 * "up" on screen stays roughly aligned with the zenith.
 */
export function gnomonicProject(
	azDeg: number,
	altDeg: number,
	centerAzDeg: number,
	centerAltDeg: number,
	focal: number,
	rollRad = 0
): { x: number; y: number; visible: boolean } {
	const phi = altDeg * DEG;
	const lambda = azDeg * DEG;
	const phi0 = centerAltDeg * DEG;
	const lambda0 = centerAzDeg * DEG;
	const dLambda = lambda - lambda0;

	const cosC =
		Math.sin(phi0) * Math.sin(phi) +
		Math.cos(phi0) * Math.cos(phi) * Math.cos(dLambda);

	// Behind the observer or right at the edge — drop it.
	if (cosC <= 0.05) return { x: 0, y: 0, visible: false };

	const xTan = (Math.cos(phi) * Math.sin(dLambda)) / cosC;
	const yTan =
		(Math.cos(phi0) * Math.sin(phi) -
			Math.sin(phi0) * Math.cos(phi) * Math.cos(dLambda)) /
		cosC;

	// Apply roll so the chart stays oriented as the phone tilts side to side.
	const cR = Math.cos(rollRad);
	const sR = Math.sin(rollRad);
	const x = xTan * cR + yTan * sR;
	const y = -xTan * sR + yTan * cR;

	return {
		x: x * focal,
		// Canvas y grows downward; flip so higher-altitude objects render higher.
		y: -y * focal,
		visible: true
	};
}

/** Focal length in pixels for a given horizontal FOV across a canvas of `widthPx`. */
export function focalForFov(widthPx: number, fovDeg: number): number {
	return widthPx / 2 / Math.tan((fovDeg / 2) * DEG);
}

/** Angular distance between two (az, alt) points, in degrees. */
export function angularDistance(
	az1: number,
	alt1: number,
	az2: number,
	alt2: number
): number {
	const phi1 = alt1 * DEG;
	const phi2 = alt2 * DEG;
	const dLambda = (az2 - az1) * DEG;
	const cosD =
		Math.sin(phi1) * Math.sin(phi2) +
		Math.cos(phi1) * Math.cos(phi2) * Math.cos(dLambda);
	return Math.acos(Math.max(-1, Math.min(1, cosD))) / DEG;
}
