<script lang="ts">
	import '../app.css';
	// Saira, expanded: squared and rounded like the logo's lettering (--font-display).
	import '@fontsource-variable/saira/wdth.css';
	import favicon from '$lib/assets/favicon.svg';
	import { dev } from '$app/environment';
	import { injectAnalytics } from '@vercel/analytics/sveltekit';

	injectAnalytics({ mode: dev ? 'development' : 'production' });

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
