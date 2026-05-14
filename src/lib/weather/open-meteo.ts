import type { Location } from '$lib/astronomy/types';

/**
 * Open-Meteo client. No API key required, CORS-enabled, free for non-commercial
 * use. We ask only for the hourly variables we actually consume so the payload
 * stays small.
 *
 * Docs: https://open-meteo.com/en/docs
 */

export interface HourlyWeather {
	/** ISO timestamps, one per hour, in the forecast timezone. */
	time: string[];
	cloudCoverPct: number[];
	cloudCoverLowPct: number[];
	cloudCoverMidPct: number[];
	cloudCoverHighPct: number[];
	visibilityM: number[];
	temperature2mC: number[];
	dewPoint2mC: number[];
	windSpeed10mKmh: number[];
	relativeHumidityPct: number[];
}

export interface WeatherForecast {
	location: Location;
	timezone: string;
	utcOffsetSeconds: number;
	hourly: HourlyWeather;
}

const BASE = 'https://api.open-meteo.com/v1/forecast';

const HOURLY_VARS = [
	'cloud_cover',
	'cloud_cover_low',
	'cloud_cover_mid',
	'cloud_cover_high',
	'visibility',
	'temperature_2m',
	'dew_point_2m',
	'wind_speed_10m',
	'relative_humidity_2m'
] as const;

interface OpenMeteoResponse {
	timezone: string;
	utc_offset_seconds: number;
	hourly: {
		time: string[];
		cloud_cover: number[];
		cloud_cover_low: number[];
		cloud_cover_mid: number[];
		cloud_cover_high: number[];
		visibility: number[];
		temperature_2m: number[];
		dew_point_2m: number[];
		wind_speed_10m: number[];
		relative_humidity_2m: number[];
	};
}

export async function fetchWeather(
	loc: Location,
	options: { forecastDays?: number; fetchImpl?: typeof fetch } = {}
): Promise<WeatherForecast> {
	const forecastDays = options.forecastDays ?? 7;
	const f = options.fetchImpl ?? fetch;

	const params = new URLSearchParams({
		latitude: String(loc.latitude),
		longitude: String(loc.longitude),
		hourly: HOURLY_VARS.join(','),
		timezone: 'auto',
		forecast_days: String(forecastDays),
		wind_speed_unit: 'kmh',
		temperature_unit: 'celsius'
	});

	const res = await f(`${BASE}?${params.toString()}`);
	if (!res.ok) throw new Error(`Open-Meteo request failed: ${res.status} ${res.statusText}`);
	const data = (await res.json()) as OpenMeteoResponse;

	return {
		location: loc,
		timezone: data.timezone,
		utcOffsetSeconds: data.utc_offset_seconds,
		hourly: {
			time: data.hourly.time,
			cloudCoverPct: data.hourly.cloud_cover,
			cloudCoverLowPct: data.hourly.cloud_cover_low,
			cloudCoverMidPct: data.hourly.cloud_cover_mid,
			cloudCoverHighPct: data.hourly.cloud_cover_high,
			visibilityM: data.hourly.visibility,
			temperature2mC: data.hourly.temperature_2m,
			dewPoint2mC: data.hourly.dew_point_2m,
			windSpeed10mKmh: data.hourly.wind_speed_10m,
			relativeHumidityPct: data.hourly.relative_humidity_2m
		}
	};
}

/**
 * Average a per-hour series over the [start, end] window. Hours are matched
 * by absolute timestamp, which means we honor the forecast's local timezone
 * without having to do timezone math ourselves.
 *
 * Returns null if no forecast hours fall inside the window — useful for
 * displaying "beyond forecast range" rather than misleading zeros.
 */
export function averageOver(
	weather: WeatherForecast,
	pick: (h: HourlyWeather) => number[],
	start: Date,
	end: Date
): number | null {
	if (end <= start) return null;
	const series = pick(weather.hourly);
	const startMs = start.getTime();
	const endMs = end.getTime();
	const offsetMs = weather.utcOffsetSeconds * 1000;

	let sum = 0;
	let count = 0;
	for (let i = 0; i < weather.hourly.time.length; i++) {
		// Open-Meteo returns naive local timestamps; converting via
		// utc_offset_seconds gives us the correct absolute moment.
		const t = Date.parse(weather.hourly.time[i] + 'Z') - offsetMs;
		if (t >= startMs && t <= endMs) {
			sum += series[i];
			count++;
		}
	}
	return count > 0 ? sum / count : null;
}

/** Convenience: average cloud cover (%) over a window. */
export function averageCloudCover(weather: WeatherForecast, start: Date, end: Date): number | null {
	return averageOver(weather, (h) => h.cloudCoverPct, start, end);
}
