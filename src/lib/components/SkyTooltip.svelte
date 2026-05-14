<!--
	Shared tooltip used by SkyView and SkyChart. Positioned absolutely
	relative to the canvas wrapper. The parent supplies the hover state
	and screen coordinates; this just renders the chrome.
-->
<script lang="ts">
	import type { SkyObject } from '$lib/astronomy/sky-object';

	interface Props {
		object: SkyObject | null;
		x: number;
		y: number;
		container?: { width: number; height: number };
	}

	let { object, x, y, container }: Props = $props();

	// Flip the tooltip to the other side of the cursor when near an edge so
	// it never extends past the viewport.
	const placement = $derived.by(() => {
		if (!container) return { left: x + 14, top: y + 12 };
		const tipW = 220;
		const tipH = 96;
		const right = x + tipW + 14 > container.width;
		const bottom = y + tipH + 12 > container.height;
		return {
			left: right ? x - tipW - 14 : x + 14,
			top: bottom ? y - tipH - 12 : y + 12
		};
	});
</script>

{#if object}
	<div class="tooltip" style:left="{placement.left}px" style:top="{placement.top}px">
		<div class="title">{object.title}</div>
		{#if object.subtitle}<div class="subtitle">{object.subtitle}</div>{/if}
		<div class="row mono">
			{#if object.magnitude != null}<span>mag {object.magnitude.toFixed(1)}</span>{/if}
			{#if object.wikipediaUrl}<span class="hint">click to open Wikipedia →</span>{/if}
		</div>
		{#if object.note}<div class="note">{object.note}</div>{/if}
	</div>
{/if}

<style>
	.tooltip {
		position: absolute;
		z-index: 5;
		pointer-events: none;
		background: rgba(10, 13, 18, 0.88);
		backdrop-filter: blur(10px);
		border: var(--hair) solid var(--rule-strong);
		border-radius: 3px;
		padding: 0.5rem 0.7rem;
		min-width: 160px;
		max-width: 240px;
		font-size: 0.82rem;
		line-height: 1.4;
		color: var(--bone);
		box-shadow: 0 6px 24px rgba(0, 0, 0, 0.45);
	}
	.title {
		font-family: var(--serif);
		font-size: 0.98rem;
		color: var(--bone);
	}
	.subtitle {
		font-size: 0.78rem;
		color: var(--bone-dim);
		margin-top: 0.05rem;
	}
	.row {
		display: flex;
		justify-content: space-between;
		gap: 0.8rem;
		margin-top: 0.35rem;
		font-size: 0.74rem;
		color: var(--bone-faint);
	}
	.hint {
		color: var(--ember);
	}
	.note {
		margin-top: 0.4rem;
		font-size: 0.78rem;
		color: var(--bone-dim);
	}
</style>
