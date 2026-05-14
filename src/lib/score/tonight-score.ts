import type { DarkWindow, Location } from '$lib/astronomy/types';
import { moonGlareHours, moonState } from '$lib/astronomy/moon';
import { averageOver, type WeatherForecast } from '$lib/weather/open-meteo';

/**
 * Tonight Score — an opinionated 0..100 number that combines the dark window,
 * cloud cover, moonlight and atmospheric humidity into a single answer to
 * "is it worth going out?"
 *
 * The score is deliberately transparent: every deduction is named, given a
 * natural-language phrase, and surfaced to the UI alongside the number. A
 * user can disagree with the weightings, but they should never be left
 * wondering what produced them.
 */

export type ScoreTier = 'excellent' | 'good' | 'fair' | 'poor' | 'forget-it';

export interface ScoreReason {
	/** Short label shown in the deduction list. */
	label: string;
	/**
	 * Natural-language fragment used in the one-sentence summary. Phrased to
	 * compose cleanly when prefixed by "with" or joined with "and".
	 */
	phrase: string;
	/** Points lost (negative number). */
	delta: number;
	/** Optional long-form explanation. */
	detail?: string;
}

export interface TonightScore {
	score: number;
	tier: ScoreTier;
	summary: string;
	reasons: ScoreReason[];
	/** Inputs surfaced for the UI so it doesn't have to recompute them. */
	inputs: {
		darkHours: number;
		darkClass: DarkWindow['class'];
		avgCloudPct: number | null;
		avgHumidityPct: number | null;
		moonIllumination: number;
		moonGlareRatio: number;
	};
}

function tierFor(score: number): ScoreTier {
	if (score >= 85) return 'excellent';
	if (score >= 70) return 'good';
	if (score >= 50) return 'fair';
	if (score >= 25) return 'poor';
	return 'forget-it';
}

function tierPrefix(tier: ScoreTier): string {
	switch (tier) {
		case 'excellent':
			return 'A keeper';
		case 'good':
			return 'Worth the trip';
		case 'fair':
			return 'Workable for bright targets';
		case 'poor':
			return 'Marginal';
		case 'forget-it':
			return 'Not your night';
	}
}

/**
 * Build the one-sentence verdict. Picks the two largest deductions by
 * absolute delta and weaves their natural-language phrases into the
 * tier-appropriate framing. When there are no major deductions, describes
 * the positives instead so the sentence still says something useful.
 */
function buildSummary(
	tier: ScoreTier,
	reasons: ScoreReason[],
	dark: DarkWindow,
	cloudPct: number | null
): string {
	if (dark.class === 'none') {
		return 'The sun never gets far enough below the horizon tonight — go indoors and read.';
	}

	const prefix = tierPrefix(tier);

	// Top two deductions, sorted by impact.
	const top = [...reasons].sort((a, b) => a.delta - b.delta).slice(0, 2);

	if (top.length === 0) {
		// No deductions at all — call out the positives so the sentence
		// isn't dead air.
		const goodBits: string[] = [];
		if (cloudPct != null && cloudPct < 15) goodBits.push('clear skies');
		if (dark.hours >= 6) goodBits.push(`${dark.hours.toFixed(1)}h of true dark`);
		goodBits.push('moon out of the picture');
		return `${prefix}. ${joinNatural(goodBits.slice(0, 3))} — get out there.`;
	}

	if (top.length === 1) {
		const tail =
			tier === 'excellent' || tier === 'good'
				? `${top[0].phrase} is the only thing nudging the score down.`
				: `${capitalize(top[0].phrase)} is what's costing you tonight.`;
		return `${prefix}. ${tail}`;
	}

	return `${prefix}. ${capitalize(top[0].phrase)} and ${top[1].phrase}.`;
}

