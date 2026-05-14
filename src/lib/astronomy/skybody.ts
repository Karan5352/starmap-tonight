import * as A from 'astronomy-engine';
import type { Location, SkyPosition } from './types';

/**
 * Project a fixed-sky position (J2000 RA in hours, Dec in degrees) to the
 * observer's horizontal frame at a given moment. Used for the bright-star
 * catalogue when rendering the sky chart.
 */
export function raDecToHorizontal(
	loc: Location,
	when: Date,
	raHours: number,
	decDeg: number,
	refraction: 'normal' | 'jplhor' | null = 'normal'
): SkyPosition {
	const obs = new A.Observer(loc.latitude, loc.longitude, loc.elevationMeters ?? 0);
	const hor = A.Horizon(when, obs, raHours, decDeg, refraction ?? '');
	return { altitudeDeg: hor.altitude, azimuthDeg: hor.azimuth };
}

/**
 * Apparent altitude/azimuth of any solar-system body at a given moment.
 * Includes atmospheric refraction so the horizon line matches what an
 * observer would actually see.
 */
export function bodyPosition(
	body: A.Body,
	loc: Location,
	when: Date
): SkyPosition & { ra: number; dec: number } {
	const obs = new A.Observer(loc.latitude, loc.longitude, loc.elevationMeters ?? 0);
	const eq = A.Equator(body, when, obs, true, true);
	const hor = A.Horizon(when, obs, eq.ra, eq.dec, 'normal');
	return {
		altitudeDeg: hor.altitude,
		azimuthDeg: hor.azimuth,
		ra: eq.ra,
		dec: eq.dec
	};
}

/** Apparent position of the Sun for a given observer and moment. */
export function sunPosition(loc: Location, when: Date): SkyPosition {
	const obs = new A.Observer(loc.latitude, loc.longitude, loc.elevationMeters ?? 0);
	const eq = A.Equator(A.Body.Sun, when, obs, true, true);
	const hor = A.Horizon(when, obs, eq.ra, eq.dec, 'normal');
	return { altitudeDeg: hor.altitude, azimuthDeg: hor.azimuth };
}
