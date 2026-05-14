<!--
	LocationPicker — type a city, get suggestions; or grant geolocation.
	No autocomplete library — the search is short enough that a debounced
	fetch and a plain <ul> reads as more deliberate than another dependency.
-->
<script lang="ts">
	import { browserLocation, searchPlaces, type GeoResult } from '$lib/geo/geocode';
	import type { Location } from '$lib/astronomy/types';

	interface Props {
		current: Location;
		onPick: (loc: Location) => void;
	}

	let { current, onPick }: Props = $props();

	let query = $state('');
	let results = $state<GeoResult[]>([]);
	let searching = $state(false);
	let error = $state<string | null>(null);
	let timer: ReturnType<typeof setTimeout> | null = null;

	function onInput(e: Event) {
		const value = (e.target as HTMLInputElement).value;
		query = value;
		error = null;
		if (timer) clearTimeout(timer);
		if (value.trim().length < 2) {
			results = [];
			return;
		}
		timer = setTimeout(async () => {
			searching = true;
			try {
				results = await searchPlaces(value);
			} catch (err) {
				error = err instanceof Error ? err.message : 'Search failed';
			} finally {
				searching = false;
			}
		}, 220);
	}

	function pick(r: GeoResult) {
		onPick(r);
		query = '';
		results = [];
	}

	async function useGeolocation() {
		error = null;
		try {
			const loc = await browserLocation();
			onPick(loc);
		} catch (err) {
			error = err instanceof Error ? err.message : 'Geolocation failed';
		}
	}
</script>

<div class="picker">
	<div class="row">
		<div class="field">
			<label class="kicker" for="loc-input">Location</label>
			<input
				id="loc-input"
				type="search"
				placeholder={current.label ?? 'Search a city'}
				value={query}
				oninput={onInput}
				autocomplete="off"
				spellcheck="false"
			/>
		</div>
		<button type="button" onclick={useGeolocation} title="Use my location">use my location</button>
	</div>

	{#if error}<p class="error reading">{error}</p>{/if}

	{#if results.length}
		<ul class="results" role="listbox">
			{#each results as r}
				<li>
					<button type="button" onclick={() => pick(r)}>
						<span class="place">{r.name}</span>
						<span class="region dim">{[r.admin1, r.country].filter(Boolean).join(', ')}</span>
						<span class="coord mono dim">{r.latitude.toFixed(2)}, {r.longitude.toFixed(2)}</span>
					</button>
				</li>
			{/each}
		</ul>
	{:else if searching}
		<p class="reading">Searching…</p>
	{/if}
</div>

<style>
	.picker {
		display: grid;
		gap: 0.6rem;
	}
	.row {
		display: flex;
		gap: 0.6rem;
		align-items: end;
		flex-wrap: wrap;
	}
	.field {
		display: grid;
		gap: 0.2rem;
		flex: 1 1 220px;
		min-width: 0;
	}
	input {
		width: 100%;
	}
	.results {
		list-style: none;
		padding: 0;
		margin: 0;
		border: var(--hair) solid var(--rule);
		max-height: 260px;
		overflow: auto;
		border-radius: 2px;
	}
	.results li + li {
		border-top: var(--hair) solid var(--rule);
	}
	.results button {
		display: grid;
		grid-template-columns: 1fr auto;
		grid-template-rows: auto auto;
		column-gap: 0.6rem;
		width: 100%;
		text-align: left;
		border: 0;
		padding: 0.55rem 0.7rem;
		border-radius: 0;
		background: transparent;
	}
	.results button:hover {
		background: rgba(255, 255, 255, 0.02);
		border-color: transparent;
	}
	.place {
		grid-row: 1;
		grid-column: 1;
	}
	.region {
		grid-row: 2;
		grid-column: 1;
		font-size: 0.85rem;
	}
	.coord {
		grid-row: 1 / 3;
		grid-column: 2;
		align-self: center;
		font-size: 0.78rem;
	}
	.error {
		color: var(--rose);
	}
</style>
