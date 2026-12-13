<script lang="ts">
	import { tick } from 'svelte';
	// Saira, expanded: squared and rounded like the logo's lettering.
	import '@fontsource-variable/saira/wdth.css';
	import Logo from '$lib/components/Logo.svelte';
	import PendantLight from '$lib/components/PendantLight.svelte';
	import Shelf from '$lib/components/shelf/Shelf.svelte';

	let brand = $state<HTMLElement>();
	let shelf = $state<HTMLElement>();
	const casters = $derived(shelf ? [shelf] : []);
	let pendant = $state<ReturnType<typeof PendantLight>>();
	let working = $state(false);
	let callButton = $state<HTMLElement>();

	async function getToWork(e: MouseEvent) {
		if (working) return;
		working = true;
		pendant?.lightsOn();
		// From the keyboard (no pointer, so no click count), carry focus over to its replacement.
		if (e.detail === 0) {
			await tick();
			callButton?.focus({ preventScroll: true });
		}
	}
</script>

<svelte:head>
	<title>Boden Electrical</title>
	<meta name="description" content="Boden Electrical" />
	<meta name="theme-color" content="#00112e" />
	<!-- Without the script there's no bulb, so leave the lights on. -->
	<noscript><style>.light-map { display: none; }</style></noscript>
</svelte:head>

