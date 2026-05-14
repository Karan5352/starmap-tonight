import adapter from '@sveltejs/adapter-static';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	compilerOptions: {
		// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
		runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
	},
	kit: {
		// Static export — every route prerenders to a real HTML file so the
		// site works on plain-file hosts (GitHub Pages, S3, Cloudflare R2).
		// `fallback` gives us SPA-style routing for any path the static
		// build doesn't know about, which keeps client-side navigation
		// working after the first paint.
		adapter: adapter({
			pages: 'build',
			assets: 'build',
			fallback: '404.html',
			precompress: false,
			strict: true
		})
	}
};

export default config;