function joinNatural(items: string[]): string {
	if (items.length === 0) return '';
	if (items.length === 1) return items[0];
	if (items.length === 2) return `${items[0]} and ${items[1]}`;
	return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

function capitalize(s: string): string {
	return s.charAt(0).toUpperCase() + s.slice(1);
}

function cloudTag(pct: number): string {
	if (pct < 15) return 'mostly clear skies';
	if (pct < 40) return 'broken cloud';
	if (pct < 75) return 'heavy cloud';
	return 'overcast skies';
}

export interface ScoreOptions {
	location: Location;
	dark: DarkWindow;
	weather: WeatherForecast | null;
}

export function tonightScore({ location, dark, weather }: ScoreOptions): TonightScore {
	let score = 100;
	const reasons: ScoreReason[] = [];

	// Reference moment for moon phase: middle of the dark window if there is
	// one, otherwise sunset or "now".
	const midDark =
		dark.start && dark.end
			? new Date((dark.start.getTime() + dark.end.getTime()) / 2)
			: dark.sunset ?? new Date();
	const moon = moonState(midDark);

	// 1. Darkness class — civil twilight is fine for the moon, useless for
	//    galaxies. We charge heavily for not reaching astronomical dark.
	if (dark.class === 'none') {
		score -= 80;
		reasons.push({
			label: 'No real darkness',
			phrase: 'no real darkness tonight',
			delta: -80,
			detail: 'The sun stays above -6° altitude all night at this latitude and date.'
		});
	} else if (dark.class === 'civil') {
		score -= 30;
		reasons.push({
			label: 'Only civil twilight',
			phrase: 'only civil twilight at its darkest',
			delta: -30,
			detail: 'Sun stays above -12°. Bright objects only.'
		});
	} else if (dark.class === 'nautical') {
		score -= 12;
		reasons.push({
			label: 'No astronomical dark',
			phrase: "a sky that doesn't fully blacken",
			delta: -12,
			detail: 'Sun stays above -18°. The sky never fully blackens.'
		});
	}

	// 2. Short dark window
	if (dark.class !== 'none' && dark.hours < 2) {
		const d = Math.round(-15 - (2 - dark.hours) * 5);
		score += d;
		reasons.push({
			label: 'Short dark window',
			phrase: `only ${dark.hours.toFixed(1)}h of true dark`,
			delta: d,
			detail: `Only ${dark.hours.toFixed(1)}h between deep twilights.`
		});
	} else if (dark.class !== 'none' && dark.hours < 4) {
		score -= 6;
		reasons.push({
			label: 'Short dark window',
			phrase: `a short dark window of ${dark.hours.toFixed(1)}h`,
			delta: -6,
			detail: `${dark.hours.toFixed(1)}h of true dark.`
		});
	}

	// 3. Cloud cover (averaged across the dark window when it exists)
	let avgCloud: number | null = null;
	if (weather && dark.start && dark.end) {
		avgCloud = averageOver(weather, (h) => h.cloudCoverPct, dark.start, dark.end);
	} else if (weather) {
		// Fall back to averaging across local evening hours
		const eveStart = dark.sunset ?? new Date();
		const eveEnd = new Date(eveStart.getTime() + 6 * 3_600_000);
		avgCloud = averageOver(weather, (h) => h.cloudCoverPct, eveStart, eveEnd);
	}

	if (avgCloud != null) {
		// Smoothly graded penalty up to about -55 for total overcast.
		// 0% -> 0, 25% -> -8, 50% -> -22, 75% -> -38, 100% -> -55
		const cloudPenalty = -Math.round((avgCloud / 100) ** 1.4 * 55);
		if (cloudPenalty < 0) {
			score += cloudPenalty;
			reasons.push({
				label: `${Math.round(avgCloud)}% cloud cover`,
				phrase: `${Math.round(avgCloud)}% cloud cover (${cloudTag(avgCloud)})`,
				delta: cloudPenalty,
				detail: 'Hourly average over the dark window.'
			});
		}
	}

	// 4. Moonlight — weighted by how much of the dark window the moon is up
	//    and how illuminated it is.
	let moonRatio = 0;
	if (dark.start && dark.end) {
		const glare = moonGlareHours(location, dark.start, dark.end);
		moonRatio = dark.hours > 0 ? glare / dark.hours : 0;
		const moonPenalty = -Math.round(moonRatio * 28);
		if (moonPenalty <= -2) {
			const illumPct = Math.round(moon.illumination * 100);
			score += moonPenalty;
			reasons.push({
				label: `Moon ${illumPct}% lit`,
				phrase:
					moonRatio > 0.85
						? `a ${illumPct}% moon up nearly all night`
						: moonRatio > 0.4
							? `a ${illumPct}% moon up for much of the dark window`
							: `a ${illumPct}% moon lighting part of the dark window`,
				delta: moonPenalty,
				detail:
					moonRatio > 0.85
						? 'Moon is up and bright through nearly the whole dark window.'
						: moonRatio > 0.4
							? 'Moon is up for a significant slice of the dark window.'
							: 'Moon lights up part of the dark window — wait for it to set.'
			});
		}
	}

	// 5. Humidity — penalises hazy/transparent-sky nights even when the
	//    cloud forecast looks fine. The penalty scales down as cloud cover
	//    rises so we don't double-charge for the same atmospheric water.
	let avgHumidity: number | null = null;
	if (weather && dark.start && dark.end) {
		avgHumidity = averageOver(
			weather,
			(h) => h.relativeHumidityPct,
			dark.start,
			dark.end
		);
	}

	if (avgHumidity != null && avgHumidity > 55) {
		// Base humidity penalty: 55% -> 0, 80% -> ~-7, 100% -> -12
		const basePenalty = -Math.round(((avgHumidity - 55) / 45) * 12);
		// Attenuate when clouds already account for the moisture in the sky.
		const cloudFraction = avgCloud != null ? avgCloud / 100 : 0;
		const attenuated = Math.round(basePenalty * (1 - cloudFraction * 0.85));
		if (attenuated <= -2) {
			const hPct = Math.round(avgHumidity);
			score += attenuated;
			reasons.push({
				label: `${hPct}% humidity`,
				phrase:
					avgHumidity > 88
						? `${hPct}% humidity (haze likely)`
						: `${hPct}% humidity dulling the transparency`,
				delta: attenuated,
				detail:
					avgHumidity > 88
						? 'Air is near saturation — expect haze, dew, and reduced star contrast.'
						: 'High humidity tends to mute faint targets even under technically clear skies.'
			});
		}
	}

	score = Math.max(0, Math.min(100, Math.round(score)));
	const tier = tierFor(score);

	return {
		score,
		tier,
		summary: buildSummary(tier, reasons, dark, avgCloud),
		reasons,
		inputs: {
			darkHours: dark.hours,
			darkClass: dark.class,
			avgCloudPct: avgCloud,
			avgHumidityPct: avgHumidity,
			moonIllumination: moon.illumination,
			moonGlareRatio: moonRatio
		}
	};
}
