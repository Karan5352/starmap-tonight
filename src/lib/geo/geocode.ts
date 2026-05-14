import type { Location } from '$lib/astronomy/types';

/**
 * Geocoding via the Open-Meteo Geocoding API. We stay with one weather/geo
 * provider so the user only has to grant one origin and the timezone/elevation
 * we get here is consistent with the forecast we request later.
 *
 * Docs: https://open-meteo.com/en/docs/geocoding-api
 */

export interface GeoResult extends Location {
	name: string;
	country: string;
	admin1?: string;
	population?: number;
	timezone: string;
}

interface OMGeoResponse {
	results?: Array<{
		name: string;
		country: string;
		admin1?: string;
		population?: number;
		latitude: number;
		longitude: number;
		elevation: number;
		timezone: string;
	}>;
}

const BASE = 'https://geocoding-api.open-meteo.com/v1/search';

export async function searchPlaces(
	query: string,
	options: { count?: number; fetchImpl?: typeof fetch } = {}
): Promise<GeoResult[]> {
	if (query.trim().length < 2) return [];
	const params = new URLSearchParams({
		name: query.trim(),
		count: String(options.count ?? 8),
		language: 'en',
		format: 'json'
	});
	const f = options.fetchImpl ?? fetch;
	const res = await f(`${BASE}?${params.toString()}`);
	if (!res.ok) throw new Error(`Geocoding failed: ${res.status}`);
	const data = (await res.json()) as OMGeoResponse;
	return (data.results ?? []).map((r) => ({
		name: r.name,
		country: r.country,
		admin1: r.admin1,
		population: r.population,
		latitude: r.latitude,
		longitude: r.longitude,
		elevationMeters: r.elevation,
		timezone: r.timezone,
		label: [r.name, r.admin1, r.country].filter(Boolean).join(', ')
	}));
}

/** Resolve the user's location via the browser geolocation API. */
export function browserLocation(timeoutMs = 8000): Promise<Location> {
	return new Promise((resolve, reject) => {
		if (typeof navigator === 'undefined' || !navigator.geolocation) {
			reject(new Error('Geolocation not available'));
			return;
		}
		navigator.geolocation.getCurrentPosition(
			(pos) =>
				resolve({
					latitude: pos.coords.latitude,
					longitude: pos.coords.longitude,
					elevationMeters: pos.coords.altitude ?? undefined,
					label: 'My location'
				}),
			(err) => reject(new Error(err.message || 'Geolocation denied')),
			{ enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 5 * 60 * 1000 }
		);
	});
}
