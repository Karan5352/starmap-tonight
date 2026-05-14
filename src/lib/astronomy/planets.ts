import * as A from 'astronomy-engine';
import type { Location, SkyPosition } from './types';

export type PlanetName =
	| 'Mercury'
	| 'Venus'
	| 'Mars'
	| 'Jupiter'
	| 'Saturn'
	| 'Uranus'
	| 'Neptune';

export interface PlanetVisibility {
	body: PlanetName;
	position: SkyPosition;
	magnitude: number;
	/** Naked-eye visibility based on magnitude and altitude. */
	nakedEye: boolean;
	/** Visible with binoculars or a small telescope (mag < ~9). */
	binocular: boolean;
	/** Angular elongation from the sun, degrees. Useful to flag "near-sun" planets. */
	elongationDeg: number;
}

const ALL_PLANETS: PlanetName[] = [
	'Mercury',
	'Venus',
	'Mars',
	'Jupiter',
	'Saturn',
	'Uranus',
	'Neptune'
];

export function planetsAt(loc: Location, when: Date): PlanetVisibility[] {
	const obs = new A.Observer(loc.latitude, loc.longitude, loc.elevationMeters ?? 0);
	return ALL_PLANETS.map((name) => {
		const body = A.Body[name];
		const eq = A.Equator(body, when, obs, true, true);
		const hor = A.Horizon(when, obs, eq.ra, eq.dec, 'normal');
		const illum = A.Illumination(body, when);
		const elong = A.Elongation(body, when);
		const nakedEye =
			hor.altitude > 3 &&
			illum.mag < 5 &&
			(name !== 'Mercury' || elong.elongation > 12);
		// Uranus and Neptune are visible in binoculars under dark skies; we
		// include them so the look-around view can render the full planet
		// family rather than pretending the solar system ends at Saturn.
		const binocular = hor.altitude > 3 && illum.mag < 9 && elong.elongation > 10;
		return {
			body: name,
			position: { altitudeDeg: hor.altitude, azimuthDeg: hor.azimuth },
			magnitude: illum.mag,
			elongationDeg: elong.elongation,
			nakedEye,
			binocular
		};
	});
}
