<!--
	The landing: a dark room, lit by the bulb until the work lights come on.
	The menu shelf up top, and the logo with the button beneath it, centred
	under the bulb. (The bulb and the lights are PendantLight.svelte.)
-->
<script lang="ts">
	import Shelf from '$lib/components/shelf/Shelf.svelte';
	import Brand from './Brand.svelte';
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
	}

	let {
		working,
		onstart,
		room = $bindable(),
		brand = $bindable(),
		shelf = $bindable(),
		callSign = $bindable()
	}: Props = $props();
</script>

<header class="room" id="home" bind:this={room}>
	<div class="layout">
		<div class="menu">
			<Shelf bind:element={shelf} />
		</div>

		<div class="footer" class:working>
			<div class="brand">
				<Brand bind:element={brand} />
			</div>
			<div class="cta">
				<CallToAction {working} {onstart} bind:callSign />
			</div>
			<!-- And once there's light to see by, on down the page. -->
			<a class="cue" href="#about" inert={!working}>
				About us
				<svg class="cue-chevron" viewBox="0 0 14 8" aria-hidden="true">
					<polyline points="1.5,1.5 7,6.5 12.5,1.5" />
				</svg>
			</a>
		</div>
	</div>
</header>

<style>
	/* A screen tall, and steady as a phone's toolbars come and go. */
	.room {
		position: relative;
		height: 100vh;
		height: 100svh;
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

	:global(html[data-lights='on']) .room {
		touch-action: auto;
	}

	/* Everything on the wall, inset from the edges. */
	.layout {
		position: absolute;
		inset: var(--edge);
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
	}

	/*
	 * The shelf hangs in the top right, clear of the cord down the middle (the
	 * bulb hangs clear above it: see the cord length in PendantLight.svelte).
	 * It's fixed to the window, like the work lights, so the menu stays to
	 * hand all the way down the page.
	 */
	.menu {
		position: fixed;
		/* Over the page as it scrolls by, but under the light map (z 1, later in the page). */
		z-index: 1;
		top: clamp(4.5rem, 12vh, 8rem);
		right: var(--edge);
		width: var(--shelf-width);
	}

	.footer {
		/*
		 * Start the swap soon after the click: the button bows out as the work
		 * lights come in, and the number arrives as they strike (see PendantLight.svelte).
		 */
		--swap-at: 0.4s;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: clamp(1.5rem, 4vh, 2.75rem);
		margin-bottom: clamp(0rem, 6vh - 1rem, 3rem);
	}

	.brand {
		width: clamp(12rem, 32vw, 36rem);
	}

	.cta {
		flex: none;
	}

	/* Pointing on down the page, once the number's in. */
	.cue {
		display: grid;
		justify-items: center;
		gap: 0.6em;
		/* Balances the letter-spacing trailing the last letter. */
		padding-inline-start: 0.3em;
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
	:global(html[data-lights='on']) .cue {
		opacity: 1;
		visibility: visible;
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
	 * cord length in PendantLight.svelte).
	 */
	@media (max-width: 40rem) and (orientation: portrait) {
		/* With room kept at the bottom for the shelf, which is fixed there. */
		.layout {
			--gap: clamp(1.75rem, 5vh, 3rem);
			gap: var(--gap);
			padding-bottom: calc(var(--shelf-height) + var(--gap));
		}

		/* Its children join the column. */
		.footer {
			display: contents;
		}

		/* The logo, stacked, clear of the work light. */
		.brand {
			order: -1;
			align-self: center;
			width: min(72%, 16rem);
			margin-top: calc(clamp(5.5rem, 15vh, 8.5rem) - var(--edge));
		}

		/*
		 * At the very bottom of the window, where it stays as the page scrolls.
		 * No rods to run past the logo: it's fixed to the wall instead.
		 */
		.menu {
			--shelf-rods: none;
			top: auto;
			bottom: var(--edge);
			left: 0;
			right: 0;
			margin-inline: auto;
		}

		/*
		 * Wall behind it, so the words fade out as they scroll under the shelf
		 * rather than running through it.
		 */
		.menu::before {
			--fade: 1.25rem;
			content: '';
			position: absolute;
			z-index: -1;
			top: calc(-1 * var(--fade));
			bottom: calc(-1 * var(--edge));
			left: 50%;
			width: 100vw;
			translate: -50%;
			background: linear-gradient(transparent, var(--wall) var(--fade));
			pointer-events: none;
		}

		.cta {
			align-self: center;
			width: min(100%, 26rem);
			margin-top: auto;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		/* The lights just fade up, so there's no flicker to wait out. */
		.footer {
			--swap-at: 0.2s;
		}

		.cue-chevron {
			animation: none;
		}
	}
</style>
