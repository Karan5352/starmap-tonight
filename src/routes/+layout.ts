// All three routes are pure client-side once they hydrate — there is no
// per-user server data to fetch. Marking the layout as prerender means
// SvelteKit emits a real HTML file for `/`, `/sky` and `/look` at build
// time, which is what GitHub Pages (and any static host) needs.
export const prerender = true;
