<!--
	SkyChart — a circular all-sky planisphere drawn on canvas.

	Projection: stereographic from the zenith. Stars at the zenith land in
	the centre; the horizon is the bounding circle. We use the "looking up"
	orientation rather than a flat map: North top, East left, South bottom,
	West right — what you actually see if you tilt your head back.

	Star sizes follow the Pogson scale (flux ∝ 10^(-mag/2.5)); the area we
	paint scales with flux so a Sirius (mag -1.5) reads as ~30× the dot of
	a Megrez (mag 3.3), which matches what the eye does.

	The same content modules (stars, constellations, deep sky) feed both
	this chart and the look-around view, so what you see here is what you'd
	find on the live sky page.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import type { Location } from '$lib/astronomy/types';
	import { BRIGHT_STARS, CONSTELLATIONS, STAR_BY_ID } from '$lib/astronomy/bright-stars';
	import { DEEP_SKY } from '$lib/astronomy/deep-sky';
	import { raDecToHorizontal } from '$lib/astronomy/skybody';
	import { planetsAt } from '$lib/astronomy/planets';
	import { moonPosition, moonState } from '$lib/astronomy/moon';
	import {
		fromStar,
		fromDso,
		fromPlanet,
		moonObject,
		type SkyObject
	} from '$lib/astronomy/sky-object';
	import SkyTooltip from './SkyTooltip.svelte';

	interface Props {
		location: Location;
		when: Date;
		size?: number;
		fill?: boolean;
		showLabels?: boolean;
		showConstellations?: boolean;
		showPlanets?: boolean;
		showDeepSky?: boolean;
	}

	let {
		location,
		when,
		size = 520,
		fill = false,
		showLabels = true,
		showConstellations = true,
		showPlanets = true,
		showDeepSky = true
	}: Props = $props();

	let canvas: HTMLCanvasElement | undefined = $state();
	let wrapper: HTMLDivElement | undefined = $state();
	let dpr = $state(1);
	let measuredSize = $state(0);
	const effectiveSize = $derived(fill ? measuredSize : size);

	let hovered = $state<SkyObject | null>(null);
	let hoverX = $state(0);
	let hoverY = $state(0);

	const SPECTRAL_TINTS: Record<string, string> = {
		O: '#cfd9ff',
		B: '#dde6ff',
		A: '#ffffff',
		F: '#fff5d8',
		G: '#ffe7b3',
		K: '#ffc89a',
		M: '#ffa57c'
	};

	const PLANET_TINTS: Record<string, string> = {
		Mercury: '#c9bca0',
		Venus: '#fff0c2',
		Mars: '#d96a3a',
		Jupiter: '#e3c89b',
		Saturn: '#d6c285',
		Uranus: '#9fd2d2',
		Neptune: '#7896c8'
	};

	const DSO_TINTS: Record<string, string> = {
		galaxy: '#b8c8e8',
		nebula: '#e8a890',
		'cluster-open': '#fff0c8',
		'cluster-globular': '#ffd8a8',
		'cluster-extragalactic': '#a8c0e0'
	};

	interface HitEntry {
		x: number;
		y: number;
		radius: number;
		obj: SkyObject;
	}
	let hitList: HitEntry[] = [];

	function project(
		altDeg: number,
		azDeg: number,
		cx: number,
		cy: number,
		radius: number
	): { x: number; y: number; visible: boolean } {
		const z = (90 - altDeg) * (Math.PI / 180);
		const r = Math.tan(z / 2);
		const azRad = azDeg * (Math.PI / 180);
		const x = cx - r * radius * Math.sin(azRad);
		const y = cy - r * radius * Math.cos(azRad);
		return { x, y, visible: altDeg > -1 };
	}

	function magnitudeToRadius(mag: number): number {
		const flux = Math.pow(10, -mag / 2.5);
		return Math.max(0.45, 2.4 * Math.sqrt(flux));
	}

	function hexA(hex: string, alpha: number): string {
		const m = hex.match(/^#([0-9a-f]{6})$/i);
		if (!m) return hex;
		const n = parseInt(m[1], 16);
		return `rgba(${(n >> 16) & 0xff}, ${(n >> 8) & 0xff}, ${n & 0xff}, ${alpha})`;
	}

	function draw() {
		if (!canvas) return;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		const w = effectiveSize;
		const h = effectiveSize;
		if (w <= 0 || h <= 0) return;
		canvas.width = Math.round(w * dpr);
		canvas.height = Math.round(h * dpr);
		canvas.style.width = `${w}px`;
		canvas.style.height = `${h}px`;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, w, h);

		const cx = w / 2;
		const cy = h / 2;
		const radius = Math.min(w, h) / 2 - 18;

		hitList = [];

		drawBackground(ctx, cx, cy, radius);

		if (showConstellations) drawConstellations(ctx, cx, cy, radius);

		if (showDeepSky) drawDeepSky(ctx, cx, cy, radius);

		drawStars(ctx, cx, cy, radius);

		if (showPlanets) drawPlanets(ctx, cx, cy, radius);

		drawMoon(ctx, cx, cy, radius);

		drawHorizonRing(ctx, cx, cy, radius);
	}

	function drawBackground(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
		const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
		grad.addColorStop(0, '#080b12');
		grad.addColorStop(0.7, '#06090f');
		grad.addColorStop(1, '#04060a');
		ctx.save();
		ctx.beginPath();
		ctx.arc(cx, cy, radius, 0, Math.PI * 2);
		ctx.closePath();
		ctx.clip();
		ctx.fillStyle = grad;
		ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

		ctx.strokeStyle = 'rgba(255,255,255,0.04)';
		ctx.lineWidth = 1;
		for (const altRing of [30, 60]) {
			const z = ((90 - altRing) * Math.PI) / 180;
			const r = Math.tan(z / 2) * radius;
			ctx.beginPath();
			ctx.arc(cx, cy, r, 0, Math.PI * 2);
			ctx.stroke();
		}
		ctx.restore();
	}

	function drawConstellations(
		ctx: CanvasRenderingContext2D,
		cx: number,
		cy: number,
		radius: number
	) {
		ctx.save();
		ctx.beginPath();
		ctx.arc(cx, cy, radius, 0, Math.PI * 2);
		ctx.clip();
		ctx.strokeStyle = 'rgba(120,150,200,0.18)';
		ctx.lineWidth = 0.7;
		for (const c of CONSTELLATIONS) {
			for (const [aId, bId] of c.segments) {
				const a = STAR_BY_ID[aId];
				const b = STAR_BY_ID[bId];
				if (!a || !b) continue;
				const aHor = raDecToHorizontal(location, when, a.raHours, a.decDeg);
				const bHor = raDecToHorizontal(location, when, b.raHours, b.decDeg);
				if (aHor.altitudeDeg < 0 && bHor.altitudeDeg < 0) continue;
				const pa = project(aHor.altitudeDeg, aHor.azimuthDeg, cx, cy, radius);
				const pb = project(bHor.altitudeDeg, bHor.azimuthDeg, cx, cy, radius);
				ctx.beginPath();
				ctx.moveTo(pa.x, pa.y);
				ctx.lineTo(pb.x, pb.y);
				ctx.stroke();
			}
		}
		ctx.restore();
	}

	function drawDeepSky(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
		ctx.save();
		ctx.beginPath();
		ctx.arc(cx, cy, radius, 0, Math.PI * 2);
		ctx.clip();
		for (const dso of DEEP_SKY) {
			const hor = raDecToHorizontal(location, when, dso.raHours, dso.decDeg);
			if (hor.altitudeDeg < 0) continue;
			const p = project(hor.altitudeDeg, hor.azimuthDeg, cx, cy, radius);
			if (!p.visible) continue;
			const tint = DSO_TINTS[dso.type] ?? '#bcbcbc';
			// On the planisphere the visible size of an object should match
			// its angular size relative to the whole sky. We use the radius
			// of the disk as a scale: a degree on the sky is `radius / 90` px
			// (very approximately at the zenith), so an N-arcmin DSO is
			// (N / 60) / 90 of the radius.
			const angularRadiusDeg = dso.sizeArcmin / 60 / 2;
			const projRadius = Math.max(3, (angularRadiusDeg / 90) * radius * 1.1);

			ctx.save();
			ctx.globalAlpha = 0.55;
			drawDsoGlyph(ctx, p.x, p.y, projRadius, dso.type, tint);
			ctx.restore();

			if (showLabels && dso.mag < 6.5) {
				ctx.fillStyle = 'rgba(184, 200, 232, 0.55)';
				ctx.font = "9px 'JetBrains Mono', monospace";
				ctx.fillText(dso.catalog, p.x + projRadius + 3, p.y - 3);
			}

			hitList.push({ x: p.x, y: p.y, radius: Math.max(6, projRadius), obj: fromDso(dso) });
		}
		ctx.restore();
	}

	function drawDsoGlyph(
		ctx: CanvasRenderingContext2D,
		x: number,
		y: number,
		r: number,
		type: string,
		tint: string
	) {
		switch (type) {
			case 'galaxy': {
				ctx.save();
				ctx.translate(x, y);
				ctx.rotate(Math.PI / 6);
				const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
				g.addColorStop(0, hexA(tint, 0.85));
				g.addColorStop(1, hexA(tint, 0));
				ctx.fillStyle = g;
				ctx.beginPath();
				ctx.ellipse(0, 0, r, r * 0.45, 0, 0, Math.PI * 2);
				ctx.fill();
				ctx.restore();
				break;
			}
			case 'cluster-extragalactic': {
				const g = ctx.createRadialGradient(x, y, 0, x, y, r);
				g.addColorStop(0, hexA(tint, 0.4));
				g.addColorStop(1, hexA(tint, 0));
				ctx.fillStyle = g;
				ctx.beginPath();
				ctx.arc(x, y, r, 0, Math.PI * 2);
				ctx.fill();
				break;
			}
			case 'nebula': {
				const g = ctx.createRadialGradient(x, y, 0, x, y, r);
				g.addColorStop(0, hexA(tint, 0.7));
				g.addColorStop(0.5, hexA(tint, 0.25));
				g.addColorStop(1, hexA(tint, 0));
				ctx.fillStyle = g;
				ctx.beginPath();
				ctx.arc(x, y, r, 0, Math.PI * 2);
				ctx.fill();
				break;
			}
			case 'cluster-open': {
				ctx.fillStyle = tint;
				const n = Math.min(12, Math.max(4, Math.round(r / 2)));
				for (let i = 0; i < n; i++) {
					const ang = (i * 137.508 * Math.PI) / 180;
					const rr = Math.sqrt((i + 0.5) / n) * r * 0.9;
					const px = x + Math.cos(ang) * rr;
					const py = y + Math.sin(ang) * rr;
					ctx.beginPath();
					ctx.arc(px, py, 0.7, 0, Math.PI * 2);
					ctx.fill();
				}
				break;
			}
			case 'cluster-globular': {
				const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 1.4);
				halo.addColorStop(0, hexA(tint, 0.6));
				halo.addColorStop(1, hexA(tint, 0));
				ctx.fillStyle = halo;
				ctx.beginPath();
				ctx.arc(x, y, r * 1.4, 0, Math.PI * 2);
				ctx.fill();
				ctx.strokeStyle = hexA(tint, 0.7);
				ctx.lineWidth = 0.7;
				ctx.beginPath();
				ctx.moveTo(x - r * 0.6, y);
				ctx.lineTo(x + r * 0.6, y);
				ctx.moveTo(x, y - r * 0.6);
				ctx.lineTo(x, y + r * 0.6);
				ctx.stroke();
				break;
			}
		}
	}

	function drawStars(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
		ctx.save();
		ctx.beginPath();
		ctx.arc(cx, cy, radius, 0, Math.PI * 2);
		ctx.clip();
		for (const star of BRIGHT_STARS) {
			const hor = raDecToHorizontal(location, when, star.raHours, star.decDeg);
			if (hor.altitudeDeg < 0) continue;
			const p = project(hor.altitudeDeg, hor.azimuthDeg, cx, cy, radius);
			const r = magnitudeToRadius(star.mag);
			const tint = SPECTRAL_TINTS[star.spectral] ?? '#ffffff';

			if (star.mag < 2.0) {
				const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4);
				halo.addColorStop(0, hexA(tint, 0.35));
				halo.addColorStop(1, hexA(tint, 0));
				ctx.fillStyle = halo;
				ctx.beginPath();
				ctx.arc(p.x, p.y, r * 4, 0, Math.PI * 2);
				ctx.fill();
			}

			ctx.fillStyle = tint;
			ctx.beginPath();
			ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
			ctx.fill();

			if (showLabels && star.name && star.mag < 1.6) {
				ctx.fillStyle = 'rgba(230,226,214,0.55)';
				ctx.font = "10px 'JetBrains Mono', monospace";
				ctx.fillText(star.name, p.x + r + 4, p.y - r - 2);
			}

			hitList.push({ x: p.x, y: p.y, radius: Math.max(5, r + 3), obj: fromStar(star) });
		}
		ctx.restore();
	}

	function drawPlanets(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
		ctx.save();
		ctx.beginPath();
		ctx.arc(cx, cy, radius, 0, Math.PI * 2);
		ctx.clip();
		const planets = planetsAt(location, when);
		for (const planet of planets) {
			if (planet.position.altitudeDeg < 0) continue;
			// Show all binocular-visible planets in the planisphere too —
			// keeps the chart consistent with the look-around view.
			if (!planet.binocular) continue;
			const p = project(planet.position.altitudeDeg, planet.position.azimuthDeg, cx, cy, radius);
			const tint = PLANET_TINTS[planet.body] ?? '#fff';
			// Cap the disc — Venus's true Pogson radius is ~15 px, which
			// dwarfs the brightest stars and makes the chart read like a
			// solar-system map. Planets are differentiated by colour + halo
			// rather than size.
			const r = Math.min(3.5, Math.max(2, magnitudeToRadius(planet.magnitude) + 0.6));

			const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4.5);
			halo.addColorStop(0, hexA(tint, 0.45));
			halo.addColorStop(1, hexA(tint, 0));
			ctx.fillStyle = halo;
			ctx.beginPath();
			ctx.arc(p.x, p.y, r * 4.5, 0, Math.PI * 2);
			ctx.fill();

			ctx.fillStyle = tint;
			ctx.beginPath();
			ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
			ctx.fill();

			if (showLabels && planet.nakedEye) {
				ctx.fillStyle = 'rgba(230,226,214,0.7)';
				ctx.font = "10px 'JetBrains Mono', monospace";
				ctx.fillText(planet.body, p.x + r + 4, p.y + 3);
			}

			hitList.push({ x: p.x, y: p.y, radius: Math.max(8, r + 4), obj: fromPlanet(planet) });
		}
		ctx.restore();
	}

	function drawMoon(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
		const mp = moonPosition(location, when);
		if (mp.altitudeDeg < 0) return;
		const ms = moonState(when);
		const p = project(mp.altitudeDeg, mp.azimuthDeg, cx, cy, radius);
		const r = 7;

		ctx.save();
		const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4);
		halo.addColorStop(0, `rgba(255,240,210,${0.25 + 0.35 * ms.illumination})`);
		halo.addColorStop(1, 'rgba(255,240,210,0)');
		ctx.fillStyle = halo;
		ctx.beginPath();
		ctx.arc(p.x, p.y, r * 4, 0, Math.PI * 2);
		ctx.fill();

		ctx.fillStyle = '#2a2a30';
		ctx.beginPath();
		ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
		ctx.fill();

		ctx.fillStyle = `rgba(255,234,196,${0.4 + 0.55 * ms.illumination})`;
		ctx.beginPath();
		ctx.arc(p.x, p.y, r * Math.max(0.35, ms.illumination ** 0.5), 0, Math.PI * 2);
		ctx.fill();

		if (showLabels) {
			ctx.fillStyle = 'rgba(230,226,214,0.7)';
			ctx.font = "10px 'JetBrains Mono', monospace";
			ctx.fillText('Moon', p.x + r + 4, p.y + 3);
		}
		ctx.restore();

		hitList.push({
			x: p.x,
			y: p.y,
			radius: r + 3,
			obj: moonObject(Math.round(ms.illumination * 100), ms.phaseName)
		});
	}

	function drawHorizonRing(
		ctx: CanvasRenderingContext2D,
		cx: number,
		cy: number,
		radius: number
	) {
		ctx.strokeStyle = 'rgba(230,226,214,0.35)';
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.arc(cx, cy, radius, 0, Math.PI * 2);
		ctx.stroke();

		ctx.fillStyle = 'rgba(230,226,214,0.65)';
		ctx.font = "11px 'JetBrains Mono', monospace";
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText('N', cx, cy - radius - 10);
		ctx.fillText('S', cx, cy + radius + 10);
		ctx.fillText('E', cx - radius - 10, cy);
		ctx.fillText('W', cx + radius + 10, cy);
		ctx.textAlign = 'start';
		ctx.textBaseline = 'alphabetic';
	}

	function hitTest(px: number, py: number): SkyObject | null {
		let bestDist = Infinity;
		let best: SkyObject | null = null;
		for (const h of hitList) {
			const dx = h.x - px;
			const dy = h.y - py;
			const d = Math.hypot(dx, dy);
			if (d <= h.radius && d < bestDist) {
				bestDist = d;
				best = h.obj;
			}
		}
		return best;
	}

	function onPointerMove(e: PointerEvent) {
		if (!canvas || !wrapper) return;
		// Hit-list coords are canvas-relative, but the wrapper can be larger
		// than the canvas (we centre it with grid). Read the canvas rect so
		// mouse coords match the rendered geometry.
		const canvasRect = canvas.getBoundingClientRect();
		const wrapRect = wrapper.getBoundingClientRect();
		const x = e.clientX - canvasRect.left;
		const y = e.clientY - canvasRect.top;
		if (x < 0 || y < 0 || x > canvasRect.width || y > canvasRect.height) {
			hovered = null;
			return;
		}
		hovered = hitTest(x, y);
		// Tooltip is positioned in wrapper coordinates, so translate.
		hoverX = e.clientX - wrapRect.left;
		hoverY = e.clientY - wrapRect.top;
	}

	function onPointerLeave() {
		hovered = null;
	}

	function onClick(e: MouseEvent) {
		if (!canvas) return;
		const rect = canvas.getBoundingClientRect();
		const px = e.clientX - rect.left;
		const py = e.clientY - rect.top;
		if (px < 0 || py < 0 || px > rect.width || py > rect.height) return;
		const found = hitTest(px, py);
		if (!found?.wikipediaUrl) return;
		window.open(found.wikipediaUrl, '_blank', 'noopener,noreferrer');
	}

	onMount(() => {
		dpr = window.devicePixelRatio || 1;

		if (!fill || !wrapper) return;
		const ro = new ResizeObserver((entries) => {
			for (const entry of entries) {
				const w = entry.contentRect.width;
				const h = entry.contentRect.height;
				const next = Math.max(180, Math.floor(Math.min(w, h)));
				if (next !== measuredSize) measuredSize = next;
			}
		});
		ro.observe(wrapper);
		return () => ro.disconnect();
	});

	$effect(() => {
		void location;
		void when;
		void effectiveSize;
		void showLabels;
		void showConstellations;
		void showPlanets;
		void showDeepSky;
		void dpr;
		draw();
	});

	const containerSize = $derived({
		width: effectiveSize,
		height: effectiveSize
	});
</script>

<div
	bind:this={wrapper}
	class="wrap"
	class:fill
	style:width={fill ? '100%' : `${size}px`}
	style:height={fill ? '100%' : `${size}px`}
	onpointermove={onPointerMove}
	onpointerleave={onPointerLeave}
	onclick={onClick}
	role="presentation"
>
	<canvas bind:this={canvas} aria-label="All-sky chart" class:has-link={hovered?.wikipediaUrl}
	></canvas>
	<SkyTooltip object={hovered} x={hoverX} y={hoverY} container={containerSize} />
</div>

<style>
	.wrap {
		position: relative;
		display: grid;
		place-items: center;
	}
	.wrap.fill {
		width: 100%;
		height: 100%;
	}
	canvas {
		display: block;
	}
	canvas.has-link {
		cursor: pointer;
	}
</style>
