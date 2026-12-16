<!--
	The landing: a dark room, lit by the bulb until the work lights come on.
	The logo's on the left with the button under it, and the menu shelf hangs
	in the top right. Once the lights are on, the phone number takes the
	button's place, and the quote form comes up under the shelf. (The bulb and
	the lights are PendantLight.svelte.)

	In windows taller than they're wide (phones, upright tablets), or too
	narrow for the logo beside the form, there's one column: the logo up top,
	the shelf near the bottom with the button under it, and the form below,
	just off the first screen.

	All of it scrolls away with the page, but for the pair of buttons that
	take the button's place in one column: they stay docked at the foot of
	the window. With two columns, a button to go back to the form docks in
	the corner instead, once the form's gone off the top (see
	CallToAction.svelte).
-->
<script lang="ts">
	import about from '#content/about.ts';
	import QuoteForm from '#lib/components/quote/QuoteForm.svelte';
	import Shelf from '#lib/components/shelf/Shelf.svelte';
	import { SECTIONS } from '#lib/sections.ts';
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

<header class="room" class:working id={SECTIONS.home} bind:this={room}>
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
			<a class="cue" href="#{SECTIONS.about}">
				{about.label}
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
		/*
		 * The room inside its margins. (In the window's width, so it means the
		 * same wherever it's used. Before the lights are on, when there's a
		 * cord to keep clear of, the page can't scroll, so there's no scrollbar
		 * to allow for.)
		 */
		--content: calc(100vw - 2 * var(--edge));
		/* How far down the shelf hangs, below the work lights. */
		--hang: clamp(3.25rem, 10vh, 8rem);
		/* Under the logo and the form, at the foot of the screen. */
		--foot: clamp(1rem, 4vh, 3rem);
		/* Between the shelf and the form, with room for the shelf's labels. */
		--row-gap: clamp(2.25rem, 4.5vh, 3rem);
		/*
		 * How close the two sides come to the middle. Each side (the logo's on
		 * the left, the shelf's and form's on the right) is this share of the
		 * room's width, with the logo, shelf and form centred in it. Bigger
		 * brings them in, closing the gap in between.
		 */
		--spread: calc(0.44 * var(--content));
		/* Room either side of the bulb's cord, down the middle of the window. */
		--cord-clear: clamp(1.5rem, 3.5vw, 5rem);
		/* The form: never so narrow that its boxes stack (see QuoteForm.svelte). */
		--form: clamp(24.5rem, 30vw, 30rem);
		/* The stacked logo, about 3:2. Smaller on short screens too. */
		--logo: clamp(9rem, min(24vw, 50vh), 26rem);
		/*
		 * The two sides of the room, mirror images about the cord: the logo
		 * centred in the left, the shelf and the form in the right, each under
		 * a work light. Each side's `--spread` of the room (or wider, if what's
		 * in it needs the room), but no closer to the cord than `--cord-clear`.
		 */
		--side: min(
			max(var(--spread), var(--form) + 1.5rem, var(--logo) + 1.5rem),
			var(--content) / 2 - var(--cord-clear)
		);
		/*
		 * In a narrow window the form keeps its width, coming in past the cord
		 * (it's only there once the bulb's gone), and the logo's side gives way,
		 * down to `--between` from it.
		 */
		--work: max(var(--side), var(--form));
		--between: 1.5rem;
		/* All the logo's side has (for the button and the phone number to fit in). */
		--brand-room: min(var(--side), var(--content) - var(--between) - var(--work));
		/*
		 * The shelf: as wide as the form, unless that's too tall for the screen
		 * (though never too narrow for its labels) or brings it within
		 * `--cord-clear` of the cord.
		 */
		--shelf: min(var(--form), max(52vh, 17rem), var(--content) / 2 - var(--cord-clear));
		/* Its height (it scales with its width: see Shelf.svelte), and the gap under it. */
		--level: calc(0.245 * var(--shelf) + 1.3rem + var(--row-gap));
		/*
		 * The logo and the form sit this far below the middle of the space
		 * under the shelf: less on short screens, where there's less to spare.
		 */
		--drop: clamp(0rem, 12vh - 4.5rem, 3rem);

		position: relative;
		box-sizing: border-box;
		min-height: 100vh;
		min-height: 100svh;
		display: grid;
		grid-template-columns: minmax(0, var(--side)) minmax(var(--between), 1fr) var(--work);
		grid-template-rows: auto 1fr;
		grid-template-areas:
			'brand . menu'
			'brand . work';
		row-gap: var(--row-gap);
		padding: var(--hang) var(--edge) var(--foot);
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
	 * level with the form: centred in the space under the shelf, down to the
	 * foot of the screen. If the form's too tall for the screen and runs on
	 * below, these still fit on it, for before the lights are on (when the
	 * page can't scroll).
	 * (Centred with twice `--drop` above, they sit `--drop` lower.)
	 */
	.brand {
		grid-area: brand;
		align-self: start;
		box-sizing: border-box;
		min-height: calc(100vh - var(--hang) - var(--foot));
		min-height: calc(100svh - var(--hang) - var(--foot));
		padding-top: calc(var(--level) + 2 * var(--drop));
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: clamp(1rem, 3.5vh, 2.5rem);
	}

	.logo {
		width: min(100%, var(--logo));
	}

	/*
	 * Hung from the ceiling over the form, clear of the cord down the middle
	 * (the bulb hangs clear above it: see the cord length in
	 * PendantLight.svelte). In a narrow window, where centring it would bring
	 * it too close, it moves over to the right instead.
	 */
	.menu {
		grid-area: menu;
		justify-self: end;
		width: var(--shelf);
		margin-right: max(
			0px,
			min((var(--work) - var(--shelf)) / 2, var(--content) / 2 - var(--cord-clear) - var(--shelf))
		);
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
		align-self: center;
		justify-self: center;
		width: var(--form);
		margin-top: calc(2 * var(--drop));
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

	/*
	 * Anything that takes someone to the form (a link to #quote, the button
	 * docked in the corner, the switchboard's breaker) takes them right back
	 * up to the top, to see it as it's laid out, with the phone number beside
	 * it. (It's never as much as a screen down the page, so this is always
	 * further than the top.)
	 */
	.quote > :global(*) {
		scroll-margin-top: 100vh;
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
	 * Taller than it's wide (phones held upright, and the like), or so narrow
	 * that the form (24.5rem at least) would take up more than half of it,
	 * crowding the logo: everything lines up in one centred column. The logo
	 * goes up top, and the menu and the button below it stay at the bottom,
	 * where thumbs can reach them. The bulb hangs in between, its cord running
	 * down past the logo (see the cord length in PendantLight.svelte). The
	 * form's just below. On bigger screens, it all grows a little. (The
	 * column's width is `--column`, in app.css.)
	 */
	@media (orientation: portrait), (max-width: 49rem) {
		.room {
			display: block;
			padding: 0;
		}

		/* Up from the foot as far as the buttons are docked, so they're docked right where they are. */
		.screen {
			--gap: clamp(1.75rem, 5vh, 3rem);
			box-sizing: border-box;
			min-height: 100vh;
			min-height: 100svh;
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: var(--gap);
			padding: var(--edge) var(--edge) var(--dock-inset);
		}

		/* The logo, stacked, clear of the work light. */
		.brand,
		.swap {
			display: contents;
		}

		.logo {
			width: min(72%, clamp(11rem, 34vh, 24rem));
			margin-top: calc(clamp(5.5rem, 15vh, 8.5rem) - var(--edge));
		}

		/* The phone's in the buttons instead, and the form's just below. */
		.sign,
		.cue {
			display: none;
		}

		/* Down at the bottom. No rods to run past the logo: it's fixed to the wall instead. */
		.menu {
			--shelf-rods: none;
			order: 1;
			width: var(--column);
			margin: auto 0 0;
		}

		/*
		 * Under it, at the foot of the first screen. Here the button gives way
		 * to a pair, to call or to go down to the form, which stay there as the
		 * page scrolls on: this keeps their place.
		 */
		.cta {
			order: 2;
			align-self: stretch;
			width: var(--column);
			margin: 0 auto;
		}

		.quote {
			width: min(100% - 2 * var(--edge), 30rem);
			margin: clamp(1.5rem, 5vh, 3rem) auto 0;
		}

		/* Leave the heading clear of the fixed light fixture. */
		.quote > :global(*) {
			scroll-margin-top: max(3.5rem, var(--edge));
		}
	}

	/* Keep the start button within reach on short landscape screens. */
	@media (max-width: 49rem) and (max-height: 34rem) {
		.screen {
			--gap: 0.8rem;
			padding-block: 0 max(0.5rem, env(safe-area-inset-bottom));
		}

		.logo {
			margin-top: 2.5rem;
			width: clamp(6.5rem, 35vh, 10rem);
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
