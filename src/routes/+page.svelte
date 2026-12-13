<script lang="ts">
	import Logo from '$lib/components/Logo.svelte';
	import PendantLight from '$lib/components/PendantLight.svelte';

	let brand = $state<HTMLElement>();
</script>

<svelte:head>
	<title>Boden Electrical</title>
	<meta name="description" content="Boden Electrical" />
	<meta name="theme-color" content="#00112e" />
	<!-- Without the script there's no bulb, so leave the lights on. -->
	<noscript><style>.light-map { display: none; }</style></noscript>
</svelte:head>

<main class="room">
	<h1 class="brand" bind:this={brand}><Logo /></h1>
	<PendantLight target={brand} />
	<div class="grain" aria-hidden="true"></div>
</main>

<style>
	.room {
		--edge: clamp(1.25rem, 4.5vw, 4.5rem);
		position: fixed;
		inset: 0;
		overflow: hidden;
		/* The wall's colour under full light; the light map darkens it. */
		background: #071a48;
		/* Single-finger drags belong to the bulb; pinch-zoom still works. */
		touch-action: pinch-zoom;
		user-select: none;
		-webkit-user-select: none;
		-webkit-tap-highlight-color: transparent;
	}

	.brand {
		position: absolute;
		left: var(--edge);
		bottom: var(--edge);
		margin: 0;
		width: clamp(15rem, 34vw, 37rem);
		filter: drop-shadow(
			var(--shadow-x, 0) var(--shadow-y, 0) var(--shadow-blur, 0) rgb(0 0 0 / var(--shadow-alpha, 0))
		);
	}

	/* Film grain: a little texture, and it dithers away banding in the dark gradients. */
	.grain {
		position: absolute;
		inset: 0;
		pointer-events: none;
		opacity: 0.05;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
	}
</style>
