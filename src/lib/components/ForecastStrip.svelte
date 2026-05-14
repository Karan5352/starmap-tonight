<!--
	ForecastStrip — a row of small cards, one per upcoming night. Each card
	shows the night's score, weather summary, and a tiny sparkline of cloud
	cover during the dark window so you can see *when* it's cloudy, not just
	the average.
-->
<script lang="ts">
	import type { TonightScore } from '$lib/score/tonight-score';
	import type { DarkWindow } from '$lib/astronomy/types';
	import type { WeatherForecast } from '$lib/weather/open-meteo';
	import { averageOver } from '$lib/weather/open-meteo';

	export interface NightSummary {
		date: Date;
		dark: DarkWindow;
		score: TonightScore;
	}

	interface Props {
		nights: NightSummary[];
		weather: WeatherForecast | null;
		selectedDate: Date;
		onSelect?: (date: Date) => void;
	}

	let { nights, weather, selectedDate, onSelect }: Props = $props();

	function dayLabel(d: Date, idx: number): string {
		if (idx === 0) return 'Tonight';
		if (idx === 1) return 'Tomorrow';
		return d.toLocaleDateString(undefined, { weekday: 'short' });
	}

	function dateLabel(d: Date): string {
		return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
	}

	function isSelected(a: Date, b: Date): boolean {
		return a.toDateString() === b.toDateString();
	}

	function cloudSparkline(night: NightSummary): number[] {
		// Sample cloud cover at 6 evenly spaced points across the dark window
		// so the strip shows when, not just how much.
		if (!weather || !night.dark.start || !night.dark.end) return [];
		const start = night.dark.start.getTime();
		const end = night.dark.end.getTime();
		const samples: number[] = [];
		const N = 6;
		for (let i = 0; i < N; i++) {
			const t = start + ((i + 0.5) / N) * (end - start);
			const span = (end - start) / N;
			const v = averageOver(
				weather,
				(h) => h.cloudCoverPct,
				new Date(t - span / 2),
				new Date(t + span / 2)
			);
			samples.push(v ?? 0);
		}
		return samples;
	}

	function tierColor(t: TonightScore['tier']): string {
		switch (t) {
			case 'excellent':
				return 'var(--moss)';
			case 'good':
				return 'var(--cyan)';
			case 'fair':
				return 'var(--ember)';
			case 'poor':
				return 'var(--rose)';
			default:
				return 'var(--rule-strong)';
		}
	}
</script>

<ol class="strip" role="list">
	{#each nights as night, i (night.date.toISOString())}
		{@const samples = cloudSparkline(night)}
		{@const selected = isSelected(night.date, selectedDate)}
		<li>
			<button
				type="button"
				class="card"
				class:selected
				onclick={() => onSelect?.(night.date)}
				aria-pressed={selected}
			>
				<header>
					<span class="day">{dayLabel(night.date, i)}</span>
					<span class="date dim">{dateLabel(night.date)}</span>
				</header>
				<div class="score mono" style:color={tierColor(night.score.tier)}>
					{night.score.score}
				</div>
				<svg class="spark" viewBox="0 0 60 18" preserveAspectRatio="none" aria-hidden="true">
					<polyline
						points={samples
							.map((v, idx) => {
								const x = (idx / Math.max(1, samples.length - 1)) * 60;
								const y = 18 - (v / 100) * 18;
								return `${x},${y}`;
							})
							.join(' ')}
						fill="none"
						stroke="var(--bone-faint)"
						stroke-width="1"
					/>
				</svg>
				<footer class="reading">
					<span>
						{night.dark.hours > 0 ? night.dark.hours.toFixed(1) + 'h dark' : 'no dark'}
					</span>
					<span>
						{night.score.inputs.avgCloudPct != null
							? Math.round(night.score.inputs.avgCloudPct) + '% cloud'
							: '—'}
					</span>
				</footer>
			</button>
		</li>
	{/each}
</ol>

<style>
	.strip {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
		gap: 0.6rem;
		list-style: none;
		padding: 0;
		margin: 0;
	}
	.card {
		display: grid;
		gap: 0.4rem;
		padding: 0.7rem 0.8rem;
		text-align: left;
		width: 100%;
		border-radius: 3px;
		background: rgba(255, 255, 255, 0.01);
	}
	.card.selected {
		border-color: var(--bone-dim);
		background: rgba(255, 255, 255, 0.025);
	}
	header {
		display: grid;
		gap: 0.05rem;
		min-height: 2.5em;
	}
	.day {
		font-size: 0.95rem;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.date {
		font-family: var(--mono);
		font-size: 0.78rem;
	}
	.score {
		font-size: 1.7rem;
		font-weight: 500;
		line-height: 1;
	}
	.spark {
		width: 100%;
		height: 18px;
	}
	footer {
		display: flex;
		justify-content: space-between;
		font-size: 0.78rem;
		color: var(--bone-dim);
	}
</style>
