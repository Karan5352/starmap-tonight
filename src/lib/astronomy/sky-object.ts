/**
 * Unified shape for anything the user can hover over or click in the sky
 * views: a star, a deep-sky object, a planet, or the moon. Used by the
 * canvas components to power tooltips and Wikipedia links without each
 * one knowing how to introspect every source type.
 */

import type { Star } from './bright-stars';
import { starWikipediaUrl } from './bright-stars';
import type { DeepSkyObject } from './deep-sky';
import { deepSkyWikipediaUrl } from './deep-sky';
import type { PlanetVisibility } from './planets';

export type SkyObjectKind = 'star' | 'dso' | 'planet' | 'moon' | 'sun';

export interface SkyObject {
	kind: SkyObjectKind;
	id: string;
	/** Big label, e.g. "Sirius" or "M31". */
	title: string;
	/** Smaller label, e.g. "α CMa · Canis Major" or "Andromeda Galaxy". */
	subtitle?: string;
	/** Short description used in the tooltip body. */
	note?: string;
	magnitude?: number;
	wikipediaUrl?: string;
}

const CONSTELLATION_NAMES: Record<string, string> = {
	UMa: 'Ursa Major',
	UMi: 'Ursa Minor',
	Cas: 'Cassiopeia',
	Ori: 'Orion',
	CMa: 'Canis Major',
	CMi: 'Canis Minor',
	Tau: 'Taurus',
	Gem: 'Gemini',
	Aur: 'Auriga',
	Lyr: 'Lyra',
	Cyg: 'Cygnus',
	Aql: 'Aquila',
	Boo: 'Boötes',
	CrB: 'Corona Borealis',
	Leo: 'Leo',
	Vir: 'Virgo',
	Sco: 'Scorpius',
	Sgr: 'Sagittarius',
	And: 'Andromeda',
	Peg: 'Pegasus',
	Per: 'Perseus',
	Cru: 'Crux',
	Cen: 'Centaurus',
	Car: 'Carina',
	Eri: 'Eridanus',
	PsA: 'Piscis Austrinus',
	Gru: 'Grus',
	Ari: 'Aries',
	Cet: 'Cetus',
	Hya: 'Hydra',
	TrA: 'Triangulum Australe',
	Dra: 'Draco',
	Cep: 'Cepheus',
	Her: 'Hercules',
	Del: 'Delphinus',
	Tri: 'Triangulum',
	Oph: 'Ophiuchus'
};

const DSO_TYPE_LABEL: Record<string, string> = {
	galaxy: 'Galaxy',
	nebula: 'Nebula',
	'cluster-open': 'Open cluster',
	'cluster-globular': 'Globular cluster',
	'cluster-extragalactic': 'Extragalactic'
};

export function fromStar(star: Star): SkyObject {
	const constName = CONSTELLATION_NAMES[star.constellation] ?? star.constellation;
	const bits = [star.bayer, constName].filter(Boolean);
	return {
		kind: 'star',
		id: star.id,
		title: star.name ?? star.bayer ?? star.id,
		subtitle: bits.join(' · '),
		magnitude: star.mag,
		wikipediaUrl: starWikipediaUrl(star) ?? undefined
	};
}

export function fromDso(dso: DeepSkyObject): SkyObject {
	return {
		kind: 'dso',
		id: dso.id,
		title: dso.name,
		subtitle: `${dso.catalog} · ${DSO_TYPE_LABEL[dso.type] ?? dso.type}`,
		note: dso.note,
		magnitude: dso.mag,
		wikipediaUrl: deepSkyWikipediaUrl(dso)
	};
}

export function fromPlanet(p: PlanetVisibility): SkyObject {
	return {
		kind: 'planet',
		id: `planet-${p.body}`,
		title: p.body,
		subtitle: 'Planet',
		magnitude: p.magnitude,
		wikipediaUrl: `https://en.wikipedia.org/wiki/${p.body}`
	};
}

export function moonObject(illuminationPct: number, phaseName: string): SkyObject {
	return {
		kind: 'moon',
		id: 'moon',
		title: 'Moon',
		subtitle: `${phaseName} · ${illuminationPct}% lit`,
		wikipediaUrl: 'https://en.wikipedia.org/wiki/Moon'
	};
}

export function sunObject(altDeg: number): SkyObject {
	return {
		kind: 'sun',
		id: 'sun',
		title: 'Sun',
		subtitle:
			altDeg > 0
				? `Our star · ${altDeg.toFixed(0)}° above the horizon`
				: 'Our star · below the horizon',
		magnitude: -26.7,
		wikipediaUrl: 'https://en.wikipedia.org/wiki/Sun'
	};
}
