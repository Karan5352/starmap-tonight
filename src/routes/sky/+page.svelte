<script lang="ts">
	import { onMount } from 'svelte';
	import type { Location } from '$lib/astronomy/types';
	import { darkWindow } from '$lib/astronomy/twilight';
	import { moonState, moonRiseSet } from '$lib/astronomy/moon';
	import { planetsAt } from '$lib/astronomy/planets';
	import SkyChart from '$lib/components/SkyChart.svelte';
	import LocationPicker from '$lib/components/LocationPicker.svelte';

	const DEFAULT: Location = {
		latitude: 51.4769,
		longitude: 0.0005,
		elevationMeters: 47,
		label: 'Greenwich, England',
		timezone: 'Europe/London'
	};

	let location = $state<Location>(DEFAULT);
	let nightOf = $state<Date>(startOfTodayLocal());
	let when = $state<Date>(new Date());
	let showLabels = $state(true);
	let showConstellations = $state(true);
	let showPlanets = $state(true);
	let showInfoPanel = $state(true);
	let pickerOpen = $state(false);

	function startOfTodayLocal(): Date {
		const d = new Date();
		d.setHours(12, 0, 0, 0);
		return d;
	}

	onMount(() => {
		try {
			const saved = localStorage.getItem('starmap.location');
			if (saved) location = JSON.parse(saved) as Location;
		} catch {
			// ignore
		}
		// Initialize the slider to the middle of tonight's dark window.
		const dark = darkWindow(location, nightOf);
		if (dark.start && dark.end) {
			when = new Date((dark.start.getTime() + dark.end.getTime()) / 2);
		} else if (dark.sunset) {
			when = new Date(dark.sunset.getTime() + 60 * 60 * 1000);
		} else {
			when = new Date();
		}
	});

	$effect(() => {
		if (typeof localStorage === 'undefined') return;
		try {
			localStorage.setItem('starmap.location', JSON.stringify(location));
		} catch {
			// ignore
		}
	});

	// The slider scrubs from sunset → sunrise of the chosen night. Falls back
	// to a 24-hour window centred on local midnight if the sun never sets.
	const tonightDark = $derived(darkWindow(location, nightOf));
	const sliderRange = $derived.by(() => {
		const start = tonightDark.sunset ?? localTimeAt(nightOf, 18, 0);
		const end =
			tonightDark.sunrise ?? new Date(start.getTime() + 12 * 60 * 60 * 1000);
		return { start, end };
	});

	function localTimeAt(date: Date, h: number, m: number): Date {
		const d = new Date(date);
		d.setHours(h, m, 0, 0);
		return d;
	}

	function onSliderInput(e: Event) {
		const pct = Number((e.target as HTMLInputElement).value) / 1000;
		const span = sliderRange.end.getTime() - sliderRange.start.getTime();
		when = new Date(sliderRange.start.getTime() + pct * span);
	}

	const sliderValue = $derived.by(() => {
		const span = sliderRange.end.getTime() - sliderRange.start.getTime();
		if (span <= 0) return 0;
		return Math.max(
			0,
			Math.min(1000, ((when.getTime() - sliderRange.start.getTime()) / span) * 1000)
		);
	});

	function jumpToNow() {
		when = new Date();
	}
	function jumpToMidDark() {
		const dark = darkWindow(location, nightOf);
		if (dark.start && dark.end) {
			when = new Date((dark.start.getTime() + dark.end.getTime()) / 2);
		}
	}

	function timeLabel(d: Date): string {
		return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
	}

	function isoDateFromLocal(d: Date): string {
		const y = d.getFullYear();
		const m = String(d.getMonth() + 1).padStart(2, '0');
		const day = String(d.getDate()).padStart(2, '0');
		return `${y}-${m}-${day}`;
	}

	function shiftNight(days: number) {
		const next = new Date(nightOf);
		next.setDate(next.getDate() + days);
		setNight(next);
	}

	function setNight(date: Date) {
		nightOf = date;
		// Re-centre the time on the new night's dark window so the chart
		// doesn't jump to a useless moment (e.g. noon).
		const dark = darkWindow(location, date);
		if (dark.start && dark.end) {
			when = new Date((dark.start.getTime() + dark.end.getTime()) / 2);
		} else if (dark.sunset) {
			when = new Date(dark.sunset.getTime() + 60 * 60 * 1000);
		}
	}

	function onDateInput(e: Event) {
		const v = (e.target as HTMLInputElement).value;
		if (!v) return;
		const [y, m, d] = v.split('-').map(Number);
		setNight(new Date(y, m - 1, d, 12, 0, 0, 0));
	}

	const moon = $derived(moonState(when));
	const moonRise = $derived(moonRiseSet(location, when));
	const visiblePlanets = $derived(
		planetsAt(location, when).filter((p) => p.nakedEye)
	);
