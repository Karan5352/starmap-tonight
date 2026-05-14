<script lang="ts">
	import { onMount } from 'svelte';
	import { darkWindow } from '$lib/astronomy/twilight';
	import { moonState, moonRiseSet } from '$lib/astronomy/moon';
	import { planetsAt } from '$lib/astronomy/planets';
	import { fetchWeather, type WeatherForecast } from '$lib/weather/open-meteo';
	import { getCachedWeather, setCachedWeather } from '$lib/weather/cache';
	import { tonightScore } from '$lib/score/tonight-score';
	import type { Location } from '$lib/astronomy/types';
	import SkyChart from '$lib/components/SkyChart.svelte';
	import MoonGlyph from '$lib/components/MoonGlyph.svelte';
	import ScoreDial from '$lib/components/ScoreDial.svelte';
	import ForecastStrip, { type NightSummary } from '$lib/components/ForecastStrip.svelte';
	import LocationPicker from '$lib/components/LocationPicker.svelte';

	// Default: the Royal Observatory at Greenwich. Prime meridian, prime
	// astronomy reference, and a defensible "first run" location.
	const DEFAULT: Location = {
		latitude: 51.4769,
		longitude: 0.0005,
		elevationMeters: 47,
		label: 'Greenwich, England',
		timezone: 'Europe/London'
	};

	let location = $state<Location>(DEFAULT);
	let selectedDate = $state<Date>(startOfTodayLocal());
	let weather = $state<WeatherForecast | null>(null);
	let weatherError = $state<string | null>(null);
	// True until the very first fetch resolves (success or fail). The score
	// dial reads this so it doesn't flash a hopeful 100 against `weather: null`.
	let weatherLoading = $state(true);

	function startOfTodayLocal(): Date {
		const d = new Date();
		d.setHours(12, 0, 0, 0);
		return d;
	}

	function addDays(d: Date, n: number): Date {
		const r = new Date(d);
		r.setDate(r.getDate() + n);
		return r;
	}

	function timeLabel(d: Date | null): string {
		if (!d) return '—';
		return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
	}

	// On the client, hydrate from a previously-saved location and warm the
	// weather state from the module-level cache if we already have a fresh
	// forecast for this place (e.g. from a prior page in this session).
	onMount(() => {
		try {
			const saved = localStorage.getItem('starmap.location');
			if (saved) {
				location = JSON.parse(saved) as Location;
			}
		} catch {
			// ignore — bad/old data, stick with default
		}
		const cached = getCachedWeather(location);
		if (cached) {
			weather = cached;
			weatherLoading = false;
		}
	});

	// Persist location across reloads.
	$effect(() => {
		if (typeof localStorage !== 'undefined') {
			try {
				localStorage.setItem('starmap.location', JSON.stringify(location));
			} catch {
				// Storage may be unavailable (private mode); harmless.
			}
		}
	});

	// Refetch weather whenever the location changes. If we already have a
	// fresh cached forecast for this location, surface it synchronously so
	// the score doesn't briefly compute against `null` and flash high.
	$effect(() => {
		const loc = location;
		const cached = getCachedWeather(loc);
		if (cached) {
			weather = cached;
			weatherLoading = false;
		} else {
			weatherLoading = true;
		}
		weatherError = null;
		fetchWeather(loc, { forecastDays: 7 })
			.then((w) => {
				weather = w;
				setCachedWeather(loc, w);
			})
			.catch((err) => {
				weatherError = err instanceof Error ? err.message : 'Weather failed';
				// Keep the previous (possibly cached) value rather than wiping it,
				// so the score doesn't regress to its no-weather form on a hiccup.
			})
			.finally(() => {
				weatherLoading = false;
			});
	});

	// Selected night's dark window and score.
	const tonightDark = $derived(darkWindow(location, selectedDate));
	const tonightScoring = $derived(
		tonightScore({ location, dark: tonightDark, weather })
	);

	// Default moment for the sky and moon — middle of the dark window if
	// there is one, else an hour after sunset, else just "now."
	const autoSkyMoment = $derived.by(() => {
		if (tonightDark.start && tonightDark.end) {
			return new Date((tonightDark.start.getTime() + tonightDark.end.getTime()) / 2);
		}
		if (tonightDark.sunset) {
			return new Date(tonightDark.sunset.getTime() + 60 * 60 * 1000);
		}
		return new Date();
	});

	// If the user has scrubbed the slider, override the auto choice.
	let customWhen = $state<Date | null>(null);
	const skyMoment = $derived<Date>(customWhen ?? autoSkyMoment);

	// Slider scrub range — same convention as /sky: sunset → sunrise.
	const sliderRange = $derived.by(() => {
		const start = tonightDark.sunset ?? autoSkyMoment;
		const end =
			tonightDark.sunrise ?? new Date(start.getTime() + 12 * 60 * 60 * 1000);
		return { start, end };
	});
	const sliderValue = $derived.by(() => {
		const span = sliderRange.end.getTime() - sliderRange.start.getTime();
		if (span <= 0) return 500;
		return Math.max(
			0,
			Math.min(1000, ((skyMoment.getTime() - sliderRange.start.getTime()) / span) * 1000)
		);
	});
	function onSkySlider(e: Event) {
		const pct = Number((e.target as HTMLInputElement).value) / 1000;
		const span = sliderRange.end.getTime() - sliderRange.start.getTime();
		customWhen = new Date(sliderRange.start.getTime() + pct * span);
	}
	function resetSkyTime() {
		customWhen = null;
	}

	// Reset the custom time when the selected night changes so we don't
	// carry an irrelevant moment to a different date.
	$effect(() => {
		void selectedDate;
		customWhen = null;
	});

	const moon = $derived(moonState(skyMoment));
	const moonRise = $derived(moonRiseSet(location, skyMoment));
	const visiblePlanets = $derived(
		planetsAt(location, skyMoment).filter((p) => p.nakedEye)
	);

	// 7-night forecast strip.
	const nights = $derived<NightSummary[]>(
		Array.from({ length: 7 }, (_, i) => {
			const date = addDays(startOfTodayLocal(), i);
			const dark = darkWindow(location, date);
			const score = tonightScore({ location, dark, weather });
			return { date, dark, score };
		})
	);
