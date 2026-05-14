/**
 * A small, curated set of deep-sky objects bright enough to be interesting
 * to a naked-eye or binocular observer. Positions are J2000.
 *
 * Why hand-curated and not the full Messier or NGC catalogue: nearly all
 * deep-sky objects beyond mag 6 require a telescope. The point of this
 * list is to flag the things a stargazer can actually find — the bright
 * showpieces and a few "show your friend through binoculars" targets.
 *
 * Magnitudes are integrated visual; for extended objects (galaxies,
 * nebulae) the surface brightness is what really matters but mag is a
 * reasonable proxy for "is it worth pointing at this from a city?"
 */

export type DeepSkyType =
	| 'galaxy'
	| 'nebula'
	| 'cluster-open'
	| 'cluster-globular'
	| 'cluster-extragalactic';

export interface DeepSkyObject {
	id: string;
	/** Catalogue designation, used in labels (e.g. "M31", "NGC 869"). */
	catalog: string;
	/** Common name where one exists; falls back to catalog. */
	name: string;
	type: DeepSkyType;
	/** J2000, decimal hours. */
	raHours: number;
	/** J2000, decimal degrees. */
	decDeg: number;
	/** Integrated visual magnitude. */
	mag: number;
	/** Apparent angular diameter, arcminutes. Used to size the glyph. */
	sizeArcmin: number;
	/** One-sentence description for tooltips/labels. */
	note?: string;
	/** Wikipedia article title. Spaces become underscores in the URL. */
	wikiTitle?: string;
}

/** Build a Wikipedia URL for a DSO. */
export function deepSkyWikipediaUrl(o: DeepSkyObject): string {
	const title = o.wikiTitle ?? o.name;
	return `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/\s+/g, '_'))}`;
}

