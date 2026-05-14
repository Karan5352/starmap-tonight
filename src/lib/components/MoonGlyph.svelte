<!--
	MoonGlyph — an SVG moon disc with a proper terminator curve.

	The terminator (the day/night line on the moon) appears on the disc as an
	ellipse, not a straight line. We construct it from the ecliptic phase
	angle: the ellipse's half-width is R·|cos(phase)|, and we flip the limb
	arc to mirror the lit side for waning phases.
-->
<script lang="ts">
	import { moonState } from '$lib/astronomy/moon';

	interface Props {
		when: Date;
		size?: number;
		label?: boolean;
	}

	let { when, size = 96, label = true }: Props = $props();

	const moon = $derived(moonState(when));

	function pathFor(phaseDeg: number, R: number): string {
		const waxing = phaseDeg < 180;
		// Normalize to a 0..180 "lit half-cycle" angle.
		const p = waxing ? phaseDeg : 360 - phaseDeg;
		const pRad = (p * Math.PI) / 180;
		const rx = Math.abs(R * Math.cos(pRad));
		// `sweep` flips the bulge direction: crescent (p<90) vs gibbous (p>90).
		const sweep = p < 90 ? 0 : 1;
		// Limb arc flag flips between waxing (right-lit) and waning (left-lit).
		const limb = waxing ? 1 : 0;
		return `M 0 ${-R} A ${R} ${R} 0 0 ${limb} 0 ${R} A ${rx} ${R} 0 0 ${sweep} 0 ${-R} Z`;
	}

	const R = $derived(size / 2 - 2);
	const lit = $derived(pathFor(moon.phaseDeg, R));
</script>

<figure class="moonglyph" style:--moon-size="{size}px">
	<svg
		viewBox="{-size / 2} {-size / 2} {size} {size}"
		width={size}
		height={size}
		role="img"
		aria-label="Moon at {moon.phaseName}, {Math.round(moon.illumination * 100)}% illuminated"
	>
		<defs>
			<radialGradient id="moonShadow" cx="0.5" cy="0.5" r="0.5">
				<stop offset="0%" stop-color="#1a1d24" />
				<stop offset="80%" stop-color="#0c0e13" />
				<stop offset="100%" stop-color="#06080c" />
			</radialGradient>
			<radialGradient id="moonLit" cx="0.35" cy="0.35" r="0.7">
				<stop offset="0%" stop-color="#fff4d8" />
				<stop offset="70%" stop-color="#e9d6a3" />
				<stop offset="100%" stop-color="#a08868" />
			</radialGradient>
		</defs>
		<circle cx="0" cy="0" r={R} fill="url(#moonShadow)" />
		<path d={lit} fill="url(#moonLit)" />
		<circle cx="0" cy="0" r={R} fill="none" stroke="rgba(230,226,214,0.18)" stroke-width="0.5" />
	</svg>
	{#if label}
		<figcaption>
			<span class="phase">{moon.phaseName}</span>
			<span class="illum mono">{Math.round(moon.illumination * 100)}%</span>
		</figcaption>
	{/if}
</figure>

<style>
	.moonglyph {
		margin: 0;
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		gap: 0.4rem;
	}
	figcaption {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.1rem;
	}
	.phase {
		font-family: var(--mono);
		font-size: 0.72rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--bone-dim);
	}
	.illum {
		font-size: 0.85rem;
		color: var(--bone);
	}
</style>
