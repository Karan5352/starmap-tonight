<!--
	Nav — three text links and a wordmark. No hamburger, no logo lockup; the
	whole app is one section so a thinner nav feels right.
-->
<script lang="ts">
	import { page } from '$app/state';

	const links = [
		{ href: '/', label: 'Tonight' },
		{ href: '/sky', label: 'Sky chart' },
		{ href: '/look', label: 'Point at sky' }
	];

	function isActive(href: string, current: string): boolean {
		if (href === '/') return current === '/';
		return current === href || current.startsWith(href + '/');
	}
</script>

<nav class="nav">
	<a href="/" class="wordmark">
		<span class="brand">StarMap</span><span class="brand-italic">Tonight</span>
	</a>
	<ul>
		{#each links as link}
			<li>
				<a href={link.href} class:active={isActive(link.href, page.url.pathname)}>
					{link.label}
				</a>
			</li>
		{/each}
	</ul>
</nav>

<style>
	.nav {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		max-width: var(--max);
		margin: 0 auto;
		padding: 1.1rem var(--gutter) 0.9rem;
		gap: 1.5rem;
		flex-wrap: wrap;
	}
	.wordmark {
		text-decoration: none;
		font-family: var(--serif);
		font-size: 1.15rem;
		letter-spacing: -0.01em;
	}
	.brand {
		color: var(--bone);
	}
	.brand-italic {
		font-style: italic;
		color: var(--bone-dim);
		margin-left: 0.15em;
	}
	ul {
		display: flex;
		gap: 1.4rem;
		list-style: none;
		padding: 0;
		margin: 0;
		font-family: var(--mono);
		font-size: 0.78rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	ul a {
		color: var(--bone-faint);
		text-decoration: none;
		padding-bottom: 0.3rem;
		border-bottom: var(--hair) solid transparent;
		transition: color 0.15s, border-color 0.15s;
	}
	ul a:hover {
		color: var(--bone-dim);
	}
	ul a.active {
		color: var(--bone);
		border-bottom-color: var(--ember);
	}
</style>
