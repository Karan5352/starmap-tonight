/**
 * A curated catalogue of bright stars, hand-trimmed from the Yale Bright Star
 * Catalogue (BSC5) and cross-checked against Stellarium for J2000 positions.
 *
 * Why hand-curated and not the full HYG database: a star chart of "everything
 * brighter than mag 6" looks impressive once and noisy forever. ~80 named
 * stars covering the recognizable constellations renders quickly, stays legible,
 * and lets us label most of what we draw. If you want more depth, add stars
 * here — the schema is intentionally minimal.
 *
 * Coordinates: J2000, RA in decimal hours, Dec in decimal degrees.
 * Magnitudes: apparent visual (Vmag).
 * Color: rough Harvard spectral class letter — used for tinting in the chart.
 */

export type SpectralClass = 'O' | 'B' | 'A' | 'F' | 'G' | 'K' | 'M';

export interface Star {
	id: string;
	name?: string;
	bayer?: string;
	constellation: string;
	raHours: number;
	decDeg: number;
	mag: number;
	spectral: SpectralClass;
	/**
	 * Override for the Wikipedia title; if absent the page's `name` is used.
	 * Set this when the article isn't at the proper-name slug — e.g. Alpha
	 * Centauri is at "Alpha_Centauri", not "Rigil_Kentaurus".
	 */
	wikiTitle?: string;
}

/** Build a Wikipedia URL for a star, or null if we have no good target. */
export function starWikipediaUrl(star: Star): string | null {
	const title = star.wikiTitle ?? star.name;
	if (!title) return null;
	return `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/\s+/g, '_'))}`;
}

