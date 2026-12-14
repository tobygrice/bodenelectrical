<!--
	The landing: a dark room, lit by the bulb until the work lights come on.
	The logo's on the left with the button under it, and the menu shelf hangs
	in the top right. Once the lights are on, the phone number takes the
	button's place, and the quote form comes up under the shelf. (The bulb and
	the lights are PendantLight.svelte.)

	On phones there's one column: the logo up top, the button near the bottom
	with the shelf under it, and the form below, just off the first screen.

	All of it scrolls away with the page: nothing stays fixed to the window.
-->
<script lang="ts">
	import QuoteForm from '$lib/components/quote/QuoteForm.svelte';
	import Shelf from '$lib/components/shelf/Shelf.svelte';
	import Brand from './Brand.svelte';
	import CallSign from './CallSign.svelte';
	import CallToAction from './CallToAction.svelte';

	interface Props {
		/** Whether the lights are coming on (or are on). */
		working: boolean;
		onstart: () => void;
		/* For the bulb and the lights to work with. */
		room?: HTMLElement;
		brand?: HTMLElement;
		shelf?: HTMLElement;
		callSign?: HTMLElement;
		cta?: HTMLElement;
	}

	let {
		working,
		onstart,
		room = $bindable(),
		brand = $bindable(),
		shelf = $bindable(),
		callSign = $bindable(),
		cta = $bindable()
	}: Props = $props();
</script>

<header class="room" class:working id="home" bind:this={room}>
	<!-- The first screen, on phones. Elsewhere its children join the room's grid. -->
	<div class="screen">
		<div class="brand">
			<div class="logo">
				<Brand bind:element={brand} />
			</div>
			<!-- The button, and the phone number that takes its place. -->
			<div class="swap">
				<div class="sign">
					<CallSign {working} bind:element={callSign} />
				</div>
				<div class="cta">
					<CallToAction {working} {onstart} bind:element={cta} />
				</div>
			</div>
			<!-- And once there's light to see by, on down the page. -->
			<a class="cue" href="#about">
				About us
				<svg class="cue-chevron" viewBox="0 0 14 8" aria-hidden="true">
					<polyline points="1.5,1.5 7,6.5 12.5,1.5" />
				</svg>
			</a>
		</div>

		<div class="menu">
			<Shelf bind:element={shelf} />
		</div>
	</div>

	<div class="quote">
		<QuoteForm />
	</div>
</header>

