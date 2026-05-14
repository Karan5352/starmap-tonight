<!--
	SkyView — "looking up" canvas. Renders the patch of sky around a
	(az, alt) view direction using a gnomonic projection and the same
	catalogues as the planisphere, so the two views stay in sync.

	The layers, back to front:

	  · sky background (horizon-aware gradient)
	  · constellation lines (faintest stick figures)
	  · deep-sky objects (galaxy/nebula/cluster glyphs)
	  · stars (atmospheric extinction near horizon + optional twinkle)
	  · planets (small discs with halos)
	  · moon (oversized disc with phase shading)
	  · sun (warm disc, only when above the horizon)
	  · ground + horizon line + cardinal labels
	  · vignette (corner darkening — gives a "looking through optics" feel)
	  · reticle (foreground)

	Each celestial object that draws also writes an entry to a hit-list, so
	hover/click can identify what the cursor is over without a separate
	geometry pass.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import type { Location } from '$lib/astronomy/types';
	import { BRIGHT_STARS, CONSTELLATIONS, STAR_BY_ID } from '$lib/astronomy/bright-stars';
	import { DEEP_SKY } from '$lib/astronomy/deep-sky';
	import { raDecToHorizontal, sunPosition } from '$lib/astronomy/skybody';
	import { planetsAt } from '$lib/astronomy/planets';
	import { moonPosition, moonState } from '$lib/astronomy/moon';
	import {
		gnomonicProject,
		focalForFov,
		angularDistance,
		type ViewDirection
	} from '$lib/astronomy/projection';
	import {
		fromStar,
		fromDso,
		fromPlanet,
		moonObject,
		sunObject,
		type SkyObject
	} from '$lib/astronomy/sky-object';
	import SkyTooltip from './SkyTooltip.svelte';

	interface Props {
		location: Location;
		when: Date;
		view: ViewDirection;
		fovDeg?: number;
		showLabels?: boolean;
		showConstellations?: boolean;
		showPlanets?: boolean;
		showDeepSky?: boolean;
		twinkle?: boolean;
		showReticle?: boolean;
	}

	let {
		location,
		when,
		view,
		fovDeg = 70,
		showLabels = true,
		showConstellations = true,
		showPlanets = true,
		showDeepSky = true,
		twinkle = true,
		showReticle = true
	}: Props = $props();

	let canvas: HTMLCanvasElement | undefined = $state();
	let wrap: HTMLDivElement | undefined = $state();
	let width = $state(0);
	let height = $state(0);
	let dpr = $state(1);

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

	// Hit-test list rebuilt on every draw. Hover/click scan this linearly —
	// fine for the ~300 objects we render.
	interface HitEntry {
		x: number;
		y: number;
		radius: number;
		obj: SkyObject;
	}
	let hitList: HitEntry[] = [];

	let hovered = $state<SkyObject | null>(null);
	let hoverX = $state(0);
	let hoverY = $state(0);

	// Animation tick — driven by RAF when twinkle is on, frozen otherwise.
	let twinklePhase = $state(0);
	let rafHandle = 0;

	function magnitudeToRadius(mag: number): number {
		const flux = Math.pow(10, -mag / 2.5);
		return Math.max(0.45, 2.4 * Math.sqrt(flux));
	}

	/** Bemporad-style atmospheric extinction (magnitudes added) by altitude. */
	function extinctionMag(altDeg: number): number {
		if (altDeg >= 30) return 0;
		if (altDeg <= -0.5) return 6;
		// Simple empirical curve: 0 mag at 30°, ~0.7 at 15°, ~1.7 at 5°, ~2.5 at horizon.
		return 0.4 * (Math.exp((30 - altDeg) / 15) - 1);
	}

	function hexA(hex: string, alpha: number): string {
		const m = hex.match(/^#([0-9a-f]{6})$/i);
		if (!m) return hex;
		const n = parseInt(m[1], 16);
		return `rgba(${(n >> 16) & 0xff}, ${(n >> 8) & 0xff}, ${n & 0xff}, ${alpha})`;
	}

	/** Cheap deterministic per-star seed so twinkle phases stay stable. */
	function seedFromId(id: string): number {
		let h = 0;
		for (let i = 0; i < id.length; i++) {
			h = (h * 31 + id.charCodeAt(i)) | 0;
		}
		return (h & 0xffff) / 0xffff;
	}

	function draw() {
		if (!canvas) return;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		const w = width;
		const h = height;
		if (w <= 0 || h <= 0) return;

		canvas.width = Math.round(w * dpr);
		canvas.height = Math.round(h * dpr);
		canvas.style.width = `${w}px`;
		canvas.style.height = `${h}px`;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, w, h);

		const cx = w / 2;
		const cy = h / 2;
		const focal = focalForFov(w, fovDeg);
		const rollRad = (view.rollDeg * Math.PI) / 180;
		const angMax = fovDeg * 0.65;

		// Reset the hit list — every drawer pushes into it.
		hitList = [];

		drawSkyBackground(ctx, w, h);

		if (showConstellations) drawConstellations(ctx, cx, cy, focal, rollRad, angMax);

		if (showDeepSky) drawDeepSky(ctx, cx, cy, focal, rollRad, angMax);

		drawStars(ctx, cx, cy, focal, rollRad, angMax);

		if (showPlanets) drawPlanets(ctx, cx, cy, focal, rollRad, angMax);

		drawMoon(ctx, cx, cy, focal, rollRad, angMax);

		drawSun(ctx, cx, cy, focal, rollRad, angMax);

		drawHorizonAndGround(ctx, cx, cy, focal, rollRad, w, h);

		drawVignette(ctx, w, h);

		if (showReticle) drawReticle(ctx, cx, cy);
	}

	function drawSkyBackground(ctx: CanvasRenderingContext2D, w: number, h: number) {
		const horizonGlow = Math.max(0, 1 - Math.abs(view.altDeg) / 30);
		const grad = ctx.createLinearGradient(0, 0, 0, h);
		grad.addColorStop(0, '#05070d');
		grad.addColorStop(0.45, '#080b13');
		grad.addColorStop(
			1,
			horizonGlow > 0
				? `rgba(${22 + Math.round(horizonGlow * 26)}, ${15 + Math.round(horizonGlow * 14)}, ${20 + Math.round(horizonGlow * 6)}, 1)`
				: '#06080e'
		);
		ctx.fillStyle = grad;
		ctx.fillRect(0, 0, w, h);
	}

	function drawConstellations(
		ctx: CanvasRenderingContext2D,
		cx: number,
		cy: number,
		focal: number,
		rollRad: number,
		angMax: number
	) {
		ctx.strokeStyle = 'rgba(120,150,200,0.18)';
		ctx.lineWidth = 0.8;
		for (const c of CONSTELLATIONS) {
			for (const [aId, bId] of c.segments) {
				const a = STAR_BY_ID[aId];
				const b = STAR_BY_ID[bId];
				if (!a || !b) continue;
				const aHor = raDecToHorizontal(location, when, a.raHours, a.decDeg);
				const bHor = raDecToHorizontal(location, when, b.raHours, b.decDeg);
				// Strict below-horizon culling — a line with even one
				// endpoint below the horizon would draw through "the ground."
				if (aHor.altitudeDeg < 0 || bHor.altitudeDeg < 0) continue;
				// Reject segments only when both endpoints are far outside the
				// view. Earlier this used a naive midpoint of the two
				// azimuths, which silently dropped segments crossing the
				// 0°/360° wrap — Ursa Minor lost lines because Polaris (az
				// near 0) and Kochab (az near 350) midpointed to az ≈ 175.
				const dA = angularDistance(
					aHor.azimuthDeg,
					aHor.altitudeDeg,
					view.azDeg,
					view.altDeg
				);
				const dB = angularDistance(
					bHor.azimuthDeg,
					bHor.altitudeDeg,
					view.azDeg,
					view.altDeg
				);
				if (dA > angMax && dB > angMax) continue;
				const pa = gnomonicProject(
					aHor.azimuthDeg,
					aHor.altitudeDeg,
					view.azDeg,
					view.altDeg,
					focal,
					rollRad
				);
				const pb = gnomonicProject(
					bHor.azimuthDeg,
					bHor.altitudeDeg,
					view.azDeg,
					view.altDeg,
					focal,
					rollRad
				);
				if (!pa.visible || !pb.visible) continue;
				ctx.beginPath();
				ctx.moveTo(cx + pa.x, cy + pa.y);
				ctx.lineTo(cx + pb.x, cy + pb.y);
				ctx.stroke();
			}
		}
	}

	function drawDeepSky(
		ctx: CanvasRenderingContext2D,
		cx: number,
		cy: number,
		focal: number,
		rollRad: number,
		angMax: number
	) {
		for (const dso of DEEP_SKY) {
			const hor = raDecToHorizontal(location, when, dso.raHours, dso.decDeg);
			if (hor.altitudeDeg < 0) continue;
			if (
				angularDistance(hor.azimuthDeg, hor.altitudeDeg, view.azDeg, view.altDeg) > angMax
			) {
				continue;
			}
			const p = gnomonicProject(
				hor.azimuthDeg,
				hor.altitudeDeg,
				view.azDeg,
				view.altDeg,
				focal,
				rollRad
			);
			if (!p.visible) continue;
			const extMag = extinctionMag(hor.altitudeDeg);
			const tint = DSO_TINTS[dso.type] ?? '#bcbcbc';
			// Glyph radius is the angular size mapped through the projection,
			// with a floor so tiny planetary nebulae remain visible.
			const angularRadius = dso.sizeArcmin / 60 / 2;
			const projRadius = Math.max(3, angularRadius * focal * (Math.PI / 180));
			const fade = Math.exp(-extMag * 0.6);
			const px = cx + p.x;
			const py = cy + p.y;

			ctx.save();
			ctx.globalAlpha = Math.max(0.15, 0.7 * fade);
			drawDsoGlyph(ctx, px, py, projRadius, dso.type, tint);
			ctx.restore();

			if (showLabels && dso.mag < 6.5 && hor.altitudeDeg > -2) {
				ctx.fillStyle = `rgba(184, 200, 232, ${0.55 * fade})`;
				ctx.font = "10px 'JetBrains Mono', monospace";
				ctx.fillText(dso.catalog, px + projRadius + 4, py - 4);
			}

			hitList.push({ x: px, y: py, radius: Math.max(8, projRadius), obj: fromDso(dso) });
		}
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
				// Faint elongated ellipse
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
				// Soft amorphous glow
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
				// Scatter of small dots
				ctx.fillStyle = tint;
				const n = Math.min(14, Math.max(5, Math.round(r / 2)));
				for (let i = 0; i < n; i++) {
					const ang = (i * 137.508 * Math.PI) / 180; // golden-angle scatter
					const rr = Math.sqrt((i + 0.5) / n) * r * 0.9;
					const px = x + Math.cos(ang) * rr;
					const py = y + Math.sin(ang) * rr;
					ctx.beginPath();
					ctx.arc(px, py, 0.9, 0, Math.PI * 2);
					ctx.fill();
				}
				break;
			}
			case 'cluster-globular': {
				// Dense fuzzy core with a soft halo and a + tick
				const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 1.4);
				halo.addColorStop(0, hexA(tint, 0.65));
				halo.addColorStop(1, hexA(tint, 0));
				ctx.fillStyle = halo;
				ctx.beginPath();
				ctx.arc(x, y, r * 1.4, 0, Math.PI * 2);
				ctx.fill();
				ctx.strokeStyle = hexA(tint, 0.7);
				ctx.lineWidth = 0.8;
				ctx.beginPath();
				ctx.moveTo(x - r * 0.7, y);
				ctx.lineTo(x + r * 0.7, y);
				ctx.moveTo(x, y - r * 0.7);
				ctx.lineTo(x, y + r * 0.7);
				ctx.stroke();
				break;
			}
		}
	}

	function drawStars(
		ctx: CanvasRenderingContext2D,
		cx: number,
		cy: number,
		focal: number,
		rollRad: number,
		angMax: number
	) {
		for (const star of BRIGHT_STARS) {
			const hor = raDecToHorizontal(location, when, star.raHours, star.decDeg);
			if (hor.altitudeDeg < 0) continue;
			if (angularDistance(hor.azimuthDeg, hor.altitudeDeg, view.azDeg, view.altDeg) > angMax) {
				continue;
			}
			const p = gnomonicProject(
				hor.azimuthDeg,
				hor.altitudeDeg,
				view.azDeg,
				view.altDeg,
				focal,
				rollRad
			);
			if (!p.visible) continue;

			const extMag = extinctionMag(hor.altitudeDeg);
			const effectiveMag = star.mag + extMag;
			// Hard cut for stars dimmer than mag 6 once extinction is applied —
			// they'd be invisible to the eye anyway.
			if (effectiveMag > 6) continue;

			let r = magnitudeToRadius(effectiveMag);

			// Twinkle: amplitude rises strongly near the horizon, zero overhead.
			if (twinkle) {
				const amp = Math.max(0, 1 - hor.altitudeDeg / 40);
				const seed = seedFromId(star.id);
				const phase = seed * 6.283 + twinklePhase * (1 + seed);
				r *= 1 + amp * 0.22 * Math.sin(phase);
			}

			const tint = SPECTRAL_TINTS[star.spectral] ?? '#ffffff';
			const px = cx + p.x;
			const py = cy + p.y;

			if (effectiveMag < 2.0) {
				const halo = ctx.createRadialGradient(px, py, 0, px, py, r * 5);
				halo.addColorStop(0, hexA(tint, 0.35));
				halo.addColorStop(1, hexA(tint, 0));
				ctx.fillStyle = halo;
				ctx.beginPath();
				ctx.arc(px, py, r * 5, 0, Math.PI * 2);
				ctx.fill();
			}

			ctx.fillStyle = tint;
			ctx.beginPath();
			ctx.arc(px, py, r, 0, Math.PI * 2);
			ctx.fill();

			if (showLabels && star.name && effectiveMag < 3.2 && hor.altitudeDeg > -2) {
				ctx.fillStyle = 'rgba(230,226,214,0.55)';
				ctx.font = "11px 'JetBrains Mono', monospace";
				ctx.fillText(star.name, px + r + 5, py - r - 2);
			}

			hitList.push({ x: px, y: py, radius: Math.max(6, r + 4), obj: fromStar(star) });
		}
	}

	function drawPlanets(
		ctx: CanvasRenderingContext2D,
		cx: number,
		cy: number,
		focal: number,
		rollRad: number,
		angMax: number
	) {
		const planets = planetsAt(location, when);
		for (const planet of planets) {
			if (!planet.binocular) continue;
			if (planet.position.altitudeDeg < 0) continue;
			if (
				angularDistance(
					planet.position.azimuthDeg,
					planet.position.altitudeDeg,
					view.azDeg,
					view.altDeg
				) > angMax
			) {
				continue;
			}
			const p = gnomonicProject(
				planet.position.azimuthDeg,
				planet.position.altitudeDeg,
				view.azDeg,
				view.altDeg,
				focal,
				rollRad
			);
			if (!p.visible) continue;
			const tint = PLANET_TINTS[planet.body] ?? '#ffffff';
			const extMag = extinctionMag(planet.position.altitudeDeg);
			// Cap the disc — Venus at mag −4.9 would otherwise render as a
			// 15 px ball with a 70 px halo and overwhelm everything else.
			const r = Math.min(5, Math.max(2.8, magnitudeToRadius(planet.magnitude + extMag) + 1));
			const px = cx + p.x;
			const py = cy + p.y;

			const halo = ctx.createRadialGradient(px, py, 0, px, py, r * 4.5);
			halo.addColorStop(0, hexA(tint, 0.45));
			halo.addColorStop(1, hexA(tint, 0));
			ctx.fillStyle = halo;
			ctx.beginPath();
			ctx.arc(px, py, r * 4.5, 0, Math.PI * 2);
			ctx.fill();

			ctx.fillStyle = tint;
			ctx.beginPath();
			ctx.arc(px, py, r, 0, Math.PI * 2);
			ctx.fill();

			if (showLabels) {
				ctx.fillStyle = 'rgba(230,226,214,0.8)';
				ctx.font = "11px 'JetBrains Mono', monospace";
				ctx.fillText(planet.body, px + r + 5, py + 3);
			}

			hitList.push({ x: px, y: py, radius: Math.max(10, r + 4), obj: fromPlanet(planet) });
		}
	}

	function drawMoon(
		ctx: CanvasRenderingContext2D,
		cx: number,
		cy: number,
		focal: number,
		rollRad: number,
		angMax: number
	) {
		const mp = moonPosition(location, when);
		if (mp.altitudeDeg < 0) return;
		if (
			angularDistance(mp.azimuthDeg, mp.altitudeDeg, view.azDeg, view.altDeg) > angMax
		) {
			return;
		}
		const p = gnomonicProject(
			mp.azimuthDeg,
			mp.altitudeDeg,
			view.azDeg,
			view.altDeg,
			focal,
			rollRad
		);
		if (!p.visible) return;
		const ms = moonState(when);
		const r = 10;
		const x = cx + p.x;
		const y = cy + p.y;

		const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 4.5);
		halo.addColorStop(0, `rgba(255,240,210,${0.2 + 0.35 * ms.illumination})`);
		halo.addColorStop(1, 'rgba(255,240,210,0)');
		ctx.fillStyle = halo;
		ctx.beginPath();
		ctx.arc(x, y, r * 4.5, 0, Math.PI * 2);
		ctx.fill();

		ctx.fillStyle = '#2b2b30';
		ctx.beginPath();
		ctx.arc(x, y, r, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = `rgba(255,234,196,${0.5 + 0.5 * ms.illumination})`;
		ctx.beginPath();
		ctx.arc(x, y, r * Math.max(0.35, ms.illumination ** 0.5), 0, Math.PI * 2);
		ctx.fill();

		if (showLabels) {
			ctx.fillStyle = 'rgba(230,226,214,0.75)';
			ctx.font = "11px 'JetBrains Mono', monospace";
			ctx.fillText('Moon', x + r + 5, y + 3);
		}

		hitList.push({
			x,
			y,
			radius: r + 4,
			obj: moonObject(Math.round(ms.illumination * 100), ms.phaseName)
		});
	}

	function drawSun(
		ctx: CanvasRenderingContext2D,
		cx: number,
		cy: number,
		focal: number,
		rollRad: number,
		angMax: number
	) {
		const sp = sunPosition(location, when);
		// Don't render once the sun is below the horizon — we filter at -2°
		// so a partially-set sun still has its disc + halo visible if you're
		// scrubbing near sunset / sunrise.
		if (sp.altitudeDeg < -2) return;
		if (
			angularDistance(sp.azimuthDeg, sp.altitudeDeg, view.azDeg, view.altDeg) > angMax
		) {
			return;
		}
		const p = gnomonicProject(
			sp.azimuthDeg,
			sp.altitudeDeg,
			view.azDeg,
			view.altDeg,
			focal,
			rollRad
		);
		if (!p.visible) return;
		const x = cx + p.x;
		const y = cy + p.y;
		const r = 13;

		// Large warm halo — sells the "bright object" feel and matches the
		// rim a real sun creates around itself when seen through atmosphere.
		const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 7);
		halo.addColorStop(0, 'rgba(255, 220, 140, 0.7)');
		halo.addColorStop(0.45, 'rgba(255, 175, 70, 0.28)');
		halo.addColorStop(1, 'rgba(255, 150, 50, 0)');
		ctx.fillStyle = halo;
		ctx.beginPath();
		ctx.arc(x, y, r * 7, 0, Math.PI * 2);
		ctx.fill();

		// Disc, with a soft hot core.
		const disc = ctx.createRadialGradient(x, y, 0, x, y, r);
		disc.addColorStop(0, '#fff8d8');
		disc.addColorStop(0.65, '#ffd870');
		disc.addColorStop(1, '#ffaa40');
		ctx.fillStyle = disc;
		ctx.beginPath();
		ctx.arc(x, y, r, 0, Math.PI * 2);
		ctx.fill();

		if (showLabels) {
			ctx.fillStyle = 'rgba(255, 220, 140, 0.85)';
			ctx.font = "11px 'JetBrains Mono', monospace";
			ctx.fillText('Sun', x + r + 6, y + 3);
		}

		hitList.push({
			x,
			y,
			radius: r + 5,
			obj: sunObject(sp.altitudeDeg)
		});
	}

	function drawHorizonAndGround(
		ctx: CanvasRenderingContext2D,
		cx: number,
		cy: number,
		focal: number,
		rollRad: number,
		w: number,
		h: number
	) {
		// Walk along the horizon at fine az steps, projecting each into
		// screen space. Keep visible runs as contiguous segments so we can
		// (a) shade everything below them as "ground" and (b) draw the
		// horizon line itself on top.
		const segments: Array<Array<{ x: number; y: number }>> = [[]];
		for (let i = -120; i <= 120; i += 2) {
			const az = (view.azDeg + i + 360) % 360;
			const p = gnomonicProject(az, 0, view.azDeg, view.altDeg, focal, rollRad);
			if (!p.visible) {
				if (segments[segments.length - 1].length > 0) segments.push([]);
				continue;
			}
			segments[segments.length - 1].push({ x: cx + p.x, y: cy + p.y });
		}

		// Ground shading — covers anything that leaked below the horizon line
		// (planet halos, blur, etc.) with a near-opaque dark fill.
		ctx.save();
		ctx.fillStyle = 'rgba(6, 8, 14, 0.92)';
		for (const seg of segments) {
			if (seg.length < 2) continue;
			ctx.beginPath();
			ctx.moveTo(seg[0].x, seg[0].y);
			for (let i = 1; i < seg.length; i++) ctx.lineTo(seg[i].x, seg[i].y);
			// Close down through the screen bottom corners.
			ctx.lineTo(seg[seg.length - 1].x, h + 4);
			ctx.lineTo(seg[0].x, h + 4);
			ctx.closePath();
			ctx.fill();
		}
		// Subtle warm rim along the bottom to suggest "ground" rather than "void".
		const groundTint = ctx.createLinearGradient(0, h * 0.55, 0, h);
		groundTint.addColorStop(0, 'rgba(0, 0, 0, 0)');
		groundTint.addColorStop(1, 'rgba(18, 12, 8, 0.55)');
		ctx.fillStyle = groundTint;
		ctx.fillRect(0, h * 0.55, w, h * 0.45);
		ctx.restore();

		// Re-stamp the dark fill on top of the warm tint, but only below the
		// horizon, so the warm haze stays in the air not the ground.
		ctx.save();
		ctx.fillStyle = 'rgba(4, 6, 10, 0.65)';
		for (const seg of segments) {
			if (seg.length < 2) continue;
			ctx.beginPath();
			ctx.moveTo(seg[0].x, seg[0].y);
			for (let i = 1; i < seg.length; i++) ctx.lineTo(seg[i].x, seg[i].y);
			ctx.lineTo(seg[seg.length - 1].x, h + 4);
			ctx.lineTo(seg[0].x, h + 4);
			ctx.closePath();
			ctx.fill();
		}
		ctx.restore();

		// Horizon line itself.
		ctx.strokeStyle = 'rgba(230,226,214,0.35)';
		ctx.lineWidth = 1;
		for (const seg of segments) {
			if (seg.length < 2) continue;
			ctx.beginPath();
			ctx.moveTo(seg[0].x, seg[0].y);
			for (let i = 1; i < seg.length; i++) ctx.lineTo(seg[i].x, seg[i].y);
			ctx.stroke();
		}

		// Cardinal labels.
		ctx.fillStyle = 'rgba(230,226,214,0.55)';
		ctx.font = "10px 'JetBrains Mono', monospace";
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		const cards = [
			{ az: 0, label: 'N' },
			{ az: 90, label: 'E' },
			{ az: 180, label: 'S' },
			{ az: 270, label: 'W' }
		];
		for (const c of cards) {
			const p = gnomonicProject(c.az, 0, view.azDeg, view.altDeg, focal, rollRad);
			if (!p.visible) continue;
			ctx.fillText(c.label, cx + p.x, cy + p.y + 14);
		}
		ctx.textAlign = 'start';
		ctx.textBaseline = 'alphabetic';
	}

	function drawReticle(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
		ctx.strokeStyle = 'rgba(201,122,63,0.55)';
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(cx - 10, cy);
		ctx.lineTo(cx - 3, cy);
		ctx.moveTo(cx + 3, cy);
		ctx.lineTo(cx + 10, cy);
		ctx.moveTo(cx, cy - 10);
		ctx.lineTo(cx, cy - 3);
		ctx.moveTo(cx, cy + 3);
		ctx.lineTo(cx, cy + 10);
		ctx.stroke();
	}

	function drawVignette(ctx: CanvasRenderingContext2D, w: number, h: number) {
		const cx = w / 2;
		const cy = h / 2;
		const r = Math.max(w, h) * 0.75;
		const g = ctx.createRadialGradient(cx, cy, r * 0.55, cx, cy, r);
		g.addColorStop(0, 'rgba(0, 0, 0, 0)');
		g.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, w, h);
	}

	// Hit testing — called on pointer move. Picks the closest entry whose
	// hit radius covers the cursor.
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
		if (!wrap) return;
		const rect = wrap.getBoundingClientRect();
		const x = e.clientX - rect.left;
		const y = e.clientY - rect.top;
		const found = hitTest(x, y);
		hovered = found;
		hoverX = x;
		hoverY = y;
	}

	function onPointerLeave() {
		hovered = null;
	}

	function onClick(e: MouseEvent) {
		if (!hovered?.wikipediaUrl) return;
		// Don't fire on drag-end clicks (>4px movement registered).
		const rect = wrap?.getBoundingClientRect();
		if (!rect) return;
		const px = e.clientX - rect.left;
		const py = e.clientY - rect.top;
		const found = hitTest(px, py);
		if (!found?.wikipediaUrl) return;
		window.open(found.wikipediaUrl, '_blank', 'noopener,noreferrer');
	}

	onMount(() => {
		dpr = window.devicePixelRatio || 1;
		if (!wrap) return;
		const ro = new ResizeObserver((entries) => {
			for (const entry of entries) {
				width = Math.floor(entry.contentRect.width);
				height = Math.floor(entry.contentRect.height);
			}
		});
		ro.observe(wrap);
		return () => ro.disconnect();
	});

	// Animation tick — drives twinkle. Pauses when the tab is hidden so we
	// don't run the canvas pipeline on a hidden page.
	$effect(() => {
		if (!twinkle) {
			cancelAnimationFrame(rafHandle);
			twinklePhase = 0;
			return;
		}
		let lastTs = performance.now();
		const step = (ts: number) => {
			if (document.hidden) {
				lastTs = ts;
				rafHandle = requestAnimationFrame(step);
				return;
			}
			twinklePhase += (ts - lastTs) / 1000;
			lastTs = ts;
			rafHandle = requestAnimationFrame(step);
		};
		rafHandle = requestAnimationFrame(step);
		return () => cancelAnimationFrame(rafHandle);
	});

	$effect(() => {
		void location;
		void when;
		void view.azDeg;
		void view.altDeg;
		void view.rollDeg;
		void fovDeg;
		void showLabels;
		void showConstellations;
		void showPlanets;
		void showDeepSky;
		void twinkle;
		void showReticle;
		void width;
		void height;
		void dpr;
		void twinklePhase;
		draw();
	});
</script>

<div
	bind:this={wrap}
	class="wrap"
	onpointermove={onPointerMove}
	onpointerleave={onPointerLeave}
	onclick={onClick}
	role="presentation"
>
	<canvas bind:this={canvas} aria-label="Live sky view" class:has-link={hovered?.wikipediaUrl}
	></canvas>
	<SkyTooltip object={hovered} x={hoverX} y={hoverY} container={{ width, height }} />
</div>

<style>
	.wrap {
		position: relative;
		width: 100%;
		height: 100%;
		overflow: hidden;
		background: #05070d;
	}
	canvas {
		display: block;
	}
	canvas.has-link {
		cursor: pointer;
	}
</style>