export const DEEP_SKY: DeepSkyObject[] = [
	{
		id: 'm31',
		catalog: 'M31',
		name: 'Andromeda Galaxy',
		type: 'galaxy',
		raHours: 0.7123,
		decDeg: 41.2692,
		mag: 3.4,
		sizeArcmin: 178,
		note: 'Nearest spiral galaxy — visible to the naked eye from a dark site.',
		wikiTitle: 'Andromeda Galaxy'
	},
	{
		id: 'm33',
		catalog: 'M33',
		name: 'Triangulum Galaxy',
		type: 'galaxy',
		raHours: 1.5642,
		decDeg: 30.6602,
		mag: 5.7,
		sizeArcmin: 71,
		note: 'A challenging naked-eye target; one of the most distant things a human can see unaided.'
	},
	{
		id: 'm42',
		catalog: 'M42',
		name: 'Orion Nebula',
		type: 'nebula',
		raHours: 5.5881,
		decDeg: -5.391,
		mag: 4.0,
		sizeArcmin: 65,
		note: 'A stellar nursery in the sword of Orion. Visible as a fuzzy patch under dark skies.'
	},
	{
		id: 'm45',
		catalog: 'M45',
		name: 'Pleiades',
		type: 'cluster-open',
		raHours: 3.79,
		decDeg: 24.117,
		mag: 1.6,
		sizeArcmin: 110,
		note: 'The "Seven Sisters". Six or seven stars resolve to the naked eye.'
	},
	{
		id: 'm44',
		catalog: 'M44',
		name: 'Beehive Cluster',
		type: 'cluster-open',
		raHours: 8.6717,
		decDeg: 19.667,
		mag: 3.1,
		sizeArcmin: 95,
		note: 'A naked-eye smudge between Castor and Regulus.'
	},
	{
		id: 'ngc869',
		catalog: 'NGC 869/884',
		name: 'Double Cluster',
		type: 'cluster-open',
		raHours: 2.3361,
		decDeg: 57.1408,
		mag: 4.3,
		sizeArcmin: 60,
		note: 'Two open clusters side-by-side in Perseus.'
	},
	{
		id: 'm13',
		catalog: 'M13',
		name: 'Hercules Cluster',
		type: 'cluster-globular',
		raHours: 16.6948,
		decDeg: 36.4613,
		mag: 5.8,
		sizeArcmin: 20,
		note: 'The brightest globular cluster in northern skies.',
		wikiTitle: 'Messier 13'
	},
	{
		id: 'm22',
		catalog: 'M22',
		name: 'Sagittarius Cluster',
		type: 'cluster-globular',
		raHours: 18.6066,
		decDeg: -23.9047,
		mag: 5.1,
		sizeArcmin: 32,
		note: 'A globular cluster rivalling Omega Centauri for those who can see Sagittarius.',
		wikiTitle: 'Messier 22'
	},
	{
		id: 'm8',
		catalog: 'M8',
		name: 'Lagoon Nebula',
		type: 'nebula',
		raHours: 18.0606,
		decDeg: -24.3867,
		mag: 6.0,
		sizeArcmin: 90,
		note: 'A large emission nebula in the Milky Way, easy in binoculars.'
	},
	{
		id: 'm81',
		catalog: 'M81',
		name: "Bode's Galaxy",
		type: 'galaxy',
		raHours: 9.9259,
		decDeg: 69.0653,
		mag: 6.9,
		sizeArcmin: 27,
		note: 'A bright spiral near the Big Dipper, paired with M82 in binoculars.'
	},
	{
		id: 'omega-cen',
		catalog: 'NGC 5139',
		name: 'Omega Centauri',
		type: 'cluster-globular',
		raHours: 13.4464,
		decDeg: -47.4795,
		mag: 3.7,
		sizeArcmin: 36,
		note: 'The largest globular cluster in the Milky Way; naked-eye from southern skies.'
	},
	{
		id: 'lmc',
		catalog: 'LMC',
		name: 'Large Magellanic Cloud',
		type: 'cluster-extragalactic',
		raHours: 5.3917,
		decDeg: -69.7561,
		mag: 0.9,
		sizeArcmin: 645,
		note: "A satellite galaxy of the Milky Way, naked-eye from the southern hemisphere."
	},
	{
		id: 'smc',
		catalog: 'SMC',
		name: 'Small Magellanic Cloud',
		type: 'cluster-extragalactic',
		raHours: 0.8783,
		decDeg: -72.8275,
		mag: 2.7,
		sizeArcmin: 320,
		note: "The other Magellanic Cloud — fainter, smaller, also visible to the naked eye."
	},
	{
		id: 'eta-car',
		catalog: 'NGC 3372',
		name: 'Carina Nebula',
		type: 'nebula',
		raHours: 10.7338,
		decDeg: -59.8678,
		mag: 1.0,
		sizeArcmin: 120,
		note: 'A bright southern emission nebula four times the size of the Orion Nebula.'
	},
	{
		id: 'coal-sack',
		catalog: 'C 99',
		name: 'Coalsack',
		type: 'nebula',
		raHours: 12.8333,
		decDeg: -63.0,
		mag: 8,
		sizeArcmin: 420,
		note: 'A famous dark nebula near the Southern Cross — a hole in the Milky Way.',
		wikiTitle: 'Coalsack Nebula'
	},

	// More Messier showpieces — these are dimmer (binocular/small-telescope
	// targets), but they're famous and add depth to the sky.
	{
		id: 'm7',
		catalog: 'M7',
		name: "Ptolemy's Cluster",
		type: 'cluster-open',
		raHours: 17.8961,
		decDeg: -34.7944,
		mag: 3.3,
		sizeArcmin: 80,
		note: 'A bright open cluster in Scorpius, named after Ptolemy who catalogued it.',
		wikiTitle: 'Messier 7'
	},
	{
		id: 'm6',
		catalog: 'M6',
		name: 'Butterfly Cluster',
		type: 'cluster-open',
		raHours: 17.6712,
		decDeg: -32.2522,
		mag: 4.2,
		sizeArcmin: 25,
		note: "Open cluster shaped like a butterfly, neighbour to Ptolemy's Cluster.",
		wikiTitle: 'Butterfly Cluster'
	},
	{
		id: 'hyades',
		catalog: 'Mel 25',
		name: 'Hyades',
		type: 'cluster-open',
		raHours: 4.4667,
		decDeg: 15.8667,
		mag: 0.5,
		sizeArcmin: 330,
		note: 'The V-shape forming the face of Taurus, with Aldebaran in the foreground.',
		wikiTitle: 'Hyades (star cluster)'
	},
	{
		id: 'm5',
		catalog: 'M5',
		name: 'Messier 5',
		type: 'cluster-globular',
		raHours: 15.3094,
		decDeg: 2.0828,
		mag: 5.6,
		sizeArcmin: 17,
		note: 'One of the brightest northern globulars — about 13 billion years old.',
		wikiTitle: 'Messier 5'
	},
	{
		id: 'm27',
		catalog: 'M27',
		name: 'Dumbbell Nebula',
		type: 'nebula',
		raHours: 19.9933,
		decDeg: 22.7211,
		mag: 7.5,
		sizeArcmin: 8,
		note: 'A planetary nebula in Vulpecula; one of the easiest to find with binoculars.',
		wikiTitle: 'Dumbbell Nebula'
	},
	{
		id: 'm57',
		catalog: 'M57',
		name: 'Ring Nebula',
		type: 'nebula',
		raHours: 18.8908,
		decDeg: 33.0292,
		mag: 8.8,
		sizeArcmin: 1.4,
		note: 'A tiny smoke ring of a planetary nebula tucked between β and γ Lyrae.',
		wikiTitle: 'Ring Nebula'
	},
	{
		id: 'm51',
		catalog: 'M51',
		name: 'Whirlpool Galaxy',
		type: 'galaxy',
		raHours: 13.4979,
		decDeg: 47.1953,
		mag: 8.4,
		sizeArcmin: 11,
		note: 'A face-on spiral interacting with NGC 5195 — the textbook colliding pair.',
		wikiTitle: 'Whirlpool Galaxy'
	},
	{
		id: 'm101',
		catalog: 'M101',
		name: 'Pinwheel Galaxy',
		type: 'galaxy',
		raHours: 14.0533,
		decDeg: 54.3492,
		mag: 7.9,
		sizeArcmin: 24,
		note: 'A large, face-on spiral north of the Big Dipper handle.',
		wikiTitle: 'Pinwheel Galaxy'
	},
	{
		id: 'm104',
		catalog: 'M104',
		name: 'Sombrero Galaxy',
		type: 'galaxy',
		raHours: 12.6665,
		decDeg: -11.6231,
		mag: 8.0,
		sizeArcmin: 9,
		note: 'An edge-on spiral with a dramatic dust lane, near the Virgo–Corvus border.',
		wikiTitle: 'Sombrero Galaxy'
	},
	{
		id: 'm92',
		catalog: 'M92',
		name: 'Messier 92',
		type: 'cluster-globular',
		raHours: 17.2861,
		decDeg: 43.1361,
		mag: 6.4,
		sizeArcmin: 14,
		note: 'A bright globular cluster, often overshadowed by its neighbour M13.',
		wikiTitle: 'Messier 92'
	},

	// Famous nebulae and clusters in the summer Milky Way (Sagittarius /
	// Scutum / Serpens region) that anyone looking through binoculars will
	// have heard of.
	{
		id: 'm11',
		catalog: 'M11',
		name: 'Wild Duck Cluster',
		type: 'cluster-open',
		raHours: 18.8517,
		decDeg: -6.27,
		mag: 5.8,
		sizeArcmin: 14,
		note: 'One of the richest open clusters in the sky — a flying-wedge shape in Scutum.',
		wikiTitle: 'Wild Duck Cluster'
	},
	{
		id: 'm20',
		catalog: 'M20',
		name: 'Trifid Nebula',
		type: 'nebula',
		raHours: 18.0397,
		decDeg: -23.03,
		mag: 6.3,
		sizeArcmin: 28,
		note: 'Famous three-lobed emission nebula in Sagittarius, just north of M8.',
		wikiTitle: 'Trifid Nebula'
	},
	{
		id: 'm16',
		catalog: 'M16',
		name: 'Eagle Nebula',
		type: 'nebula',
		raHours: 18.3133,
		decDeg: -13.7867,
		mag: 6.0,
		sizeArcmin: 35,
		note: "Home of Hubble's Pillars of Creation; visible in binoculars as a hazy patch.",
		wikiTitle: 'Eagle Nebula'
	},
	{
		id: 'helix',
		catalog: 'NGC 7293',
		name: 'Helix Nebula',
		type: 'nebula',
		raHours: 22.4939,
		decDeg: -20.8372,
		mag: 7.6,
		sizeArcmin: 25,
		note: 'The "Eye of God" — closest planetary nebula to Earth, in Aquarius.',
		wikiTitle: 'Helix Nebula'
	}
];

export const DEEP_SKY_BY_ID: Record<string, DeepSkyObject> = Object.fromEntries(
	DEEP_SKY.map((o) => [o.id, o])
);