<main class="room">
	<!-- Everything here is lit through the light map: by the bulb, then the work lights. -->
	<div class="layout">
		<div class="menu">
			<Shelf bind:element={shelf} />
		</div>

		<div class="footer">
			<div class="brand-wrap">
				<h1 class="brand" bind:this={brand}><Logo /></h1>
				<!-- Lifts the logo a touch under the work lights, without touching the wall. -->
				<div class="brand-boost" aria-hidden="true"><Logo /></div>
			</div>
			<!--
				One button, two faces: once the lights are on, its text rolls over to the
				phone number. Both faces share the frame, so it never changes size.
			-->
			<div class="cta" class:working>
				<button class="face start" type="button" onclick={getToWork} inert={working}>
					Let's get to work
					<svg class="chevron" viewBox="0 0 8 14" aria-hidden="true">
						<polyline points="1.5,1.5 6.5,7 1.5,12.5" />
					</svg>
				</button>
				<a
					class="face call"
					href="tel:+61882691886"
					aria-label="Call Boden Electrical on 08 8269 1886 for a free quote"
					inert={!working}
					bind:this={callButton}
				>
					<svg class="handset" viewBox="0 0 24 24" aria-hidden="true">
						<path
							d="M6.6 2.6 9.4 5.4a1.5 1.5 0 0 1 0 2.1L7.9 9a11.5 11.5 0 0 0 7.1 7.1l1.5-1.5a1.5 1.5 0 0 1 2.1 0l2.8 2.8a1.5 1.5 0 0 1 0 2.1l-1.6 1.6c-1 1-2.6 1.3-3.9.7A19 19 0 0 1 2.2 8.1c-.6-1.3-.3-2.9.7-3.9l1.6-1.6a1.5 1.5 0 0 1 2.1 0Z"
						/>
					</svg>
					<span>08 8269 1886 <span class="aside">for a free quote</span></span>
				</a>
			</div>
		</div>
	</div>

	<PendantLight bind:this={pendant} target={brand} {casters} hangOver={shelf} />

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

	/* Everything on the wall, inset from the edges: the menu up top, the logo and button along the bottom. */
	.layout {
		position: absolute;
		inset: var(--edge);
		display: flex;
		flex-direction: column;
		justify-content: space-between;
	}

	/* The shelf hangs in the top right, clear of the cord down the middle. */
	.menu {
		align-self: flex-end;
		width: clamp(16rem, 28vw, 30rem);
		margin-top: calc(clamp(4.5rem, 12vh, 8rem) - var(--edge));
	}

	.footer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: clamp(1.25rem, 3vw, 2rem);
	}

	.brand {
		margin: 0;
		width: clamp(12rem, 38vw, 41rem);
		filter: drop-shadow(
			var(--shadow-x, 0) var(--shadow-y, 0) var(--shadow-blur, 0) rgb(0 0 0 / var(--shadow-alpha, 0))
		);
	}

	.brand-wrap {
		position: relative;
	}

	/* Above the light map (z 1), below the fixture (z 2): see PendantLight.svelte. */
	.brand-boost {
		position: absolute;
		inset: 0;
		z-index: 2;
		pointer-events: none;
		mix-blend-mode: screen;
		opacity: calc(0.35 * var(--daylight, 0));
	}

	/* The frame. Its faces stack in one grid cell, so it's sized to fit the larger. */
	.cta {
		box-sizing: border-box;
		/*
		 * Start the swap soon after the click: the text rolls over as the work
		 * lights come in, and the number lands as they strike (see PendantLight.svelte).
		 */
		--swap-at: 0.4s;
		/* Gives way on cramped screens, where the call face's aside wraps under the number. */
		flex: 0 1 auto;
		min-width: 0;
		display: grid;
		overflow: hidden;
		border: 2px solid #29a8ef;
		border-radius: 0.6em;
		color: #fff;
		font:
			600 clamp(0.875rem, 0.68rem + 0.62vw, 1.25rem) / 1 'Saira Variable',
			system-ui,
			sans-serif;
		font-stretch: 125%;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		transition:
			background-color 0.2s,
			color 0.2s;
	}

	.face {
		grid-area: 1 / 1;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.9em;
		text-align: center;
		margin: 0;
		padding: 1.15em 2em;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		letter-spacing: inherit;
		text-transform: inherit;
		text-decoration: none;
		cursor: pointer;
		/* The frame shows focus instead. */
		outline: none;
		transition:
			opacity 0.4s ease-in,
			transform 0.4s ease-in,
			visibility 0s 0.4s;
	}

	/* Once the lights are up, the text rolls up and away... */
	.working .start {
		opacity: 0;
		transform: translateY(-0.8em);
		visibility: hidden;
		transition:
			opacity 0.4s var(--swap-at) ease-in,
			transform 0.4s var(--swap-at) ease-in,
			visibility 0s calc(var(--swap-at) + 0.4s);
	}

	/* ...and the phone number rolls up into its place. */
	.call {
		opacity: 0;
		transform: translateY(0.8em);
		visibility: hidden;
	}

	.working .call {
		opacity: 1;
		transform: none;
		visibility: visible;
		transition:
			opacity 0.55s calc(var(--swap-at) + 0.3s) ease-out,
			transform 0.55s calc(var(--swap-at) + 0.3s) cubic-bezier(0.2, 0.7, 0.3, 1),
			visibility 0s;
	}

	/* Only where hovering is real: on touch screens a tap would leave it stuck on. */
	@media (hover: hover) {
		.cta:hover {
			background: #29a8ef;
			color: #00112e;
		}

		.cta:hover .chevron {
			transform: translateX(0.25em);
		}
	}

	.cta:has(:focus-visible) {
		outline: 2px solid #fff;
		outline-offset: 4px;
	}

	.chevron {
		width: 0.55em;
		height: 0.95em;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
		transition: transform 0.2s;
	}

	.handset {
		width: 1em;
		height: 1em;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linejoin: round;
	}

	/*
	 * Film grain: a little texture, and it dithers away banding in the dark
	 * gradients. It eases back, but doesn't vanish, under the work lights.
	 */
	.grain {
		position: absolute;
		inset: 0;
		z-index: 3;
		pointer-events: none;
		opacity: calc(0.05 - 0.025 * var(--daylight, 0));
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
	}

	/*
	 * Phones held upright: there's no room beside the cord, so everything
	 * gathers in one centred column at the bottom, with the menu above the
	 * logo, where thumbs can reach it. The bulb hangs above (see the cord
	 * length in PendantLight.svelte).
	 */
	@media (max-width: 40rem) and (orientation: portrait) {
		.layout {
			justify-content: flex-end;
			gap: clamp(1.75rem, 5vh, 3rem);
		}

		.menu {
			align-self: center;
			width: min(100%, 26rem);
			margin-top: 0;
		}

		.footer {
			flex-direction: column;
			gap: 1.25rem;
		}

		.brand {
			width: min(100%, 19rem);
		}

		.cta {
			width: min(100%, 26rem);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		/* The lights just fade up, so there's no flicker to wait out. */
		.cta {
			--swap-at: 0.2s;
		}

		.working .start,
		.call {
			transform: none;
		}
	}
</style>