</script>

<svelte:head>
	<title>StarMap Tonight</title>
</svelte:head>

<div class="sky-page">
	<aside class="overlay top-left">
		<div class="kicker">Sky over</div>
		<button
			type="button"
			class="placepick"
			onclick={() => (pickerOpen = !pickerOpen)}
			title="Change location"
		>
			{location.label ?? `${location.latitude.toFixed(2)}, ${location.longitude.toFixed(2)}`}
		</button>
		{#if pickerOpen}
			<div class="picker-dropdown">
				<LocationPicker
					current={location}
					onPick={(l) => {
						location = l;
						pickerOpen = false;
					}}
				/>
			</div>
		{/if}
		<div class="reading dim">
			{timeLabel(when)} ·
			{when.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
		</div>
	</aside>

	<aside class="overlay top-right">
		<label class="toggle">
			<input type="checkbox" bind:checked={showConstellations} />
			<span>Constellations</span>
		</label>
		<label class="toggle">
			<input type="checkbox" bind:checked={showLabels} />
			<span>Labels</span>
		</label>
		<label class="toggle">
			<input type="checkbox" bind:checked={showPlanets} />
			<span>Planets</span>
		</label>
		<label class="toggle">
			<input type="checkbox" bind:checked={showInfoPanel} />
			<span>Info panel</span>
		</label>
	</aside>

	<div class="canvas-area">
		<SkyChart {location} {when} fill {showLabels} {showConstellations} {showPlanets} />
	</div>

	{#if showInfoPanel}
		<aside class="overlay bottom-left">
			<button
				type="button"
				class="dismiss"
				onclick={() => (showInfoPanel = false)}
				aria-label="Hide info panel"
				title="Hide (toggle from the controls)"
			>×</button>
			<div class="moon-row">
				<span class="kicker">Moon</span>
				<span class="reading mono">
					{Math.round(moon.illumination * 100)}% · {moon.phaseName}
				</span>
			</div>
			<div class="reading mono dim">
				rise {moonRise.rise ? timeLabel(moonRise.rise) : '—'} ·
				set {moonRise.set ? timeLabel(moonRise.set) : '—'}
			</div>
			{#if visiblePlanets.length}
				<div class="kicker">Planets up</div>
				<ul class="planets reading">
					{#each visiblePlanets as p}
						<li>
							<span>{p.body}</span>
							<span class="mono dim">{p.position.altitudeDeg.toFixed(0)}°</span>
						</li>
					{/each}
				</ul>
			{/if}
		</aside>
	{/if}

	<div class="time-bar">
		<div class="time-bar-inner">
			<div class="ticks">
				<span class="reading mono">{timeLabel(sliderRange.start)}</span>
				<span class="reading mono">{timeLabel(sliderRange.end)}</span>
			</div>
			<input
				type="range"
				min="0"
				max="1000"
				step="1"
				value={sliderValue}
				oninput={onSliderInput}
				aria-label="Scrub time across the night"
			/>
			<div class="time-bar-controls">
				<div class="date-controls">
					<button type="button" onclick={() => shiftNight(-1)} aria-label="Previous night">←</button>
					<input
						type="date"
						value={isoDateFromLocal(nightOf)}
						oninput={onDateInput}
						aria-label="Pick a night"
					/>
					<button type="button" onclick={() => shiftNight(1)} aria-label="Next night">→</button>
				</div>
				<div class="time-bar-actions">
					<button type="button" onclick={jumpToNow}>now</button>
					<button type="button" onclick={jumpToMidDark}>mid-dark</button>
				</div>
			</div>
		</div>
	</div>
</div>

<style>
	.sky-page {
		position: relative;
		height: calc(100svh - 70px);
		min-height: 520px;
		display: grid;
		grid-template-rows: 1fr auto;
	}
	.canvas-area {
		min-height: 0;
		padding: 1rem;
	}

	.overlay {
		position: absolute;
		padding: 0.8rem 1rem;
		background: rgba(10, 13, 18, 0.55);
		backdrop-filter: blur(8px);
		border: var(--hair) solid var(--rule);
		border-radius: 3px;
		display: grid;
		gap: 0.3rem;
		max-width: 280px;
		z-index: 2;
	}
	.top-left {
		top: 1rem;
		left: var(--gutter);
	}
	.top-right {
		top: 1rem;
		right: var(--gutter);
		gap: 0.5rem;
	}
	.bottom-left {
		/* sits just under the location overlay so it doesn't fight the time bar */
		top: 9.5rem;
		left: var(--gutter);
		padding-right: 1.8rem;
	}
	.dismiss {
		position: absolute;
		top: 0.35rem;
		right: 0.35rem;
		width: 22px;
		height: 22px;
		padding: 0;
		font-size: 1rem;
		line-height: 1;
		color: var(--bone-faint);
		border: 0;
		display: grid;
		place-items: center;
		border-radius: 2px;
	}
	.dismiss:hover {
		color: var(--rose);
	}

	.placepick {
		font-family: var(--serif);
		font-size: 1.1rem;
		padding: 0.2rem 0;
		border: 0;
		text-align: left;
		color: var(--bone);
	}
	.placepick:hover {
		color: var(--ember);
	}

	.picker-dropdown {
		margin-top: 0.4rem;
		min-width: 280px;
	}

	.toggle {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		font-family: var(--mono);
		font-size: 0.78rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--bone-dim);
		cursor: pointer;
		user-select: none;
	}
	.toggle input[type='checkbox'] {
		appearance: none;
		-webkit-appearance: none;
		box-sizing: border-box;
		width: 14px;
		height: 14px;
		flex: 0 0 14px;
		margin: 0;
		padding: 0;
		border: var(--hair) solid var(--rule-strong);
		border-radius: 2px;
		background: transparent;
		cursor: pointer;
		position: relative;
	}
	.toggle input[type='checkbox']:checked {
		background: var(--ember);
		border-color: var(--ember);
	}
	.toggle input[type='checkbox']:checked::after {
		content: '';
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		width: 6px;
		height: 6px;
		background: var(--ink-deep);
		border-radius: 1px;
	}

	.moon-row {
		display: flex;
		gap: 0.6rem;
		align-items: baseline;
	}
	.planets {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: 0.15rem;
	}
	.planets li {
		display: flex;
		justify-content: space-between;
		gap: 0.6rem;
	}

	.time-bar {
		padding: 0.8rem 1rem 1.2rem;
		border-top: var(--hair) solid var(--rule);
		background: var(--ink-deep);
	}
	.time-bar-inner {
		max-width: var(--max);
		margin: 0 auto;
		display: grid;
		grid-template-columns: 1fr;
		gap: 0.4rem;
	}
	.ticks {
		display: flex;
		justify-content: space-between;
		color: var(--bone-faint);
		font-size: 0.78rem;
	}
	input[type='range'] {
		width: 100%;
		appearance: none;
		background: transparent;
		padding: 0;
		border-bottom: 0;
	}
	input[type='range']::-webkit-slider-runnable-track {
		height: 2px;
		background: var(--rule-strong);
	}
	input[type='range']::-moz-range-track {
		height: 2px;
		background: var(--rule-strong);
	}
	input[type='range']::-webkit-slider-thumb {
		appearance: none;
		width: 14px;
		height: 14px;
		background: var(--ember);
		border: 2px solid var(--ink-deep);
		border-radius: 50%;
		margin-top: -6px;
		cursor: pointer;
	}
	input[type='range']::-moz-range-thumb {
		width: 14px;
		height: 14px;
		background: var(--ember);
		border: 2px solid var(--ink-deep);
		border-radius: 50%;
		cursor: pointer;
	}
	.time-bar-actions {
		display: flex;
		gap: 0.6rem;
		font-size: 0.78rem;
	}
	.time-bar-controls {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		flex-wrap: wrap;
	}
	.date-controls {
		display: flex;
		gap: 0.4rem;
		align-items: center;
		font-size: 0.78rem;
	}
	.date-controls input[type='date'] {
		font-family: var(--mono);
		font-size: 0.82rem;
		padding: 0.35rem 0.6rem;
		border: var(--hair) solid var(--rule);
		border-radius: 2px;
		color-scheme: dark;
	}
	.date-controls button {
		padding: 0.35rem 0.55rem;
		font-family: var(--mono);
	}

	@media (max-width: 720px) {
		.bottom-left {
			display: none;
		}
		.overlay {
			max-width: calc(100% - 2rem);
		}
	}
</style>
