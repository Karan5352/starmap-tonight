<script lang="ts">
	import '$lib/styles/app.css';
	import Nav from '$lib/components/Nav.svelte';

	let { children } = $props();
</script>

<Nav />
{@render children()}
