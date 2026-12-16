<script lang="ts">
	import '../app.css';
	// Archivo, for headings and labels, in widths up to expanded (--font-display);
	// Inter for reading (--font-body). See app.css.
	import '@fontsource-variable/archivo/wdth.css';
	import '@fontsource-variable/inter';
	import { browser } from '$app/environment';
	import { asset } from '$app/paths';
	import { arrival } from '$lib/arrival';

	let { children } = $props();

	// SvelteKit restores its own saved scroll position before hydration.
	// Reset it once, before the landing measures the logo and shelf.
	if (browser && arrival() === 'reload') window.scrollTo({ left: 0, top: 0, behavior: 'instant' });
</script>

<svelte:head>
	<!-- At an address of its own (it's in static/), where Google can fetch it to show in its results. -->
	<link rel="icon" href={asset('/favicon.svg')} />
</svelte:head>

{@render children()}