<style>
	/*
	 * At least a screen tall (steady as a phone's toolbars come and go), and
	 * taller if the form needs it, rather than cutting it off.
	 */
	.room {
		/*
		 * Start the swap soon after the click: the button bows out as the work
		 * lights come in, and what replaces it arrives as they strike (see
		 * PendantLight.svelte).
		 */
		--swap-at: 0.4s;
		/* How far down the shelf hangs. */
		--hang: clamp(4.5rem, 12vh, 8rem);
		/*
		 * How close the two sides come to the middle. Each side (the logo's on
		 * the left, the shelf's and form's on the right) is this share of the
		 * room's width, with the logo, shelf and form centred in it. Bigger
		 * brings them in, closing the gap in between; 50% would close it
		 * altogether, but they stop at `--cord-clear` from the middle.
		 */
		--spread: 44%;
		/* Room either side of the bulb's cord, down the middle of the window. */
		--cord-clear: clamp(2.5rem, 5vw, 5rem);
		/* The shelf and the form under it: as wide as they can be, short of the cord. */
		--work: min(clamp(18rem, 30vw, 30rem), 50% - var(--cord-clear));
		/* The stacked logo, about 3:2. */
		--logo: clamp(13rem, 24vw, 26rem);
		/*
		 * The two sides of the room, mirror images about the cord: the logo
		 * centred in the left, the shelf and the form in the right. The work
		 * light over the shelf has its twin mirrored on the left (see
		 * panelLayout in pendant/render.ts), so it hangs right over the logo.
		 * Each side's `--spread` of the room (or wider, if what's in it needs
		 * the room), but never so wide it reaches into `--cord-clear`.
		 */
		--side: min(
			max(var(--work) + 1.5rem, var(--logo) + 1.5rem, var(--spread)),
			50% - var(--cord-clear)
		);
		/* Either side of the shelf and the form, centring them in the right. */
		--inset: calc((var(--side) - var(--work)) / 2);
		/*
		 * The logo and the form sit this far below the middle of the space
		 * under the shelf: less on short screens, where there's less to spare.
		 */
		--drop: clamp(0rem, 12vh - 4rem, 3rem);

		position: relative;
		box-sizing: border-box;
		min-height: 100vh;
		min-height: 100svh;
		display: grid;
		grid-template-columns:
			var(--side) minmax(0, 1fr)
			var(--inset) var(--work) var(--inset);
		grid-template-rows: auto 1fr;
		grid-template-areas:
			'. . . menu .'
			'brand . . work .';
		row-gap: clamp(1.5rem, 4vh, 2.5rem);
		padding: var(--hang) var(--edge) var(--edge);
		/* The shelf's rods run up out of the top. */
		overflow: hidden;
		background: var(--wall);
		/*
		 * Single-finger drags belong to the bulb, or turn the lights on;
		 * pinch-zoom still works. Once they're on, it scrolls like anything else.
		 */
		touch-action: pinch-zoom;
		user-select: none;
		-webkit-user-select: none;
		-webkit-tap-highlight-color: transparent;
	}

	:global(html:not([data-lights='off'])) .room {
		touch-action: auto;
	}

	.screen {
		display: contents;
	}

	/*
	 * The logo, with the button (then the phone number) and the cue under it,
	 * all centred on the left side of the room, under the work light, and
	 * level with the form.
	 * (Centred with twice `--drop` above, they sit `--drop` lower.)
	 */
	.brand,
	.quote {
		align-self: center;
		margin-top: calc(2 * var(--drop));
	}

	.brand {
		grid-area: brand;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: clamp(1.5rem, 4vh, 2.5rem);
	}

	.logo {
		width: min(100%, var(--logo));
	}

	/*
	 * Hung from the ceiling, clear of the cord down the middle (the bulb hangs
	 * clear above it: see the cord length in PendantLight.svelte).
	 */
	.menu {
		grid-area: menu;
	}

	/* Stacked in a single cell, so nothing moves as one gives way to the other. */
	.swap {
		display: grid;
		place-items: center;
	}

	.swap > * {
		grid-area: 1 / 1;
	}

	/* Under the shelf, rising into place as the lights strike, a beat after the phone number. */
	.quote {
		grid-area: work;
		visibility: hidden;
		opacity: 0;
		transform: translateY(1rem);
	}

	.working .quote,
	:global(html:not([data-lights='off'])) .quote {
		visibility: visible;
		opacity: 1;
		transform: none;
	}

	.working .quote {
		transition:
			opacity 0.6s calc(var(--swap-at) + 0.5s) ease-out,
			transform 0.6s calc(var(--swap-at) + 0.5s) cubic-bezier(0.2, 0.7, 0.3, 1);
	}

	/* Pointing on down the page, once the number's in. */
	.cue {
		display: grid;
		justify-items: center;
		gap: 0.6em;
		border-radius: 4px;
		color: #9db3da;
		font: 600 0.75rem / 1 var(--font-display);
		font-stretch: 125%;
		letter-spacing: 0.3em;
		text-decoration: none;
		text-transform: uppercase;
		opacity: 0;
		visibility: hidden;
		transition: color 0.2s;
	}

	.working .cue,
	:global(html:not([data-lights='off'])) .cue {
		opacity: 1;
		visibility: visible;
	}

	.working .cue {
		transition:
			opacity 0.6s calc(var(--swap-at) + 1s) ease-out,
			color 0.2s;
	}

	.cue:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 6px;
	}

	@media (hover: hover) {
		.cue:hover {
			color: #fff;
		}
	}

	.cue-chevron {
		width: 1.15em;
		height: 0.66em;
		fill: none;
		stroke: #3d86f5;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
		animation: bob 1.8s ease-in-out infinite;
	}

	@keyframes bob {
		50% {
			transform: translateY(0.35em);
		}
	}

	/*
	 * Phones held upright: there's no room beside the cord, so everything
	 * lines up in one centred column. The logo goes up top, and the button
	 * and the menu below it stay at the bottom, where thumbs can reach them.
	 * The bulb hangs in between, its cord running down past the logo (see the
	 * cord length in PendantLight.svelte). The form's just below.
	 */
	@media (max-width: 48rem) and (orientation: portrait) {
		.room {
			display: block;
			padding: 0;
		}

		.screen {
			--gap: clamp(1.75rem, 5vh, 3rem);
			box-sizing: border-box;
			min-height: 100vh;
			min-height: 100svh;
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: var(--gap);
			padding: var(--edge);
		}

		/* The logo, stacked, clear of the work light. */
		.brand,
		.swap {
			display: contents;
		}

		.logo {
			width: min(72%, 16rem);
			margin-top: calc(clamp(5.5rem, 15vh, 8.5rem) - var(--edge));
		}

		/* The phone's in the buttons instead, and the form's just below. */
		.sign,
		.cue {
			display: none;
		}

		/* Here it gives way to a pair of buttons, to call or to go down to the form. */
		.cta {
			order: 1;
			align-self: stretch;
			width: min(100%, 26rem);
			margin: auto auto 0;
		}

		/* At the foot of the first screen. No rods to run past the logo: it's fixed to the wall instead. */
		.menu {
			--shelf-rods: none;
			order: 2;
			width: min(100%, 26rem);
		}

		.quote {
			width: min(100% - 2 * var(--edge), 30rem);
			margin: clamp(1.5rem, 5vh, 3rem) auto 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		/* The lights just fade up, so there's no flicker to wait out. */
		.room {
			--swap-at: 0.2s;
		}

		.quote {
			transform: none;
		}

		.cue-chevron {
			animation: none;
		}
	}
</style>
