import * as A from 'astronomy-engine';
import type { DarkWindow, DarknessClass, Location } from './types';

/**
 * Sun-altitude thresholds, in degrees below the horizon, that define the three
 * civilian twilight classes. -18° is when the residual airglow drops out and
 * the sky reaches "astronomical dark" — what visual observers actually want.
 */
const TWILIGHT_ALTITUDES: Record<Exclude<DarknessClass, 'none'>, number> = {
	civil: -6,
	nautical: -12,
	astronomical: -18
};

function observer(loc: Location): A.Observer {
	return new A.Observer(loc.latitude, loc.longitude, loc.elevationMeters ?? 0);
}

/** Find sunset and sunrise that bracket the given night. */
export function sunsetAndSunrise(loc: Location, noon: Date): { sunset: Date | null; sunrise: Date | null } {
	const obs = observer(loc);
	// Search a 30h window starting at local noon so we always get this evening's
	// set and the following morning's rise, even near the poles where rise/set
	// can shift dramatically across short spans.
	const setEvent = A.SearchRiseSet(A.Body.Sun, obs, -1, noon, 1);
	const startForRise = setEvent ?? noon;
	const riseEvent = A.SearchRiseSet(A.Body.Sun, obs, +1, startForRise, 1.25);
	return {
		sunset: setEvent ? setEvent.date : null,
		sunrise: riseEvent ? riseEvent.date : null
	};
}

/**
 * Compute the dark window for a given location and night.
 *
 * `nightOf` is interpreted as a local calendar date — we start the search at
 * local noon of that date and walk forward, so the returned window is "tonight
 * into tomorrow morning" rather than "yesterday into this morning."
 *
 * Returns the best (i.e. darkest) class of darkness that is actually achieved.
 * In polar summer the sky may only reach civil twilight — we surface that
 * truthfully rather than pretending the sky goes dark.
 */
export function darkWindow(loc: Location, nightOf: Date): DarkWindow {
	const obs = observer(loc);
	const noon = new Date(nightOf);
	noon.setHours(12, 0, 0, 0);

	const { sunset, sunrise } = sunsetAndSunrise(loc, noon);

	// Try the deepest darkness first and fall back. At each altitude we look
	// for an evening crossing (sun descending) and the next morning crossing
	// (sun ascending). If both exist we have a valid window of that class.
	for (const cls of ['astronomical', 'nautical', 'civil'] as const) {
		const alt = TWILIGHT_ALTITUDES[cls];
		const evening = A.SearchAltitude(A.Body.Sun, obs, -1, noon, 1, alt);
		if (!evening) continue;
		const morning = A.SearchAltitude(A.Body.Sun, obs, +1, evening.date, 1, alt);
		if (!morning) continue;

		const hours = (morning.date.getTime() - evening.date.getTime()) / 3_600_000;
		if (hours <= 0) continue;

		return {
			class: cls,
			start: evening.date,
			end: morning.date,
			sunset,
			sunrise,
			hours
		};
	}

	return {
		class: 'none',
		start: null,
		end: null,
		sunset,
		sunrise,
		hours: 0
	};
}
