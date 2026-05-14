# StarMap Tonight

![Screenshot](static/screenshot.png)

A single-page almanac for tonight's sky. It answers one question — *is it
worth going out tonight?* — by combining real ephemeris math with weather
data and a transparent scoring rule, then drawing the result as a chart you
can read at a glance.

There are plenty of "stargazing apps" that show you four widgets and leave
you to do the cross-referencing in your head. This one commits to a number.

## What it does

- **Tonight Score (0–100).** Combines the dark-window length, the average
  cloud cover during that window, the moon's brightness and how much of the
  dark window it's up, and the atmospheric humidity (which limits sky
  transparency even when there are no clouds). Every deduction is named and
  the one-sentence verdict cites the top two factors actually moving the
  score, not a generic blurb.
- **All-sky chart.** A stereographic-from-zenith projection of ~75 hand-curated
  bright stars with 20 constellation stick figures, plus the moon and the
  naked-eye planets at the right alt/az for your latitude and the chosen
  moment.
- **Twilight readout.** Sunset, the start of true astronomical dark (sun at
  –18°), the morning end of dark, sunrise, and the duration. Honest about
  polar latitudes where the sky never reaches astronomical dark.
- **Seven-night forecast.** Each upcoming night gets its own score with a
  cloud-cover sparkline so you can see *when* in the dark window it's cloudy,
  not only the average.
## Why these choices

A few notes about decisions that aren't obvious from the code:

**Astronomy library.** `astronomy-engine` (Don Cross) is the same library
that backs several serious amateur tools. It uses VSOP87 / NOVAS-style
algorithms with arcsecond accuracy, not the textbook sin/cos approximations.
The sky chart's planet positions are within a few arcseconds of JPL Horizons.

**Hand-curated star catalogue.** The full Yale Bright Star Catalogue is
~9 000 stars; HYG goes much further. Drawing all of them looks impressive
for a screenshot and noisy for actual use. The ~75 brightest, with their
Bayer designations and rough spectral classes, render in under a millisecond
and stay legible — and the curation is what makes constellations recognisable
without the IAU boundary mess. `src/lib/astronomy/bright-stars.ts` is the
file to extend if you want more depth.

**Score weights.** The score deductions are tuned to my own observing
intuition: heavy clouds dominate, then darkness class, then the moon. The
weightings live in `src/lib/score/tonight-score.ts` as plain functions —
treat them as a starting point, not an oracle. The point of the score is
that it's *defensible*, not that it's right.

**Stereographic projection.** The chart is drawn looking *up*, not down:
north at top, east on the **left**, west on the right. That's how a
planisphere works when you hold it overhead. If you've used a tourist
map of the sky and gotten confused that everything is mirrored, that's
why.

**Two fonts, no design system.** Spectral for prose and JetBrains Mono for
numerical readouts. The mono font is doing real work — `font-variant-numeric:
tabular-nums slashed-zero` lines up the digits in the readouts so they scan
like an instrument panel rather than a page of text.

## Data sources

- Ephemeris: [`astronomy-engine`](https://github.com/cosinekitty/astronomy)
  v2 (Don Cross, MIT).
- Weather and geocoding: [Open-Meteo](https://open-meteo.com/) (CC-BY 4.0).
  No API key required.
- Star catalogue: subset of BSC5 (public domain), cross-checked against
  Stellarium's HIP-keyed positions.

## Running it

```sh
npm install
npm run dev
```

Build a production bundle:

```sh
npm run build
npm run preview
```

The project uses `@sveltejs/adapter-auto`, so it'll pick the right adapter
for whatever host you deploy to (Vercel, Netlify, Cloudflare Pages, etc.).

## Project layout

```
src/
├── lib/
│   ├── astronomy/        — ephemeris math (twilight, moon, planets, projection)
│   ├── weather/          — Open-Meteo client and window-averaging helpers
│   ├── geo/              — geocoding and browser geolocation
│   ├── score/            — the Tonight Score function and reason output
│   ├── components/       — Svelte components (chart, dial, glyph, picker, …)
│   └── styles/           — global tokens and primitives
└── routes/
    ├── +page.svelte      — Tonight dashboard
    ├── sky/+page.svelte  — full-screen sky chart with time slider
    └── +layout.svelte    — loads global styles and the nav
```

## What's not in here yet

A short list of obvious next steps, kept honest rather than aspirational:

- A real moon terminator with the correct **position angle** (the limb axis
  tilt) for the observer's location and date. The current glyph uses the
  illumination fraction only.
- Light-pollution Bortle estimate from a real dataset (e.g. the World Atlas
  of Artificial Night Sky Brightness). Right now the score doesn't know that
  Manhattan and the desert behave differently with the same cloud forecast.
- A time slider to scrub the chart across the dark window.
- Satellite pass-overs (ISS especially), which would need TLE data and a
  separate propagator.
- Tests for the astronomy module, comparing dark-window computations to
  USNO published times for a set of known locations.

## License

MIT for the code. Data sources keep their own licences (see above).
