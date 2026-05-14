<!--
	ScoreDial — the headline. A big number and a one-sentence verdict, plus
	the named deductions stacked beneath so the score reads as a calculation
	rather than a vibes-check.
-->
<script lang="ts">
	import type { TonightScore } from '$lib/score/tonight-score';

	interface Props {
		score: TonightScore;
		size?: number;
	}

	let { score, size = 220 }: Props = $props();

	const tierLabel: Record<TonightScore['tier'], string> = {
		excellent: 'Excellent',
		good: 'Good',
		fair: 'Fair',
		poor: 'Poor',
		'forget-it': 'Forget it'
	};

	const tierColor: Record<TonightScore['tier'], string> = {
		excellent: 'var(--moss)',
		good: 'var(--cyan)',
		fair: 'var(--ember)',
		poor: 'var(--rose)',
		'forget-it': 'var(--rule-strong)'
	};

	const stroke = 6;
	const R = $derived(size / 2 - stroke);
	const C = $derived(2 * Math.PI * R);
	const filled = $derived((score.score / 100) * C);
</script>

<section class="dial">
	<div class="ring" style:--size="{size}px">
		<svg viewBox="{-size / 2} {-size / 2} {size} {size}" width={size} height={size} aria-hidden="true">
			<circle cx="0" cy="0" r={R} fill="none" stroke="var(--rule)" stroke-width={stroke} />
			<circle
				cx="0"
				cy="0"
				r={R}
				fill="none"
				stroke={tierColor[score.tier]}
				stroke-width={stroke}
				stroke-linecap="butt"
				stroke-dasharray="{filled} {C}"
				transform="rotate(-90)"
			/>
		</svg>
		<div class="value">
			<span class="num mono">{score.score}</span>
			<span class="kicker">{tierLabel[score.tier]}</span>
		</div>
	</div>

	<div class="readout">
		<p class="summary">{score.summary}</p>
		{#if score.reasons.length}
			<ul class="reasons">
				{#each score.reasons as r}
					<li>
						<span class="dot" aria-hidden="true"></span>
						<span class="label">{r.label}</span>
						<span class="delta mono">{r.delta}</span>
						{#if r.detail}<span class="detail dim">{r.detail}</span>{/if}
					</li>
				{/each}
			</ul>
		{:else}
			<p class="reading"><b>No deductions</b> — every input is in its sweet spot.</p>
		{/if}
	</div>
</section>

<style>
	.dial {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: clamp(1rem, 3vw, 2rem);
		align-items: start;
	}
	.ring {
		position: relative;
		width: var(--size);
		height: var(--size);
	}
	.value {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.2rem;
	}
	.num {
		font-size: clamp(2.6rem, 6vw, 3.6rem);
		font-weight: 500;
		line-height: 1;
		color: var(--bone);
	}

	.summary {
		font-size: 1.05rem;
		line-height: 1.4;
		color: var(--bone);
		margin-bottom: 1rem;
	}
	.reasons {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: 0.4rem;
	}
	.reasons li {
		display: grid;
		grid-template-columns: auto 1fr auto;
		grid-template-rows: auto auto;
		column-gap: 0.6rem;
		row-gap: 0.1rem;
		align-items: baseline;
	}
	.dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--rule-strong);
		grid-row: 1;
		margin-top: 0.45rem;
	}
	.label {
		color: var(--bone);
		grid-row: 1;
	}
	.delta {
		color: var(--rose);
		font-size: 0.9rem;
		grid-row: 1;
	}
	.detail {
		grid-column: 2 / -1;
		grid-row: 2;
		font-size: 0.85rem;
		font-family: var(--serif);
	}

	@media (max-width: 640px) {
		.dial {
			grid-template-columns: 1fr;
		}
	}
</style>
