<script lang="ts">
	import { tick } from 'svelte';
	// Saira, expanded: squared and rounded like the logo's lettering.
	import '@fontsource-variable/saira/wdth.css';
	import Logo from '$lib/components/Logo.svelte';
	import PendantLight from '$lib/components/PendantLight.svelte';
	import Shelf from '$lib/components/shelf/Shelf.svelte';

	let brand = $state<HTMLElement>();
	let shelf = $state<HTMLElement>();
	let callSign = $state<HTMLElement>();
	const casters = $derived([shelf, callSign].filter((el) => el !== undefined));
	let pendant = $state<ReturnType<typeof PendantLight>>();
	let working = $state(false);

	async function getToWork(e: MouseEvent) {
		if (working) return;
		working = true;
		pendant?.lightsOn();
		// From the keyboard (no pointer, so no click count), carry focus over to its replacement.
		if (e.detail === 0) {
			await tick();
			callSign?.focus({ preventScroll: true });
		}
	}
</script>

{#snippet sign()}
	<span class="call-label">
		<svg class="handset" viewBox="0 0 24 24" aria-hidden="true">
			<path
				d="M6.6 2.6 9.4 5.4a1.5 1.5 0 0 1 0 2.1L7.9 9a11.5 11.5 0 0 0 7.1 7.1l1.5-1.5a1.5 1.5 0 0 1 2.1 0l2.8 2.8a1.5 1.5 0 0 1 0 2.1l-1.6 1.6c-1 1-2.6 1.3-3.9.7A19 19 0 0 1 2.2 8.1c-.6-1.3-.3-2.9.7-3.9l1.6-1.6a1.5 1.5 0 0 1 2.1 0Z"
			/>
		</svg>
		Call for a free quote
	</span>
	<span class="call-number">08 8269 1886</span>
{/snippet}

<!--
	Side by side, or stacked on phones (see the styles); only one is ever shown.
	Both are hidden from assistive tech, which gets the name from the heading:
	otherwise the hidden one's title can be read out too.
-->
{#snippet logo()}
	<span class="logo-wide" aria-hidden="true"><Logo /></span>
	<span class="logo-stacked" aria-hidden="true"><Logo stacked /></span>
{/snippet}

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
				<h1 class="brand" aria-label="Boden Electrical" bind:this={brand}>{@render logo()}</h1>
				<!-- Lifts the logo a touch under the work lights, without touching the wall. -->
				<div class="brand-boost" aria-hidden="true">{@render logo()}</div>
			</div>
			<!--
				The button gets things started. Once the lights are on, it gives way
				to the phone number, lettered on the wall like the logo.
			-->
			<div class="cta" class:working>
				<button class="start" type="button" onclick={getToWork} inert={working}>
					Let's get to work
					<svg class="chevron" viewBox="0 0 8 14" aria-hidden="true">
						<polyline points="1.5,1.5 6.5,7 1.5,12.5" />
					</svg>
				</button>
				<a
					class="call"
					href="tel:+61882691886"
					aria-label="Call Boden Electrical on 08 8269 1886 for a free quote"
					inert={!working}
					bind:this={callSign}
				>
					{@render sign()}
				</a>
				<!-- Lifts the number a touch under the work lights, like the logo. -->
				<div class="call call-boost" aria-hidden="true">{@render sign()}</div>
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

	/*
	 * Everything on the wall, inset from the edges: the menu up top, and the
	 * logo with the button beneath it, centred under the bulb.
	 */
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

	/* The bulb hangs clear above it: see the cord length in PendantLight.svelte. */
	.footer {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: clamp(1.5rem, 4vh, 2.75rem);
		margin-bottom: clamp(0rem, 6vh - 1rem, 3rem);
	}

	.brand {
		margin: 0;
		width: clamp(12rem, 32vw, 36rem);
		filter: drop-shadow(
			var(--shadow-x, 0) var(--shadow-y, 0) var(--shadow-blur, 0) rgb(0 0 0 / var(--shadow-alpha, 0))
		);
	}

	.brand-wrap {
		position: relative;
	}

	.logo-wide {
		display: block;
	}

	.logo-stacked {
		display: none;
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

	/* The button and the phone number share one spot, stacked in a single grid cell. */
	.cta {
		/*
		 * Start the swap soon after the click: the button bows out as the work
		 * lights come in, and the number arrives as they strike (see PendantLight.svelte).
		 */
		--swap-at: 0.4s;
		flex: none;
		display: grid;
		justify-items: center;
		align-items: center;
		font-family: 'Saira Variable', system-ui, sans-serif;
		font-stretch: 125%;
	}

	.cta > * {
		grid-area: 1 / 1;
	}

	.start {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.9em;
		margin: 0;
		padding: 1.15em 2em;
		border: 2px solid #29a8ef;
		border-radius: 0.6em;
		background: none;
		color: #fff;
		font: inherit;
		font-size: clamp(0.875rem, 0.68rem + 0.62vw, 1.25rem);
		font-weight: 600;
		line-height: 1;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		cursor: pointer;
		transition:
			background-color 0.2s,
			color 0.2s;
	}

	.start:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 4px;
	}

	/* Once clicked, it bows out as the lights come on... */
	.working .start {
		opacity: 0;
		transform: translateY(-0.6em);
		visibility: hidden;
		transition:
			opacity 0.4s var(--swap-at) ease-in,
			transform 0.4s var(--swap-at) ease-in,
			visibility 0s calc(var(--swap-at) + 0.4s);
	}

	/*
	 * ...and the phone number takes its place: lettered on the wall like the
	 * logo, and lit and shadowed like it too.
	 */
	.call {
		display: grid;
		justify-items: center;
		gap: 0.55em;
		border-radius: 4px;
		color: #eef1f6;
		text-decoration: none;
		visibility: hidden;
		filter: drop-shadow(
			var(--shadow-x, 0) var(--shadow-y, 0) var(--shadow-blur, 0) rgb(0 0 0 / var(--shadow-alpha, 0))
		);
	}

	/* Visible straight away, so it can take focus; its lettering fades in below. */
	.working .call {
		visibility: visible;
	}

	/* A copy over the light map (z 1), screened on to brighten it as the logo's is: see .brand-boost. */
	.call-boost {
		position: relative;
		z-index: 2;
		pointer-events: none;
		mix-blend-mode: screen;
		opacity: calc(0.35 * var(--daylight, 0));
		filter: none;
	}

	.call:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 8px;
	}

	.call-label {
		display: inline-flex;
		align-items: center;
		gap: 0.7em;
		/* Balances the letter-spacing trailing the last letter. */
		padding-inline-start: 0.3em;
		color: #3d86f5;
		font-size: clamp(0.7rem, 0.58rem + 0.3vw, 0.95rem);
		font-weight: 600;
		line-height: 1;
		letter-spacing: 0.3em;
		text-transform: uppercase;
	}

	.call-number {
		padding-bottom: 0.14em;
		font-size: clamp(1.5rem, 0.9rem + 1.8vw, 2.75rem);
		font-weight: 700;
		line-height: 1;
		letter-spacing: 0.05em;
		/* An underline that draws in on hover. */
		background: linear-gradient(#29a8ef, #29a8ef) left bottom / 0 2px no-repeat;
	}

	/* Rising into place, the label just ahead of the number. */
	.call-label,
	.call-number {
		opacity: 0;
		transform: translateY(0.6em);
	}

	.working .call-label,
	.working .call-number {
		opacity: 1;
		transform: none;
	}

	.working .call-label {
		transition:
			opacity 0.55s calc(var(--swap-at) + 0.3s) ease-out,
			transform 0.55s calc(var(--swap-at) + 0.3s) cubic-bezier(0.2, 0.7, 0.3, 1);
	}

	.working .call-number {
		transition:
			opacity 0.55s calc(var(--swap-at) + 0.42s) ease-out,
			transform 0.55s calc(var(--swap-at) + 0.42s) cubic-bezier(0.2, 0.7, 0.3, 1),
			background-size 0.3s,
			color 0.2s;
	}

	/* Only where hovering is real: on touch screens a tap would leave it stuck on. */
	@media (hover: hover) {
		.start:hover {
			background: #29a8ef;
			color: #00112e;
		}

		.start:hover .chevron {
			transform: translateX(0.25em);
		}

		.call:hover .call-number {
			color: #fff;
			background-size: 100% 2px;
		}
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
		width: 1.25em;
		height: 1.25em;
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
	 * lines up in one centred column. The logo goes up top, and the menu and
	 * the button stay at the bottom, where thumbs can reach them. The bulb
	 * hangs in between, its cord running down past the logo (see the cord
	 * length in PendantLight.svelte).
	 */
	@media (max-width: 40rem) and (orientation: portrait) {
		.layout {
			gap: clamp(1.75rem, 5vh, 3rem);
		}

		/* Its children join the column. */
		.footer {
			display: contents;
		}

		/* The logo, stacked: the emblem on top, the name beneath. Clear of the work light. */
		.brand-wrap {
			order: -1;
			align-self: center;
			width: min(72%, 16rem);
			margin-top: calc(clamp(5.5rem, 15vh, 8.5rem) - var(--edge));
		}

		.brand {
			width: 100%;
		}

		.logo-wide {
			display: none;
		}

		.logo-stacked {
			display: block;
		}

		/* No rods to run past the logo: it's fixed to the wall instead. */
		.menu {
			--shelf-rods: none;
			align-self: center;
			width: min(100%, 26rem);
			margin-top: auto;
		}

		.cta {
			align-self: center;
			width: min(100%, 26rem);
		}

		.start {
			justify-self: stretch;
		}

		.call-label {
			font-size: 0.75rem;
		}

		/* There's room for it to be bolder here, across the column. */
		.call-number {
			font-size: min(1.9rem, 8vw);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		/* The lights just fade up, so there's no flicker to wait out. */
		.cta {
			--swap-at: 0.2s;
		}

		.working .start,
		.call-label,
		.call-number {
			transform: none;
		}
	}
</style>
