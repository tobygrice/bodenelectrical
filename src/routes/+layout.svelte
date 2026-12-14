<script lang="ts">
	import '../app.css';
	// Archivo, for headings and labels, in widths up to expanded (--font-display);
	// Inter for reading (--font-body). See app.css.
	import '@fontsource-variable/archivo/wdth.css';
	import '@fontsource-variable/inter';
	// A file of its own, not written into the page: Google only shows favicons it can fetch.
	import favicon from '$lib/assets/favicon.svg?no-inline';
	import { dev } from '$app/environment';
	import { injectAnalytics } from '@vercel/analytics/sveltekit';

	injectAnalytics({ mode: dev ? 'development' : 'production' });

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
