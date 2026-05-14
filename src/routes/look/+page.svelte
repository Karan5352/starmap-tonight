<script lang="ts">
	import { onMount } from 'svelte';
	import type { Location } from '$lib/astronomy/types';
	import type { ViewDirection } from '$lib/astronomy/projection';
	import { darkWindow } from '$lib/astronomy/twilight';
	import SkyView from '$lib/components/SkyView.svelte';

	const DEFAULT: Location = {
		latitude: 51.4769,
		longitude: 0.0005,
		elevationMeters: 47,
		label: 'Greenwich, England',
		timezone: 'Europe/London'
	};

	let location = $state<Location>(DEFAULT);
	// Calendar date of the night we're viewing. Time-of-day is held separately
	// in `when` so the slider can scrub across the night without juggling Dates.
	let nightOf = $state<Date>(startOfTodayLocal());
	let when = $state<Date>(new Date());
	let view = $state<ViewDirection>({ azDeg: 210, altDeg: 35, rollDeg: 0 });

	let showLabels = $state(true);
	let showConstellations = $state(true);
	let showPlanets = $state(true);
	let showDeepSky = $state(true);
	let twinkle = $state(true);
	let fovDeg = $state(70);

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
		// Centre on tonight's dark window so the first frame is interesting.
		setWhenForNight(nightOf);
	});

	function setWhenForNight(date: Date) {
		const dark = darkWindow(location, date);
		if (dark.start && dark.end) {
			when = new Date((dark.start.getTime() + dark.end.getTime()) / 2);
		} else if (dark.sunset) {
			when = new Date(dark.sunset.getTime() + 60 * 60 * 1000);
		} else {
			when = new Date();
		}
	}

	function setNight(date: Date) {
		nightOf = date;
		setWhenForNight(date);
	}

	function shiftNight(days: number) {
		const d = new Date(nightOf);
		d.setDate(d.getDate() + days);
		setNight(d);
	}

	function isoDateLocal(d: Date): string {
		const y = d.getFullYear();
		const m = String(d.getMonth() + 1).padStart(2, '0');
		const day = String(d.getDate()).padStart(2, '0');
		return `${y}-${m}-${day}`;
	}

	function onDateInput(e: Event) {
		const v = (e.target as HTMLInputElement).value;
		if (!v) return;
		const [y, m, d] = v.split('-').map(Number);
		setNight(new Date(y, m - 1, d, 12, 0, 0, 0));
	}

	// Slider range: sunset → sunrise of the chosen night.
	const tonightDark = $derived(darkWindow(location, nightOf));
	const sliderRange = $derived.by(() => {
		const start = tonightDark.sunset ?? localTimeAt(nightOf, 18);
		const end = tonightDark.sunrise ?? new Date(start.getTime() + 12 * 60 * 60 * 1000);
		return { start, end };
	});

	function localTimeAt(date: Date, h: number): Date {
		const d = new Date(date);
		d.setHours(h, 0, 0, 0);
		return d;
	}

	const sliderValue = $derived.by(() => {
		const span = sliderRange.end.getTime() - sliderRange.start.getTime();
		if (span <= 0) return 0;
		return Math.max(
			0,
			Math.min(1000, ((when.getTime() - sliderRange.start.getTime()) / span) * 1000)
		);
	});

	function onSliderInput(e: Event) {
		const pct = Number((e.target as HTMLInputElement).value) / 1000;
		const span = sliderRange.end.getTime() - sliderRange.start.getTime();
		when = new Date(sliderRange.start.getTime() + pct * span);
	}

	function jumpToNow() {
		nightOf = startOfTodayLocal();
		when = new Date();
	}

	function jumpToMidDark() {
		setWhenForNight(nightOf);
	}

	function timeLabel(d: Date): string {
		return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
	}

	// Drag-to-look. The earlier version called `setPointerCapture` on
	// pointerdown, which routed every subsequent event (including the
	// synthesised `click`) to this wrapper element. That meant the click
	// never reached SkyView's inner handler and "click to open Wikipedia"
	// silently did nothing here. The fix is to defer the capture until
	// actual motion is detected: until then, plain clicks bubble normally
	// into SkyView.
	let dragging = $state(false);
	let pointerDownActive = false;
	let capturing = false;
	let dragStartX = 0;
	let dragStartY = 0;
	let viewStartAz = 0;
	let viewStartAlt = 0;

	function onPointerDown(e: PointerEvent) {
		pointerDownActive = true;
		capturing = false;
		dragStartX = e.clientX;
		dragStartY = e.clientY;
		viewStartAz = view.azDeg;
		viewStartAlt = view.altDeg;
		dragging = false;
	}
	function onPointerMove(e: PointerEvent) {
		if (!pointerDownActive) return;
		const dx = e.clientX - dragStartX;
		const dy = e.clientY - dragStartY;
		if (!capturing) {
			// 4 px is the threshold that separates a click from a drag.
			if (Math.hypot(dx, dy) < 4) return;
			capturing = true;
			dragging = true;
			try {
				(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
			} catch {
				// some browsers reject capture in odd conditions — harmless
			}
		}
		const sens = fovDeg / 400;
		view = {
			azDeg: (viewStartAz - dx * sens + 360) % 360,
			altDeg: Math.max(-30, Math.min(89, viewStartAlt + dy * sens)),
			rollDeg: 0
		};
	}
	function onPointerUp(e: PointerEvent) {
		if (capturing) {
			try {
				(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
			} catch {
				// already released; harmless
			}
		}
		pointerDownActive = false;
		capturing = false;
		dragging = false;
	}

	function onWheel(e: WheelEvent) {
		e.preventDefault();
		const factor = Math.exp(e.deltaY * 0.0015);
		fovDeg = Math.max(20, Math.min(120, fovDeg * factor));
	}

	function onKey(e: KeyboardEvent) {
		const step = fovDeg / 10;
		if (e.key === 'ArrowLeft') view = { ...view, azDeg: (view.azDeg - step + 360) % 360 };
		else if (e.key === 'ArrowRight') view = { ...view, azDeg: (view.azDeg + step) % 360 };
		else if (e.key === 'ArrowUp') view = { ...view, altDeg: Math.min(89, view.altDeg + step) };
		else if (e.key === 'ArrowDown') view = { ...view, altDeg: Math.max(-30, view.altDeg - step) };
		else if (e.key === '+' || e.key === '=') fovDeg = Math.max(20, fovDeg * 0.85);
		else if (e.key === '-') fovDeg = Math.min(120, fovDeg * 1.15);
	}

	function lookAt(az: number, alt: number) {
		view = { azDeg: az, altDeg: alt, rollDeg: 0 };
	}

	function azimuthCompass(az: number): string {
		const cards = [
			'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
			'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'
		];
		return cards[Math.round(az / 22.5) % 16];
	}
</script>

<svelte:head>
	<title>StarMap Tonight</title>
</svelte:head>

<svelte:window onkeydown={onKey} />

<div class="look-page">
	<div
		class="canvas"
		class:dragging
		onpointerdown={onPointerDown}
		onpointermove={onPointerMove}
		onpointerup={onPointerUp}
		onpointercancel={onPointerUp}
		onwheel={onWheel}
		role="application"
		aria-label="Drag to look around the sky. Scroll to zoom. Click an object to open Wikipedia."
	>
		<SkyView
			{location}
			{when}
			{view}
			{fovDeg}
			{showLabels}
			{showConstellations}
			{showPlanets}
			{showDeepSky}
			{twinkle}
			showReticle
		/>
	</div>

	<aside class="hud top-left">
		<div class="readout mono">
			<span class="kicker">Pointing</span>
			<span>
				<b>{azimuthCompass(view.azDeg)}</b> · az {view.azDeg.toFixed(0)}° · alt
				{view.altDeg.toFixed(0)}°
			</span>
		</div>
		<div class="quick">
			<button type="button" onclick={() => lookAt(0, 45)}>North</button>
			<button type="button" onclick={() => lookAt(90, 35)}>East</button>
			<button type="button" onclick={() => lookAt(180, 45)}>South</button>
			<button type="button" onclick={() => lookAt(270, 35)}>West</button>
			<button type="button" onclick={() => lookAt(view.azDeg, 88)}>Zenith</button>
		</div>
	</aside>

	<aside class="hud top-right">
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
			<input type="checkbox" bind:checked={showDeepSky} />
			<span>Deep sky</span>
		</label>
		<label class="toggle">
			<input type="checkbox" bind:checked={twinkle} />
			<span>Twinkle</span>
		</label>
		<div class="fov">
			<span class="kicker">FOV</span>
			<input
				type="range"
				min="20"
				max="120"
				step="1"
				bind:value={fovDeg}
				aria-label="Field of view"
			/>
			<span class="mono">{Math.round(fovDeg)}°</span>
		</div>
	</aside>

	<div class="time-bar">
		<div class="time-bar-inner">
			<div class="ticks">
				<span class="reading mono">{timeLabel(sliderRange.start)}</span>
				<span class="reading mono">{timeLabel(when)} · {when.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span>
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
				class="time-slider"
			/>
			<div class="time-bar-controls">
				<div class="date-controls">
					<button type="button" onclick={() => shiftNight(-1)} aria-label="Previous night">←</button>
					<input
						type="date"
						value={isoDateLocal(nightOf)}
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
	.look-page {
		position: relative;
		height: calc(100svh - 70px);
		min-height: 520px;
		overflow: hidden;
		background: #04060a;
		display: grid;
		grid-template-rows: 1fr auto;
	}
	.canvas {
		position: relative;
		touch-action: none;
		cursor: grab;
		user-select: none;
		min-height: 0;
	}
	.canvas.dragging {
		cursor: grabbing;
	}

	.hud {
		position: absolute;
		background: rgba(10, 13, 18, 0.55);
		backdrop-filter: blur(8px);
		border: var(--hair) solid var(--rule);
		border-radius: 3px;
		padding: 0.7rem 0.9rem;
		z-index: 2;
		font-size: 0.88rem;
	}
	.top-left {
		top: 1rem;
		left: var(--gutter);
		display: grid;
		gap: 0.6rem;
		max-width: 340px;
	}
	.top-right {
		top: 1rem;
		right: var(--gutter);
		display: grid;
		gap: 0.6rem;
		max-width: 280px;
	}
	.readout {
		display: grid;
		gap: 0.1rem;
	}
	.readout .kicker {
		font-size: 0.7rem;
	}
	.quick {
		display: flex;
		gap: 0.3rem;
		flex-wrap: wrap;
	}
	.quick button {
		font-family: var(--mono);
		font-size: 0.72rem;
		letter-spacing: 0.06em;
		padding: 0.25rem 0.5rem;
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

	.fov {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.85rem;
		min-width: 220px;
	}
	.fov input[type='range'] {
		flex: 1;
		appearance: none;
		background: transparent;
		padding: 0;
		border-bottom: 0;
	}
	.fov input[type='range']::-webkit-slider-runnable-track,
	.time-slider::-webkit-slider-runnable-track {
		height: 2px;
		background: var(--rule-strong);
	}
	.fov input[type='range']::-moz-range-track,
	.time-slider::-moz-range-track {
		height: 2px;
		background: var(--rule-strong);
	}
	.fov input[type='range']::-webkit-slider-thumb,
	.time-slider::-webkit-slider-thumb {
		appearance: none;
		width: 12px;
		height: 12px;
		background: var(--ember);
		border: 2px solid var(--ink-deep);
		border-radius: 50%;
		margin-top: -5px;
		cursor: pointer;
	}
	.fov input[type='range']::-moz-range-thumb,
	.time-slider::-moz-range-thumb {
		width: 12px;
		height: 12px;
		background: var(--ember);
		border: 2px solid var(--ink-deep);
		border-radius: 50%;
		cursor: pointer;
	}

	.time-bar {
		padding: 0.8rem var(--gutter) 1.2rem;
		border-top: var(--hair) solid var(--rule);
		background: var(--ink-deep);
		z-index: 3;
	}
	.time-bar-inner {
		max-width: var(--max);
		margin: 0 auto;
		display: grid;
		gap: 0.4rem;
	}
	.ticks {
		display: flex;
		justify-content: space-between;
		color: var(--bone-faint);
		font-size: 0.78rem;
	}
	.time-slider {
		width: 100%;
		appearance: none;
		background: transparent;
		padding: 0;
		border-bottom: 0;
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
	.time-bar-actions {
		display: flex;
		gap: 0.6rem;
		font-size: 0.78rem;
	}

	@media (max-width: 720px) {
		.top-right {
			max-width: 220px;
		}
	}
</style>
