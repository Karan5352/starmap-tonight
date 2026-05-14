import type { Location } from '$lib/astronomy/types';
import type { WeatherForecast } from './open-meteo';

/**
 * Module-level forecast cache.
 *
 * Without this, every page transition that re-mounts the home dashboard
 * re-fetches the forecast and the Tonight Score computes briefly against
 * `weather: null` — which skips the cloud-cover deduction and produces an
 * artificially high score that flashes for a few hundred milliseconds
 * before the real fetch completes.
 *
 * Caching by rounded lat/lon (0.01° ≈ 1.1 km) gives a stable key for the
 * same place across navigations while still discriminating between cities.
 */

interface Entry {
	key: string;
	data: WeatherForecast;
	fetchedAt: number;
}

const TTL_MS = 10 * 60 * 1000;
let entry: Entry | null = null;

function keyFor(loc: Location): string {
	return `${loc.latitude.toFixed(2)},${loc.longitude.toFixed(2)}`;
}

export function getCachedWeather(loc: Location): WeatherForecast | null {
	if (!entry) return null;
	if (entry.key !== keyFor(loc)) return null;
	if (Date.now() - entry.fetchedAt > TTL_MS) return null;
	return entry.data;
}

export function setCachedWeather(loc: Location, data: WeatherForecast): void {
	entry = { key: keyFor(loc), data, fetchedAt: Date.now() };
}
