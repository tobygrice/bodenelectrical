<!--
	The whole site, on one page down a wall: the landing (with the quote
	form), then About us, then Our work, down to the switchboard and the
	floor. The words and projects are in src/content (see its README.md).
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { browser } from '$app/environment';
	import PendantLight from '$lib/components/PendantLight.svelte';
	import Seo from '$lib/components/Seo.svelte';
	import Footer from '$lib/components/footer/Footer.svelte';
	import Landing from '$lib/components/landing/Landing.svelte';
	import About from '$lib/components/sections/About.svelte';
	import Work from '$lib/components/sections/Work.svelte';
	import { waitForLights } from '$lib/landing/waitForLights';

	let room = $state<HTMLElement>();
	let brand = $state<HTMLElement>();
	let shelf = $state<HTMLElement>();
	let callSign = $state<HTMLElement>();
	let cta = $state<HTMLElement>();
	/*
	 * Things on the landing that stand off the wall and cast shadows: the
	 * shelf, the phone number, and on phones the pair of buttons docked at
	 * the foot of the window. The bulb hangs clear of them.
	 */
	const casters = $derived([shelf, callSign, cta].filter((el) => el !== undefined));
	let pendant = $state<ReturnType<typeof PendantLight>>();
	/** Whether the lights are coming on (or are on): the button gives way to the form. */
	let working = $state(false);

	/*
	 * `data-lights` on the root is set before anything's drawn, by the script
	 * in app.html: "on" if the lights are already on (linked to further down
	 * the page), "off" while the page waits for them.
	 */
	const startLit = browser && document.documentElement.dataset.lights === 'on';
	let unlocking: Promise<void> | undefined;

	/** Lights on, then let the page scroll, once the work lights strike. */
	function getToWork(): Promise<void> {
		if (!unlocking) {
			working = true;
			unlocking = (pendant?.lightsOn() ?? Promise.resolve()).then(() => {
				document.documentElement.dataset.lights = 'on';
			});
		}
		return unlocking;
	}

	onMount(() => {
		if (startLit) {
			working = true;
			unlocking = Promise.resolve();
		}
		return waitForLights({
			room: () => room,
			isHeld: () => pendant?.isHeld() ?? false,
			getToWork
		});
	});
</script>

<Seo />

<svelte:head>
	<meta name="theme-color" content="#00112e" />
	<!-- Without the script there's no bulb, so leave the lights on. -->
	<noscript><style>.light-map, .bar-tint { display: none; }</style></noscript>
</svelte:head>

<Landing {working} onstart={getToWork} bind:room bind:brand bind:shelf bind:callSign bind:cta />

<main>
	<About />
	<Work />
</main>

<Footer over={shelf} twin={brand} />

<!--
	Over everything, fixed to the window: the bulb, then the work lights,
	and the light they cast on whatever's on screen.
-->
<PendantLight bind:this={pendant} target={brand} {casters} hangOver={shelf} lit={startLit} />

<div class="grain" aria-hidden="true"></div>

<style>
	/*
	 * On down the page, everything keeps its layering (the projects' frames
	 * over their planks, say) to itself, so it all stays under the buttons
	 * docked at the foot of the window on phones (see CallToAction.svelte),
	 * as well as under the lights. The footer does the same.
	 */
	main {
		isolation: isolate;
	}

	/*
	 * Film grain over the whole site: a little texture, and it dithers away
	 * banding in the dark gradients. It eases back, but doesn't vanish, under
	 * the work lights.
	 */
	.grain {
		position: fixed;
		inset: 0;
		z-index: 3;
		pointer-events: none;
		opacity: calc(0.05 - 0.025 * var(--daylight, 0));
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
	}
</style>