</script>

<svelte:head>
	<title>StarMap Tonight</title>
</svelte:head>

<main class="page">
	<header class="masthead">
		<div class="title">
			<h1>StarMap<span class="serif-italic">Tonight</span></h1>
			<p class="lede">
				A single answer to one question: is tonight's sky worth going out for?
				Twilight windows, moon brightness, cloud cover and a real ephemeris,
				combined into one score and one chart.
			</p>
		</div>
		<aside class="location">
			<LocationPicker current={location} onPick={(l) => (location = l)} />
			<dl class="readout mono">
				<dt>Lat</dt><dd>{location.latitude.toFixed(3)}°</dd>
				<dt>Lon</dt><dd>{location.longitude.toFixed(3)}°</dd>
				{#if location.elevationMeters != null}
					<dt>Elev</dt><dd>{Math.round(location.elevationMeters)} m</dd>
				{/if}
			</dl>
		</aside>
	</header>

	<section class="score panel">
		{#if weatherLoading && !weather}
			<div class="score-loading">
				<div class="score-ring-placeholder" aria-hidden="true">
					<span class="mono">—</span>
				</div>
				<div>
					<p class="reading dim">Computing tonight's score…</p>
					<p class="reading faint">Fetching cloud cover from Open-Meteo.</p>
				</div>
			</div>
		{:else}
			<ScoreDial score={tonightScoring} />
		{/if}
	</section>

	<section class="sky">
		<div class="sky-wrap panel">
			<header class="sky-header">
				<div>
					<h3>Sky at {timeLabel(skyMoment)}</h3>
					<span class="kicker">{location.label ?? 'this place'}</span>
				</div>
				<a class="full-link" href="/sky">open full chart →</a>
			</header>
			<div class="sky-canvas">
				<SkyChart {location} when={skyMoment} size={520} />
			</div>
			<div class="sky-slider">
				<div class="slider-ticks">
					<span class="reading mono">{timeLabel(sliderRange.start)}</span>
					<span class="reading mono dim">scrub the night</span>
					<span class="reading mono">{timeLabel(sliderRange.end)}</span>
				</div>
				<input
					type="range"
					min="0"
					max="1000"
					step="1"
					value={sliderValue}
					oninput={onSkySlider}
					aria-label="Scrub time across the night"
				/>
				<div class="slider-foot">
					<span class="reading mono">{timeLabel(skyMoment)}</span>
					{#if customWhen}
						<button type="button" class="reset" onclick={resetSkyTime}>reset to mid-dark</button>
					{/if}
				</div>
			</div>
			<p class="reading legend">
				<span>brighter stars labelled · constellation lines drawn faintly ·
				planets coloured · moon at its computed alt/az</span>
			</p>
		</div>

		<aside class="sky-side">
			<div class="panel moon-panel">
				<h3>Moon</h3>
				<MoonGlyph when={skyMoment} size={96} />
				<dl class="readout mono">
					<dt>Rise</dt><dd>{timeLabel(moonRise.rise)}</dd>
					<dt>Set</dt><dd>{timeLabel(moonRise.set)}</dd>
					<dt>Mag</dt><dd>{moon.magnitude.toFixed(1)}</dd>
				</dl>
			</div>

			<div class="panel twilight">
				<h3>Twilight</h3>
				<dl class="readout mono">
					<dt>Sunset</dt><dd>{timeLabel(tonightDark.sunset)}</dd>
					<dt>Dark</dt><dd>{timeLabel(tonightDark.start)} → {timeLabel(tonightDark.end)}</dd>
					<dt>Sunrise</dt><dd>{timeLabel(tonightDark.sunrise)}</dd>
					<dt>Class</dt><dd>{tonightDark.class}</dd>
					<dt>Span</dt><dd>{tonightDark.hours.toFixed(1)} h</dd>
				</dl>
			</div>

			<div class="panel planets">
				<h3>Planets up tonight</h3>
				{#if visiblePlanets.length}
					<ul>
						{#each visiblePlanets as p}
							<li>
								<span class="name">{p.body}</span>
								<span class="mono dim">
									alt {p.position.altitudeDeg.toFixed(0)}° · mag {p.magnitude.toFixed(1)}
								</span>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="reading">None bright enough for naked-eye viewing at this moment.</p>
				{/if}
			</div>
		</aside>
	</section>

	<section class="forecast panel">
		<header class="section-head">
			<h3>Next seven nights</h3>
			<span class="reading">Pick a night to recompute the chart and score.</span>
		</header>
		<ForecastStrip
			{nights}
			{weather}
			{selectedDate}
			onSelect={(d) => (selectedDate = d)}
		/>
		{#if weatherError}
			<p class="reading error">Weather unavailable: {weatherError}</p>
		{/if}
	</section>

	<footer class="colophon">
		<p class="reading">
			Ephemeris from <a href="https://github.com/cosinekitty/astronomy" target="_blank" rel="noopener">astronomy-engine</a>
			(Don Cross, MIT).
			Weather from <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a> (CC-BY 4.0).
			Bright-star catalogue trimmed from BSC5 (public domain).
		</p>
	</footer>
</main>

<style>
	.masthead {
		display: grid;
		grid-template-columns: 1.5fr 1fr;
		gap: 2rem;
		align-items: end;
		margin-bottom: 2rem;
		padding-bottom: 1.6rem;
		border-bottom: var(--hair) solid var(--rule);
	}
	.title h1 {
		font-weight: 300;
	}
	.serif-italic {
		font-style: italic;
		font-weight: 400;
		color: var(--bone-dim);
		margin-left: 0.2em;
	}
	.lede {
		margin-top: 0.8rem;
		max-width: 52ch;
		color: var(--bone-dim);
		font-size: 1.05rem;
	}
	.location {
		display: grid;
		gap: 0.7rem;
	}
	.readout {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		column-gap: 1rem;
		row-gap: 0.2rem;
		padding: 0;
		margin: 0;
		font-size: 0.86rem;
	}
	.readout dt {
		color: var(--bone-faint);
		text-transform: lowercase;
		letter-spacing: 0.08em;
		grid-column: 1;
	}
	.readout dd {
		margin: 0;
		color: var(--bone);
		grid-column: 2;
		min-width: 0;
		word-spacing: -0.05em;
	}

	.score {
		margin-bottom: 1.2rem;
	}
	.score-loading {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: clamp(1rem, 3vw, 2rem);
		align-items: center;
	}
	.score-ring-placeholder {
		width: 220px;
		height: 220px;
		border: 6px solid var(--rule);
		border-radius: 50%;
		display: grid;
		place-items: center;
		color: var(--bone-faint);
		font-size: 3rem;
		animation: pulse 1.6s ease-in-out infinite;
	}
	@keyframes pulse {
		0%, 100% { border-color: var(--rule); }
		50% { border-color: var(--rule-strong); }
	}
	@media (max-width: 640px) {
		.score-loading {
			grid-template-columns: 1fr;
		}
	}

	.sky {
		display: grid;
		grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
		gap: 1.2rem;
		margin-bottom: 1.2rem;
	}
	.sky-wrap {
		display: grid;
		gap: 0.8rem;
	}
	.sky-header {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
	}
	.sky-canvas {
		display: grid;
		place-items: center;
	}
	.legend {
		font-size: 0.78rem;
		color: var(--bone-faint);
	}
	.sky-side {
		display: grid;
		gap: 1.2rem;
		align-content: start;
	}
	.moon-panel {
		display: grid;
		gap: 0.8rem;
		justify-items: start;
	}
	.planets ul {
		list-style: none;
		padding: 0;
		margin: 0.4rem 0 0;
		display: grid;
		gap: 0.35rem;
	}
	.planets li {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 0.6rem;
		font-size: 0.92rem;
	}
	.planets .name {
		font-family: var(--serif);
	}

	.section-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		margin-bottom: 0.8rem;
		gap: 1rem;
	}

	.forecast {
		margin-bottom: 1.2rem;
	}

	.sky-slider {
		display: grid;
		gap: 0.35rem;
		padding: 0 0.2rem;
	}
	.slider-ticks {
		display: flex;
		justify-content: space-between;
		font-size: 0.78rem;
		color: var(--bone-faint);
	}
	.slider-foot {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 0.6rem;
	}
	.sky-slider input[type='range'] {
		width: 100%;
		appearance: none;
		background: transparent;
		padding: 0;
		border-bottom: 0;
	}
	.sky-slider input[type='range']::-webkit-slider-runnable-track {
		height: 2px;
		background: var(--rule-strong);
	}
	.sky-slider input[type='range']::-moz-range-track {
		height: 2px;
		background: var(--rule-strong);
	}
	.sky-slider input[type='range']::-webkit-slider-thumb {
		appearance: none;
		width: 12px;
		height: 12px;
		background: var(--ember);
		border: 2px solid var(--ink-deep);
		border-radius: 50%;
		margin-top: -5px;
		cursor: pointer;
	}
	.sky-slider input[type='range']::-moz-range-thumb {
		width: 12px;
		height: 12px;
		background: var(--ember);
		border: 2px solid var(--ink-deep);
		border-radius: 50%;
		cursor: pointer;
	}
	.reset {
		padding: 0.25rem 0.5rem;
		font-family: var(--mono);
		font-size: 0.75rem;
		letter-spacing: 0.04em;
		color: var(--bone-dim);
	}
	.reset:hover {
		color: var(--ember);
		border-color: var(--ember);
	}

	.full-link {
		font-family: var(--mono);
		font-size: 0.78rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--bone-dim);
		text-decoration: none;
		padding: 0.3rem 0.5rem;
		border: var(--hair) solid var(--rule);
		border-radius: 2px;
		white-space: nowrap;
	}
	.full-link:hover {
		color: var(--ember);
		border-color: var(--ember);
	}

	.error {
		color: var(--rose);
	}

	.colophon {
		margin-top: 2.5rem;
		padding-top: 1.4rem;
		border-top: var(--hair) solid var(--rule);
		display: grid;
		gap: 0.6rem;
	}

	@media (max-width: 900px) {
		.masthead,
		.sky {
			grid-template-columns: 1fr;
		}
	}
</style>
