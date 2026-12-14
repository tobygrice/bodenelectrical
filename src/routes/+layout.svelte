<script lang="ts">
	import '../app.css';
	// Archivo, for headings and labels, in widths up to expanded (--font-display);
	// Inter for reading (--font-body). See app.css.
	import '@fontsource-variable/archivo/wdth.css';
	import '@fontsource-variable/inter';
	import { asset } from '$app/paths';

	let { children } = $props();
</script>

<svelte:head>
	<!-- At an address of its own (it's in static/), where Google can fetch it to show in its results. -->
	<link rel="icon" href={asset('/favicon.svg')} />
</svelte:head>

{@render children()}
