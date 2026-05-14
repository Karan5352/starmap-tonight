import * as A from 'astronomy-engine';
import type { Location, RiseSet, SkyPosition } from './types';

export type MoonPhaseName =
	| 'New'
	| 'Waxing Crescent'
	| 'First Quarter'
	| 'Waxing Gibbous'
	| 'Full'
	| 'Waning Gibbous'
	| 'Last Quarter'
	| 'Waning Crescent';

export interface MoonState {
	/** Illuminated fraction of the disk visible from Earth, 0..1. */
	illumination: number;
	/** Ecliptic phase angle in degrees; 0 = new, 90 = first quarter, 180 = full. */
	phaseDeg: number;
	/** Human-readable phase name. */
	phaseName: MoonPhaseName;
	/** True after the moon has passed full and is decreasing. */
	waning: boolean;
	/** Apparent magnitude (negative = brighter). */
	magnitude: number;
}

const PHASE_BUCKETS: Array<{ max: number; name: MoonPhaseName }> = [
	{ max: 22.5, name: 'New' },
	{ max: 67.5, name: 'Waxing Crescent' },
	{ max: 112.5, name: 'First Quarter' },
	{ max: 157.5, name: 'Waxing Gibbous' },
	{ max: 202.5, name: 'Full' },
	{ max: 247.5, name: 'Waning Gibbous' },
	{ max: 292.5, name: 'Last Quarter' },
	{ max: 337.5, name: 'Waning Crescent' },
	{ max: 360.01, name: 'New' }
];

function phaseNameFromAngle(phaseDeg: number): MoonPhaseName {
	for (const bucket of PHASE_BUCKETS) if (phaseDeg < bucket.max) return bucket.name;
	return 'New';
}

export function moonState(when: Date): MoonState {
	const illum = A.Illumination(A.Body.Moon, when);
	const phaseDeg = A.MoonPhase(when);
	return {
		illumination: illum.phase_fraction,
		phaseDeg,
		phaseName: phaseNameFromAngle(phaseDeg),
		waning: phaseDeg > 180,
		magnitude: illum.mag
	};
}

export function moonRiseSet(loc: Location, around: Date): RiseSet {
	const obs = new A.Observer(loc.latitude, loc.longitude, loc.elevationMeters ?? 0);
	// Look 12h backwards through 24h forwards so we always catch both events
	// regardless of where in the day we're called from.
	const start = new Date(around.getTime() - 12 * 3_600_000);
	const rise = A.SearchRiseSet(A.Body.Moon, obs, +1, start, 1.5);
	const set = A.SearchRiseSet(A.Body.Moon, obs, -1, start, 1.5);
	return { rise: rise?.date ?? null, set: set?.date ?? null };
}

export function moonPosition(loc: Location, when: Date): SkyPosition {
	const obs = new A.Observer(loc.latitude, loc.longitude, loc.elevationMeters ?? 0);
	const eq = A.Equator(A.Body.Moon, when, obs, true, true);
	const hor = A.Horizon(when, obs, eq.ra, eq.dec, 'normal');
	return { altitudeDeg: hor.altitude, azimuthDeg: hor.azimuth };
}

/**
 * Estimate how many hours of the given window are spoiled by a bright moon.
 *
 * "Spoiled" is a soft notion — even a half moon doesn't ruin observing of
 * bright targets — so we weight by illumination fraction. The returned value
 * is hours-equivalent of full-moon glare, not a hard duration.
 */
export function moonGlareHours(loc: Location, windowStart: Date, windowEnd: Date): number {
	if (windowEnd <= windowStart) return 0;
	const obs = new A.Observer(loc.latitude, loc.longitude, loc.elevationMeters ?? 0);
	const totalMs = windowEnd.getTime() - windowStart.getTime();
	// Sample every 15 minutes — finer than that buys us no real accuracy for a
	// glare estimate, and coarser misses moonset/moonrise inside the window.
	const stepMs = 15 * 60 * 1000;
	const steps = Math.max(1, Math.round(totalMs / stepMs));
	let glare = 0;
	for (let i = 0; i < steps; i++) {
		const t = new Date(windowStart.getTime() + (i + 0.5) * stepMs);
		const eq = A.Equator(A.Body.Moon, t, obs, true, true);
		const hor = A.Horizon(t, obs, eq.ra, eq.dec, 'normal');
		if (hor.altitude > 0) {
			const illum = A.Illumination(A.Body.Moon, t).phase_fraction;
			// Linear illumination scaling — close to perceived sky brightness
			// for this rough purpose, and easy to defend.
			glare += illum * (stepMs / 3_600_000);
		}
	}
	return glare;
}