export const BRIGHT_STARS: Star[] = [
	// Polaris first — the only star anyone navigates by.
	{ id: 'polaris', name: 'Polaris', bayer: 'α UMi', constellation: 'UMi', raHours: 2.5303, decDeg: 89.2641, mag: 1.98, spectral: 'F' },

	// Ursa Major — the Big Dipper / Plough.
	{ id: 'dubhe', name: 'Dubhe', bayer: 'α UMa', constellation: 'UMa', raHours: 11.0621, decDeg: 61.7510, mag: 1.79, spectral: 'K' },
	{ id: 'merak', name: 'Merak', bayer: 'β UMa', constellation: 'UMa', raHours: 11.0307, decDeg: 56.3824, mag: 2.37, spectral: 'A' },
	{ id: 'phecda', name: 'Phecda', bayer: 'γ UMa', constellation: 'UMa', raHours: 11.8972, decDeg: 53.6948, mag: 2.44, spectral: 'A' },
	{ id: 'megrez', name: 'Megrez', bayer: 'δ UMa', constellation: 'UMa', raHours: 12.2571, decDeg: 57.0326, mag: 3.32, spectral: 'A' },
	{ id: 'alioth', name: 'Alioth', bayer: 'ε UMa', constellation: 'UMa', raHours: 12.9004, decDeg: 55.9598, mag: 1.77, spectral: 'A' },
	{ id: 'mizar', name: 'Mizar', bayer: 'ζ UMa', constellation: 'UMa', raHours: 13.3987, decDeg: 54.9254, mag: 2.27, spectral: 'A' },
	{ id: 'alkaid', name: 'Alkaid', bayer: 'η UMa', constellation: 'UMa', raHours: 13.7923, decDeg: 49.3133, mag: 1.86, spectral: 'B' },

	// Cassiopeia — the great W.
	{ id: 'caph', name: 'Caph', bayer: 'β Cas', constellation: 'Cas', raHours: 0.1530, decDeg: 59.1498, mag: 2.27, spectral: 'F' },
	{ id: 'schedar', name: 'Schedar', bayer: 'α Cas', constellation: 'Cas', raHours: 0.6751, decDeg: 56.5374, mag: 2.24, spectral: 'K' },
	{ id: 'gamma-cas', name: 'Navi', bayer: 'γ Cas', constellation: 'Cas', raHours: 0.9451, decDeg: 60.7167, mag: 2.47, spectral: 'B', wikiTitle: 'Gamma Cassiopeiae' },
	{ id: 'ruchbah', name: 'Ruchbah', bayer: 'δ Cas', constellation: 'Cas', raHours: 1.4304, decDeg: 60.2353, mag: 2.66, spectral: 'A' },
	{ id: 'segin', name: 'Segin', bayer: 'ε Cas', constellation: 'Cas', raHours: 1.9067, decDeg: 63.6701, mag: 3.35, spectral: 'B' },

	// Orion — the most universally recognizable constellation.
	{ id: 'betelgeuse', name: 'Betelgeuse', bayer: 'α Ori', constellation: 'Ori', raHours: 5.9195, decDeg: 7.4071, mag: 0.45, spectral: 'M' },
	{ id: 'rigel', name: 'Rigel', bayer: 'β Ori', constellation: 'Ori', raHours: 5.2423, decDeg: -8.2017, mag: 0.13, spectral: 'B' },
	{ id: 'bellatrix', name: 'Bellatrix', bayer: 'γ Ori', constellation: 'Ori', raHours: 5.4188, decDeg: 6.3497, mag: 1.64, spectral: 'B' },
	{ id: 'mintaka', name: 'Mintaka', bayer: 'δ Ori', constellation: 'Ori', raHours: 5.5334, decDeg: -0.2991, mag: 2.25, spectral: 'O' },
	{ id: 'alnilam', name: 'Alnilam', bayer: 'ε Ori', constellation: 'Ori', raHours: 5.6036, decDeg: -1.2019, mag: 1.69, spectral: 'B' },
	{ id: 'alnitak', name: 'Alnitak', bayer: 'ζ Ori', constellation: 'Ori', raHours: 5.6793, decDeg: -1.9426, mag: 1.74, spectral: 'O' },
	{ id: 'saiph', name: 'Saiph', bayer: 'κ Ori', constellation: 'Ori', raHours: 5.7959, decDeg: -9.6696, mag: 2.07, spectral: 'B' },
	{ id: 'meissa', name: 'Meissa', bayer: 'λ Ori', constellation: 'Ori', raHours: 5.5856, decDeg: 9.9342, mag: 3.39, spectral: 'O' },

	// Canis Major + Canis Minor — Sirius is the brightest night-sky star.
	{ id: 'sirius', name: 'Sirius', bayer: 'α CMa', constellation: 'CMa', raHours: 6.7525, decDeg: -16.7161, mag: -1.46, spectral: 'A' },
	{ id: 'mirzam', name: 'Mirzam', bayer: 'β CMa', constellation: 'CMa', raHours: 6.3783, decDeg: -17.9559, mag: 1.98, spectral: 'B' },
	{ id: 'adhara', name: 'Adhara', bayer: 'ε CMa', constellation: 'CMa', raHours: 6.9770, decDeg: -28.9721, mag: 1.50, spectral: 'B' },
	{ id: 'wezen', name: 'Wezen', bayer: 'δ CMa', constellation: 'CMa', raHours: 7.1396, decDeg: -26.3933, mag: 1.83, spectral: 'F' },
	{ id: 'procyon', name: 'Procyon', bayer: 'α CMi', constellation: 'CMi', raHours: 7.6550, decDeg: 5.2250, mag: 0.34, spectral: 'F' },

	// Taurus.
	{ id: 'aldebaran', name: 'Aldebaran', bayer: 'α Tau', constellation: 'Tau', raHours: 4.5987, decDeg: 16.5093, mag: 0.87, spectral: 'K' },
	{ id: 'alnath', name: 'Elnath', bayer: 'β Tau', constellation: 'Tau', raHours: 5.4382, decDeg: 28.6075, mag: 1.65, spectral: 'B' },

	// Gemini.
	{ id: 'castor', name: 'Castor', bayer: 'α Gem', constellation: 'Gem', raHours: 7.5766, decDeg: 31.8883, mag: 1.58, spectral: 'A' },
	{ id: 'pollux', name: 'Pollux', bayer: 'β Gem', constellation: 'Gem', raHours: 7.7553, decDeg: 28.0262, mag: 1.14, spectral: 'K' },
	{ id: 'alhena', name: 'Alhena', bayer: 'γ Gem', constellation: 'Gem', raHours: 6.6285, decDeg: 16.3993, mag: 1.93, spectral: 'A' },

	// Auriga.
	{ id: 'capella', name: 'Capella', bayer: 'α Aur', constellation: 'Aur', raHours: 5.2782, decDeg: 45.9981, mag: 0.08, spectral: 'G' },
	{ id: 'menkalinan', name: 'Menkalinan', bayer: 'β Aur', constellation: 'Aur', raHours: 5.9921, decDeg: 44.9474, mag: 1.90, spectral: 'A' },

	// Summer Triangle: Lyra (Vega), Cygnus (Deneb), Aquila (Altair).
	{ id: 'vega', name: 'Vega', bayer: 'α Lyr', constellation: 'Lyr', raHours: 18.6157, decDeg: 38.7837, mag: 0.03, spectral: 'A' },
	{ id: 'deneb', name: 'Deneb', bayer: 'α Cyg', constellation: 'Cyg', raHours: 20.6905, decDeg: 45.2803, mag: 1.25, spectral: 'A' },
	{ id: 'sadr', name: 'Sadr', bayer: 'γ Cyg', constellation: 'Cyg', raHours: 20.3705, decDeg: 40.2566, mag: 2.23, spectral: 'F' },
	{ id: 'albireo', name: 'Albireo', bayer: 'β Cyg', constellation: 'Cyg', raHours: 19.5121, decDeg: 27.9597, mag: 3.05, spectral: 'K' },
	{ id: 'gienah-cyg', name: 'Gienah', bayer: 'ε Cyg', constellation: 'Cyg', raHours: 20.7702, decDeg: 33.9703, mag: 2.48, spectral: 'K' },
	{ id: 'delta-cyg', bayer: 'δ Cyg', constellation: 'Cyg', raHours: 19.7496, decDeg: 45.1308, mag: 2.87, spectral: 'B' },
	{ id: 'altair', name: 'Altair', bayer: 'α Aql', constellation: 'Aql', raHours: 19.8463, decDeg: 8.8683, mag: 0.77, spectral: 'A' },
	{ id: 'tarazed', name: 'Tarazed', bayer: 'γ Aql', constellation: 'Aql', raHours: 19.7710, decDeg: 10.6133, mag: 2.72, spectral: 'K' },

	// Boötes / Corona Borealis.
	{ id: 'arcturus', name: 'Arcturus', bayer: 'α Boo', constellation: 'Boo', raHours: 14.2611, decDeg: 19.1825, mag: -0.05, spectral: 'K' },
	{ id: 'alphecca', name: 'Alphecca', bayer: 'α CrB', constellation: 'CrB', raHours: 15.5781, decDeg: 26.7148, mag: 2.22, spectral: 'A' },

	// Leo.
	{ id: 'regulus', name: 'Regulus', bayer: 'α Leo', constellation: 'Leo', raHours: 10.1395, decDeg: 11.9672, mag: 1.36, spectral: 'B' },
	{ id: 'algieba', name: 'Algieba', bayer: 'γ Leo', constellation: 'Leo', raHours: 10.3329, decDeg: 19.8415, mag: 2.61, spectral: 'K' },
	{ id: 'zosma', name: 'Zosma', bayer: 'δ Leo', constellation: 'Leo', raHours: 11.2351, decDeg: 20.5237, mag: 2.56, spectral: 'A' },
	{ id: 'denebola', name: 'Denebola', bayer: 'β Leo', constellation: 'Leo', raHours: 11.8177, decDeg: 14.5720, mag: 2.14, spectral: 'A' },

	// Virgo.
	{ id: 'spica', name: 'Spica', bayer: 'α Vir', constellation: 'Vir', raHours: 13.4199, decDeg: -11.1614, mag: 1.04, spectral: 'B' },

	// Scorpius + Sagittarius.
	{ id: 'antares', name: 'Antares', bayer: 'α Sco', constellation: 'Sco', raHours: 16.4901, decDeg: -26.4320, mag: 1.06, spectral: 'M' },
	{ id: 'shaula', name: 'Shaula', bayer: 'λ Sco', constellation: 'Sco', raHours: 17.5601, decDeg: -37.1038, mag: 1.62, spectral: 'B' },
	{ id: 'sargas', name: 'Sargas', bayer: 'θ Sco', constellation: 'Sco', raHours: 17.6217, decDeg: -42.9978, mag: 1.86, spectral: 'F' },
	{ id: 'kaus-australis', name: 'Kaus Australis', bayer: 'ε Sgr', constellation: 'Sgr', raHours: 18.4029, decDeg: -34.3847, mag: 1.85, spectral: 'B' },
	{ id: 'nunki', name: 'Nunki', bayer: 'σ Sgr', constellation: 'Sgr', raHours: 18.9211, decDeg: -26.2967, mag: 2.05, spectral: 'B' },

	// Andromeda + Pegasus — the great square.
	{ id: 'alpheratz', name: 'Alpheratz', bayer: 'α And', constellation: 'And', raHours: 0.1398, decDeg: 29.0905, mag: 2.06, spectral: 'B' },
	{ id: 'mirach', name: 'Mirach', bayer: 'β And', constellation: 'And', raHours: 1.1622, decDeg: 35.6206, mag: 2.05, spectral: 'M' },
	{ id: 'almach', name: 'Almach', bayer: 'γ And', constellation: 'And', raHours: 2.0649, decDeg: 42.3297, mag: 2.10, spectral: 'K' },
	{ id: 'markab', name: 'Markab', bayer: 'α Peg', constellation: 'Peg', raHours: 23.0793, decDeg: 15.2052, mag: 2.49, spectral: 'B' },
	{ id: 'scheat', name: 'Scheat', bayer: 'β Peg', constellation: 'Peg', raHours: 23.0629, decDeg: 28.0828, mag: 2.42, spectral: 'M' },
	{ id: 'algenib', name: 'Algenib', bayer: 'γ Peg', constellation: 'Peg', raHours: 0.2206, decDeg: 15.1836, mag: 2.83, spectral: 'B' },
	{ id: 'enif', name: 'Enif', bayer: 'ε Peg', constellation: 'Peg', raHours: 21.7364, decDeg: 9.8750, mag: 2.40, spectral: 'K' },

	// Perseus.
	{ id: 'mirfak', name: 'Mirfak', bayer: 'α Per', constellation: 'Per', raHours: 3.4054, decDeg: 49.8612, mag: 1.79, spectral: 'F' },
	{ id: 'algol', name: 'Algol', bayer: 'β Per', constellation: 'Per', raHours: 3.1361, decDeg: 40.9557, mag: 2.12, spectral: 'B' },

	// Southern Cross + Centaurus + Carina.
	{ id: 'acrux', name: 'Acrux', bayer: 'α Cru', constellation: 'Cru', raHours: 12.4433, decDeg: -63.0991, mag: 0.77, spectral: 'B' },
	{ id: 'mimosa', name: 'Mimosa', bayer: 'β Cru', constellation: 'Cru', raHours: 12.7953, decDeg: -59.6887, mag: 1.25, spectral: 'B' },
	{ id: 'gacrux', name: 'Gacrux', bayer: 'γ Cru', constellation: 'Cru', raHours: 12.5194, decDeg: -57.1133, mag: 1.59, spectral: 'M' },
	{ id: 'delta-cru', bayer: 'δ Cru', constellation: 'Cru', raHours: 12.2522, decDeg: -58.7488, mag: 2.79, spectral: 'B' },
	{ id: 'alpha-cen', name: 'Rigil Kentaurus', bayer: 'α Cen', constellation: 'Cen', raHours: 14.6603, decDeg: -60.8354, mag: -0.01, spectral: 'G', wikiTitle: 'Alpha Centauri' },
	{ id: 'hadar', name: 'Hadar', bayer: 'β Cen', constellation: 'Cen', raHours: 14.0637, decDeg: -60.3729, mag: 0.61, spectral: 'B' },
	{ id: 'canopus', name: 'Canopus', bayer: 'α Car', constellation: 'Car', raHours: 6.3992, decDeg: -52.6957, mag: -0.74, spectral: 'F' },
	{ id: 'miaplacidus', name: 'Miaplacidus', bayer: 'β Car', constellation: 'Car', raHours: 9.2200, decDeg: -69.7172, mag: 1.69, spectral: 'A' },
	{ id: 'avior', name: 'Avior', bayer: 'ε Car', constellation: 'Car', raHours: 8.3753, decDeg: -59.5097, mag: 1.86, spectral: 'K' },

	// Other naked-eye notables.
	{ id: 'achernar', name: 'Achernar', bayer: 'α Eri', constellation: 'Eri', raHours: 1.6286, decDeg: -57.2367, mag: 0.46, spectral: 'B' },
	{ id: 'fomalhaut', name: 'Fomalhaut', bayer: 'α PsA', constellation: 'PsA', raHours: 22.9608, decDeg: -29.6222, mag: 1.16, spectral: 'A' },
	{ id: 'alnair', name: 'Alnair', bayer: 'α Gru', constellation: 'Gru', raHours: 22.1372, decDeg: -46.9609, mag: 1.74, spectral: 'B' },
	{ id: 'hamal', name: 'Hamal', bayer: 'α Ari', constellation: 'Ari', raHours: 2.1196, decDeg: 23.4624, mag: 2.00, spectral: 'K' },
	{ id: 'diphda', name: 'Diphda', bayer: 'β Cet', constellation: 'Cet', raHours: 0.7265, decDeg: -17.9866, mag: 2.04, spectral: 'K' },
	{ id: 'alphard', name: 'Alphard', bayer: 'α Hya', constellation: 'Hya', raHours: 9.4595, decDeg: -8.6586, mag: 1.99, spectral: 'K' },
	{ id: 'atria', name: 'Atria', bayer: 'α TrA', constellation: 'TrA', raHours: 16.8112, decDeg: -69.0277, mag: 1.91, spectral: 'K' },

	// Ursa Minor — the Little Dipper. Polaris is already above.
	{ id: 'kochab', name: 'Kochab', bayer: 'β UMi', constellation: 'UMi', raHours: 14.8451, decDeg: 74.1555, mag: 2.07, spectral: 'K' },
	{ id: 'pherkad', name: 'Pherkad', bayer: 'γ UMi', constellation: 'UMi', raHours: 15.3454, decDeg: 71.8340, mag: 3.05, spectral: 'A' },
	{ id: 'yildun', name: 'Yildun', bayer: 'δ UMi', constellation: 'UMi', raHours: 17.5369, decDeg: 86.5864, mag: 4.36, spectral: 'A' },
	{ id: 'eps-umi', bayer: 'ε UMi', constellation: 'UMi', raHours: 16.7660, decDeg: 82.0372, mag: 4.21, spectral: 'G' },
	{ id: 'zeta-umi', bayer: 'ζ UMi', constellation: 'UMi', raHours: 15.7344, decDeg: 77.7945, mag: 4.32, spectral: 'A' },

	// Draco — the dragon, winding between the dippers.
	{ id: 'eltanin', name: 'Eltanin', bayer: 'γ Dra', constellation: 'Dra', raHours: 17.9434, decDeg: 51.4889, mag: 2.24, spectral: 'K' },
	{ id: 'rastaban', name: 'Rastaban', bayer: 'β Dra', constellation: 'Dra', raHours: 17.5074, decDeg: 52.3014, mag: 2.79, spectral: 'G' },
	{ id: 'thuban', name: 'Thuban', bayer: 'α Dra', constellation: 'Dra', raHours: 14.0732, decDeg: 64.3758, mag: 3.65, spectral: 'A' },
	{ id: 'altais', name: 'Altais', bayer: 'δ Dra', constellation: 'Dra', raHours: 19.2095, decDeg: 67.6614, mag: 3.07, spectral: 'G' },
	{ id: 'edasich', name: 'Edasich', bayer: 'ι Dra', constellation: 'Dra', raHours: 15.4156, decDeg: 58.9663, mag: 3.29, spectral: 'K' },

	// Cepheus — the squat house.
	{ id: 'alderamin', name: 'Alderamin', bayer: 'α Cep', constellation: 'Cep', raHours: 21.3097, decDeg: 62.5856, mag: 2.46, spectral: 'A' },
	{ id: 'alfirk', name: 'Alfirk', bayer: 'β Cep', constellation: 'Cep', raHours: 21.4774, decDeg: 70.5607, mag: 3.23, spectral: 'B' },
	{ id: 'errai', name: 'Errai', bayer: 'γ Cep', constellation: 'Cep', raHours: 23.6557, decDeg: 77.6322, mag: 3.21, spectral: 'K' },

	// Boötes — the kite. Arcturus is already above.
	{ id: 'izar', name: 'Izar', bayer: 'ε Boo', constellation: 'Boo', raHours: 14.7497, decDeg: 27.0742, mag: 2.37, spectral: 'K' },
	{ id: 'seginus', name: 'Seginus', bayer: 'γ Boo', constellation: 'Boo', raHours: 14.5343, decDeg: 38.3082, mag: 3.03, spectral: 'A' },
	{ id: 'nekkar', name: 'Nekkar', bayer: 'β Boo', constellation: 'Boo', raHours: 15.0322, decDeg: 40.3905, mag: 3.49, spectral: 'G' },
	{ id: 'muphrid', name: 'Muphrid', bayer: 'η Boo', constellation: 'Boo', raHours: 13.9114, decDeg: 18.3977, mag: 2.68, spectral: 'G' },

	// Hercules — keystone-ish quadrilateral plus the head.
	{ id: 'kornephoros', name: 'Kornephoros', bayer: 'β Her', constellation: 'Her', raHours: 16.5036, decDeg: 21.4896, mag: 2.78, spectral: 'G' },
	{ id: 'rasalgethi', name: 'Rasalgethi', bayer: 'α Her', constellation: 'Her', raHours: 17.2444, decDeg: 14.3903, mag: 3.50, spectral: 'M' },
	{ id: 'zeta-her', bayer: 'ζ Her', constellation: 'Her', raHours: 16.6881, decDeg: 31.6027, mag: 2.81, spectral: 'G' },
	{ id: 'eta-her', bayer: 'η Her', constellation: 'Her', raHours: 16.7150, decDeg: 38.9223, mag: 3.48, spectral: 'G' },
	{ id: 'pi-her', bayer: 'π Her', constellation: 'Her', raHours: 17.2503, decDeg: 36.8092, mag: 3.16, spectral: 'K' },

	// Lyra — the small parallelogram trailing Vega.
	{ id: 'sheliak', name: 'Sheliak', bayer: 'β Lyr', constellation: 'Lyr', raHours: 18.8345, decDeg: 33.3625, mag: 3.45, spectral: 'B' },
	{ id: 'sulafat', name: 'Sulafat', bayer: 'γ Lyr', constellation: 'Lyr', raHours: 18.9849, decDeg: 32.6896, mag: 3.24, spectral: 'B' },

	// Delphinus — Job's Coffin.
	{ id: 'sualocin', name: 'Sualocin', bayer: 'α Del', constellation: 'Del', raHours: 20.6605, decDeg: 15.9120, mag: 3.77, spectral: 'B' },
	{ id: 'rotanev', name: 'Rotanev', bayer: 'β Del', constellation: 'Del', raHours: 20.6256, decDeg: 14.5953, mag: 3.63, spectral: 'F' },

	// Triangulum.
	{ id: 'mothallah', name: 'Mothallah', bayer: 'α Tri', constellation: 'Tri', raHours: 1.8847, decDeg: 29.5790, mag: 3.41, spectral: 'F' },
	{ id: 'beta-tri', bayer: 'β Tri', constellation: 'Tri', raHours: 2.1539, decDeg: 34.9874, mag: 3.00, spectral: 'A' },

	// Ophiuchus.
	{ id: 'rasalhague', name: 'Rasalhague', bayer: 'α Oph', constellation: 'Oph', raHours: 17.5822, decDeg: 12.5602, mag: 2.08, spectral: 'A' },
	{ id: 'sabik', name: 'Sabik', bayer: 'η Oph', constellation: 'Oph', raHours: 17.1730, decDeg: -15.7250, mag: 2.43, spectral: 'A' },

	// Aries — pair with Hamal already above.
	{ id: 'sheratan', name: 'Sheratan', bayer: 'β Ari', constellation: 'Ari', raHours: 1.9106, decDeg: 20.8081, mag: 2.64, spectral: 'A' },

	// Sagittarius — the teapot base. Kaus Australis + Nunki already above.
	{ id: 'ascella', name: 'Ascella', bayer: 'ζ Sgr', constellation: 'Sgr', raHours: 19.0436, decDeg: -29.8801, mag: 2.59, spectral: 'A' },

	// Tier-1 completions — extra stars that close geometric gaps in the
	// constellation stick figures above. Without these, several drawn
	// patterns are missing a bowl corner, a keystone side, or a fourth
	// kite point.

	// UMi bowl — η UMi is the fourth corner of the Little Dipper's bowl.
	{ id: 'eta-umi', bayer: 'η UMi', constellation: 'UMi', raHours: 16.2920, decDeg: 75.7553, mag: 4.95, spectral: 'A' },

	// Lyra parallelogram — δ and ζ Lyr fill out the four-corner shape.
	{ id: 'delta-lyr', bayer: 'δ Lyr', constellation: 'Lyr', raHours: 18.9181, decDeg: 36.8987, mag: 4.30, spectral: 'M' },
	{ id: 'zeta-lyr', bayer: 'ζ Lyr', constellation: 'Lyr', raHours: 18.7468, decDeg: 37.6051, mag: 4.36, spectral: 'A' },

	// Cepheus pentagon — IAU stick figure uses α-β-γ-ι-ζ (a 5-sided "house").
	{ id: 'iota-cep', bayer: 'ι Cep', constellation: 'Cep', raHours: 22.8281, decDeg: 66.2003, mag: 3.52, spectral: 'K' },
	{ id: 'zeta-cep', bayer: 'ζ Cep', constellation: 'Cep', raHours: 22.1809, decDeg: 58.2014, mag: 3.39, spectral: 'K' },

	// Delphinus rhombus — γ and δ Del complete Job's Coffin.
	{ id: 'gamma-del', bayer: 'γ Del', constellation: 'Del', raHours: 20.7780, decDeg: 16.1245, mag: 4.27, spectral: 'K' },
	{ id: 'delta-del', bayer: 'δ Del', constellation: 'Del', raHours: 20.7411, decDeg: 15.0747, mag: 4.43, spectral: 'A' },

	// Auriga pentagon — θ and ι Aur close the figure with Capella, Menkalinan
	// and Elnath (shared with Taurus).
	{ id: 'theta-aur', bayer: 'θ Aur', constellation: 'Aur', raHours: 5.9971, decDeg: 37.2127, mag: 2.62, spectral: 'A' },
	{ id: 'iota-aur', name: 'Hassaleh', bayer: 'ι Aur', constellation: 'Aur', raHours: 4.9504, decDeg: 33.166, mag: 2.69, spectral: 'K' },

	// Hercules keystone — ε Her is the fourth corner of the body quadrilateral.
	{ id: 'epsilon-her', bayer: 'ε Her', constellation: 'Her', raHours: 17.0036, decDeg: 30.9264, mag: 3.92, spectral: 'A' },

	// Aquila — Alshain completes the three-in-a-row across the eagle's body.
	{ id: 'alshain', name: 'Alshain', bayer: 'β Aql', constellation: 'Aql', raHours: 19.9216, decDeg: 6.4068, mag: 3.71, spectral: 'G' },

	// Canis Major — Aludra is the tip of the dog's tail.
	{ id: 'aludra', name: 'Aludra', bayer: 'η CMa', constellation: 'CMa', raHours: 7.4017, decDeg: -29.3034, mag: 2.45, spectral: 'B' },

	// Canis Minor — Gomeisa makes the line connecting Procyon to its partner.
	{ id: 'gomeisa', name: 'Gomeisa', bayer: 'β CMi', constellation: 'CMi', raHours: 7.4527, decDeg: 8.2893, mag: 2.89, spectral: 'B' },

	// Triangulum — γ Tri is the third corner.
	{ id: 'gamma-tri', bayer: 'γ Tri', constellation: 'Tri', raHours: 2.2842, decDeg: 33.8472, mag: 4.01, spectral: 'A' },

	// Aries — Mesarthim, the third of the curved horn.
	{ id: 'mesarthim', name: 'Mesarthim', bayer: 'γ Ari', constellation: 'Ari', raHours: 1.8866, decDeg: 19.2944, mag: 3.86, spectral: 'A' }
];

