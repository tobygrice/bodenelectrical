<!--
	The whole site, on one page down a wall: the landing (with the quote
	form), then About us, then Our work, down to the switchboard and the
	floor. The words and projects are in src/content (see its README.md).
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { browser } from '$app/env';
	import PendantLight from '#lib/components/PendantLight.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import Footer from '#lib/components/footer/Footer.svelte';
	import Landing from '#lib/components/landing/Landing.svelte';
	import LoadScreen from '#lib/components/landing/LoadScreen.svelte';
	import About from '#lib/components/sections/About.svelte';
	import Work from '#lib/components/sections/Work.svelte';
	import { waitForLights } from '#lib/landing/waitForLights.ts';
	import { onScreenTimeout } from '#lib/motion.ts';
	import { mains } from '#lib/pendant/mains.svelte.ts';
	import { SECTIONS } from '#lib/sections.ts';

	/** How long (ms) the work lights get to strike, once they're asked to, before the page goes on without them. */
	const STRIKE_PATIENCE = 4000;

	let room = $state<HTMLElement>();
	let brand = $state<HTMLElement>();
	let shelf = $state<HTMLElement>();
	let callSign = $state<HTMLElement>();
	let cta = $state<HTMLElement>();
	/*
	 * Things on the landing that stand off the wall and cast shadows: the
	 * shelf, the phone number, and the buttons docked at the foot of the
	 * window. The bulb hangs clear of them.
	 */
	const casters = $derived([shelf, callSign, cta].filter((el) => el !== undefined));
	let pendant = $state<ReturnType<typeof PendantLight>>();
	/** Whether the lights are coming on (or are on): the button gives way to the form. */
	let working = $state(false);

	/*
	 * The lights start on for anyone who's seen the page lit already (it took
	 * too long to load, so the load screen's gone; or they've been to the
	 * privacy policy and back), as it'd be odd for it to go dark on them. And
	 * for anyone going straight to somewhere further down it, or coming back
	 * to it from another site. (Not after a refresh, which starts over: see
	 * app.html and +layout.svelte.)
	 */
	const startLit =
		browser &&
		(document.documentElement.dataset.lights !== 'waiting' ||
			scrollY > 0 ||
			(location.hash.length > 1 && location.hash !== `#${SECTIONS.home}`));

	/** Whether the bulb and the lights can be drawn. Without them, it's an ordinary page, lit throughout. */
	let available = $state(true);
	let destroyed = false;
	let stopWaiting: (() => void) | undefined;
	let unlocking: Promise<void> | undefined;

	/**
	 * `data-lights` on the root says how things stand. It's "waiting" from the
	 * start, behind the load screen, until this is called (see app.html). Then
	 * "off" holds the page on the landing, in the dark (see app.css, and
	 * waitForLights); "on", it's lit by the work lights. If they can't be
	 * drawn it isn't there at all, so nothing's held, or hidden in the dark.
	 */
	function ready(drawn: boolean) {
		available = drawn;
		working ||= startLit || !drawn;
		if (drawn) document.documentElement.dataset.lights = working ? 'on' : 'off';
		else delete document.documentElement.dataset.lights;
	}

	/** Lights on, then let the page scroll, once the work lights strike (or if they don't). */
	function getToWork(): Promise<void> {
		if (unlocking) return unlocking;
		if (working) return Promise.resolve();
		working = true;
		unlocking = new Promise((resolve) => {
			stopWaiting = onScreenTimeout(() => {
				ready(false);
				resolve();
			}, STRIKE_PATIENCE);
			pendant?.lightsOn().then(() => {
				stopWaiting?.();
				// (Taken off the page, it lets go of whoever's waiting, too.)
				if (available && !destroyed) ready(true);
				resolve();
			});
		});
		return unlocking;
	}

	onMount(() => {
		const stop = waitForLights({
			room: () => room,
			isHeld: () => pendant?.isHeld() ?? false,
			getToWork
		});
		return () => {
			destroyed = true;
			stopWaiting?.();
			stop();
			delete document.documentElement.dataset.lights;
			mains.live = true;
		};
	});
</script>

<Seo />

<svelte:head>
	<meta name="theme-color" content="#00112e" />
</svelte:head>

<!-- First, so it's there before anything it covers, however slowly the page comes in. -->
<LoadScreen />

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
{#if available}
	<PendantLight bind:this={pendant} target={brand} {casters} hangOver={shelf} lit={startLit} onready={ready} />
{/if}

<div class="grain" aria-hidden="true"></div>

<style>
	/*
	 * On down the page, everything keeps its layering (the projects' frames
	 * over their planks, say) to itself, so it all stays under the buttons
	 * docked at the foot of the window (see CallToAction.svelte), as well as
	 * under the lights. The footer does the same.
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