/**
 * Constellation stick figures — pairs of star IDs that should be connected.
 * Drawn faint behind the stars; the goal is recognition, not completeness.
 */
export interface ConstellationLine {
	constellation: string;
	name: string;
	segments: Array<[string, string]>;
}

export const CONSTELLATIONS: ConstellationLine[] = [
	{
		constellation: 'UMa',
		name: 'Ursa Major',
		segments: [
			['dubhe', 'merak'],
			['merak', 'phecda'],
			['phecda', 'megrez'],
			['megrez', 'dubhe'],
			['megrez', 'alioth'],
			['alioth', 'mizar'],
			['mizar', 'alkaid']
		]
	},
	{
		constellation: 'Cas',
		name: 'Cassiopeia',
		segments: [
			['caph', 'schedar'],
			['schedar', 'gamma-cas'],
			['gamma-cas', 'ruchbah'],
			['ruchbah', 'segin']
		]
	},
	{
		constellation: 'Ori',
		name: 'Orion',
		segments: [
			['betelgeuse', 'bellatrix'],
			['betelgeuse', 'alnitak'],
			['bellatrix', 'mintaka'],
			['mintaka', 'alnilam'],
			['alnilam', 'alnitak'],
			['rigel', 'mintaka'],
			['saiph', 'alnitak'],
			['rigel', 'saiph'],
			['bellatrix', 'meissa'],
			['betelgeuse', 'meissa']
		]
	},
	{
		constellation: 'CMa',
		name: 'Canis Major',
		segments: [
			['mirzam', 'sirius'],
			['sirius', 'adhara'],
			['adhara', 'wezen'],
			['wezen', 'sirius'],
			['wezen', 'aludra']
		]
	},
	{
		constellation: 'CMi',
		name: 'Canis Minor',
		segments: [['procyon', 'gomeisa']]
	},
	{
		constellation: 'Tau',
		name: 'Taurus',
		segments: [['aldebaran', 'alnath']]
	},
	{
		constellation: 'Gem',
		name: 'Gemini',
		segments: [
			['castor', 'pollux'],
			['pollux', 'alhena']
		]
	},
	{
		constellation: 'Aur',
		name: 'Auriga',
		segments: [
			['capella', 'menkalinan'],
			['menkalinan', 'theta-aur'],
			['theta-aur', 'alnath'],
			['alnath', 'iota-aur'],
			['iota-aur', 'capella']
		]
	},
	{
		constellation: 'Cyg',
		name: 'Cygnus',
		segments: [
			['deneb', 'sadr'],
			['sadr', 'albireo'],
			['sadr', 'gienah-cyg'],
			['sadr', 'delta-cyg']
		]
	},
	{
		constellation: 'Aql',
		name: 'Aquila',
		segments: [
			['tarazed', 'altair'],
			['altair', 'alshain']
		]
	},
	{
		constellation: 'Lyr',
		name: 'Lyra',
		segments: []
	},
	{
		constellation: 'Leo',
		name: 'Leo',
		segments: [
			['regulus', 'algieba'],
			['algieba', 'zosma'],
			['zosma', 'denebola'],
			['denebola', 'regulus']
		]
	},
	{
		constellation: 'Sco',
		name: 'Scorpius',
		segments: [
			['antares', 'shaula'],
			['shaula', 'sargas']
		]
	},
	// Sagittarius — the teapot base segments live in the bigger entry below.
	{
		constellation: 'Peg',
		name: 'Pegasus',
		segments: [
			['markab', 'scheat'],
			['scheat', 'alpheratz'],
			['alpheratz', 'algenib'],
			['algenib', 'markab'],
			['markab', 'enif']
		]
	},
	{
		constellation: 'And',
		name: 'Andromeda',
		segments: [
			['alpheratz', 'mirach'],
			['mirach', 'almach']
		]
	},
	{
		constellation: 'Per',
		name: 'Perseus',
		segments: [
			['mirfak', 'algol'],
			['mirfak', 'almach']
		]
	},
	{
		constellation: 'Cru',
		name: 'Crux',
		segments: [
			['acrux', 'gacrux'],
			['mimosa', 'delta-cru']
		]
	},
	{
		constellation: 'Cen',
		name: 'Centaurus',
		segments: [['alpha-cen', 'hadar']]
	},
	{
		constellation: 'Car',
		name: 'Carina',
		segments: [
			['canopus', 'avior'],
			['avior', 'miaplacidus']
		]
	},
	{
		constellation: 'UMi',
		name: 'Ursa Minor',
		segments: [
			// Handle: Polaris → δ → ε → ζ (then attaches to the bowl).
			['polaris', 'yildun'],
			['yildun', 'eps-umi'],
			['eps-umi', 'zeta-umi'],
			// Bowl quadrilateral: ζ → β → γ → η → ζ.
			['zeta-umi', 'kochab'],
			['kochab', 'pherkad'],
			['pherkad', 'eta-umi'],
			['eta-umi', 'zeta-umi']
		]
	},
	{
		constellation: 'Dra',
		name: 'Draco',
		segments: [
			['thuban', 'edasich'],
			['edasich', 'altais'],
			['altais', 'rastaban'],
			['rastaban', 'eltanin']
		]
	},
	{
		constellation: 'Cep',
		name: 'Cepheus',
		// House pentagon: α (base-right) → β → γ (roof peak) → ι → ζ → α.
		segments: [
			['alderamin', 'alfirk'],
			['alfirk', 'errai'],
			['errai', 'iota-cep'],
			['iota-cep', 'zeta-cep'],
			['zeta-cep', 'alderamin']
		]
	},
	{
		constellation: 'Boo',
		name: 'Boötes',
		segments: [
			['arcturus', 'izar'],
			['izar', 'seginus'],
			['seginus', 'nekkar'],
			['nekkar', 'arcturus'],
			['arcturus', 'muphrid']
		]
	},
	{
		constellation: 'Her',
		name: 'Hercules',
		// Body keystone ζ → ε → π → η → ζ (proper quadrilateral) plus head
		// (Rasalgethi) and southern arm (Kornephoros).
		segments: [
			['kornephoros', 'rasalgethi'],
			['kornephoros', 'zeta-her'],
			['zeta-her', 'epsilon-her'],
			['epsilon-her', 'pi-her'],
			['pi-her', 'eta-her'],
			['eta-her', 'zeta-her']
		]
	},
	{
		constellation: 'Lyr',
		name: 'Lyra',
		// Vega sits at the top; the parallelogram (ζ - β - γ - δ) hangs
		// below it. Connect Vega to ζ and δ to anchor the figure.
		segments: [
			['vega', 'zeta-lyr'],
			['vega', 'delta-lyr'],
			['zeta-lyr', 'sheliak'],
			['sheliak', 'sulafat'],
			['sulafat', 'delta-lyr'],
			['delta-lyr', 'zeta-lyr']
		]
	},
	{
		constellation: 'Del',
		name: 'Delphinus',
		// Job's Coffin: a rhombus of α-γ-δ-β.
		segments: [
			['sualocin', 'gamma-del'],
			['gamma-del', 'delta-del'],
			['delta-del', 'rotanev'],
			['rotanev', 'sualocin']
		]
	},
	{
		constellation: 'Tri',
		name: 'Triangulum',
		segments: [
			['mothallah', 'beta-tri'],
			['beta-tri', 'gamma-tri'],
			['gamma-tri', 'mothallah']
		]
	},
	{
		constellation: 'Oph',
		name: 'Ophiuchus',
		segments: [['rasalhague', 'sabik']]
	},
	{
		constellation: 'Ari',
		name: 'Aries',
		segments: [
			['hamal', 'sheratan'],
			['sheratan', 'mesarthim']
		]
	},
	{
		constellation: 'Sgr',
		name: 'Sagittarius',
		segments: [
			['kaus-australis', 'nunki'],
			['nunki', 'ascella'],
			['ascella', 'kaus-australis']
		]
	}
];

/** Quick lookup by id. */
export const STAR_BY_ID: Record<string, Star> = Object.fromEntries(BRIGHT_STARS.map((s) => [s.id, s]));
