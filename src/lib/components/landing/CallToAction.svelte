<!--
	The button that gets things started. Once the lights are on, it bows out:
	on wide screens for the phone number, which takes its place under the logo
	(see Landing.svelte); on phones for a pair of buttons, to call or to go
	to the form, which stay docked at the foot of the window as the page
	scrolls. Times its swap from `--swap-at`, set by Landing.svelte.

	On wide screens, there's a button docked too, in the corner of the window:
	just the one, to go back to the form, and only while it's needed (see
	`away`), for anyone who's gone straight on down the page from the shelf
	without seeing the form and the number come in.
-->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import quote from '#content/quote.ts';
	import site from '#content/site.ts';
	import Envelope from '#lib/components/Envelope.svelte';
	import Handset from '#lib/components/Handset.svelte';
	import { telLink } from '#lib/format.ts';
	import { goToQuote, quoteHeading } from '#lib/quote/navigate.ts';
	import { SECTIONS } from '#lib/sections.ts';

	interface Props {
		/** Whether the lights are coming on (or are on). */
		working: boolean;
		onstart: () => void;
		/** The docked buttons, to cast their shadow. */
		element?: HTMLElement;
	}

	let { working, onstart, element = $bindable() }: Props = $props();
	let button = $state<HTMLButtonElement>();

	/** Where the landing lines up in one column, and the pair's docked (see Landing.svelte). */
	const ONE_COLUMN = '(orientation: portrait), (max-width: 49rem)';
	const inOneColumn = () => matchMedia(ONE_COLUMN).matches;

	/*
	 * Focus goes on from the button, which goes, to whatever takes its place:
	 * the pair of buttons, or the form's heading (not its first box, which
	 * would pop a keyboard up). Checked before the button's made inert, which
	 * drops it.
	 */
	$effect.pre(() => {
		if (working && button && document.activeElement === button) {
			tick().then(() => {
				const next = inOneColumn() ? element?.querySelector('a') : quoteHeading();
				next?.focus({ preventScroll: true });
			});
		}
	});

	/**
	 * Whether the form's box has scrolled up past the docked buttons, its
	 * bottom edge past their middle: from there on, the arrow points back up
	 * to it.
	 */
	let formAbove = $state(false);

	/**
	 * On wide screens, whether the button in the corner is needed: once the
	 * form's gone off the top of the window, until the switchboard's own
	 * breaker for it has come up past it (it's the floor's small print
	 * under it by then).
	 */
	let away = $state(false);

	onMount(() => {
		/* The switchboard's breaker to the form (see Switchboard.svelte). */
		const breaker = `#${SECTIONS.contact} a[href="#${SECTIONS.quote}"]`;
		let frame = 0;
		function check() {
			frame = 0;
			const form = document.getElementById(SECTIONS.quote)?.getBoundingClientRect();
			const board = document.querySelector(breaker)?.getBoundingClientRect();
			const dock = element?.getBoundingClientRect();
			if (!form || !dock) return;
			const middle = (dock.top + dock.bottom) / 2;
			formAbove = form.bottom < middle;
			away = !inOneColumn() && form.bottom <= 0 && !(board && board.bottom < middle);
		}
		/* Once a frame at most, while it scrolls. */
		function onScroll() {
			if (!frame) frame = requestAnimationFrame(check);
		}
		check();
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
		};
	});

	/**
	 * On wide screens, back up to the form and straight into its first box,
	 * ready to type, like the switchboard's breaker. (On phones, just down to
	 * it: the keyboard can wait until they tap a box.)
	 */
	function toQuote(event: MouseEvent) {
		if (inOneColumn()) return;
		event.preventDefault();
		goToQuote({ typing: true });
	}
</script>

<!-- Stacked in a single grid cell (but for the docked buttons: see the styles). -->
<div class="cta" class:working class:away>
	<button class="start" type="button" onclick={onstart} inert={working} bind:this={button}>
		{site.startButton}
		<svg class="chevron" viewBox="0 0 8 14" aria-hidden="true">
			<polyline points="1.5,1.5 6.5,7 1.5,12.5" />
		</svg>
	</button>

	<!--
		Floating a little way off the wall, further than anything else, so the
		work lights cast its shadow well down the page beneath it.
	-->
	<div class="pair casts-shadow" data-lift="2.5" bind:this={element}>
		<a class="call" href={telLink(site.phone)}>
			<Handset />
			Call
		</a>
		<a class="quote" class:up={formAbove} href="#{SECTIONS.quote}" onclick={toQuote}>
			<Envelope />
			<span class="long">{quote.link}</span>
			<span class="short">{quote.button}</span>
			<svg class="way" viewBox="0 0 14 8" aria-hidden="true">
				<polyline points="1.5,1.5 7,6.5 12.5,1.5" />
			</svg>
		</a>
	</div>
</div>

<style>
	.cta {
		display: grid;
		justify-items: center;
		align-items: center;
		font-family: var(--font-display);
		font-stretch: 125%;
	}

	.cta > * {
		grid-area: 1 / 1;
	}

	.start,
	.pair a {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.9em;
		margin: 0;
		border: 2px solid #29a8ef;
		border-radius: 0.6em;
		font: inherit;
		font-weight: 600;
		line-height: 1;
		text-decoration: none;
		text-transform: uppercase;
		cursor: pointer;
		transition:
			background-color 0.2s,
			color 0.2s;
	}

	/*
	 * On one line, and kept inside the logo's side of the room
	 * (`--brand-room`, see Landing.svelte): the button runs to about 21.3em.
	 * On a short screen, where the logo's smaller, so is the button.
	 */
	.start {
		padding: 1.15em 2em;
		background: none;
		color: #fff;
		font-size: min(clamp(0.875rem, 0.68rem + 0.62vw, 1.25rem), var(--brand-room, 100vw) / 21.5, 3.5vh);
		letter-spacing: 0.16em;
		white-space: nowrap;
	}

	.start:focus-visible,
	.pair a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 4px;
	}

	/*
	 * Once clicked, it bows out as the lights come on. (Or, if they were on
	 * from the start, it's gone before the page is even running.)
	 */
	.working .start,
	:global(html:not([data-lights='off'])) .start {
		opacity: 0;
		transform: translateY(-0.6em);
		visibility: hidden;
		transition:
			opacity 0.4s var(--swap-at) ease-in,
			transform 0.4s var(--swap-at) ease-in,
			visibility 0s calc(var(--swap-at) + 0.4s);
	}

	@media (hover: hover) {
		.start:hover,
		.quote:hover {
			background: #29a8ef;
			color: #00112e;
		}

		.start:hover .chevron {
			transform: translateX(0.25em);
		}

		.quote:hover .way {
			stroke: currentColor;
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

	/*
	 * Wide screens have the phone number on the wall under the logo, so just
	 * the one button's docked: to go back to the form, in the bottom right
	 * corner of the window (clear of a phone's notch and home indicator, held
	 * sideways). Over the page and under the light map, like the pair on
	 * phones (see below). It rises in as it's needed and sinks away as it
	 * isn't (`away`).
	 */
	.pair {
		--inset: clamp(1rem, 3vw, 2.5rem);
		position: fixed;
		z-index: 1;
		right: max(var(--inset), env(safe-area-inset-right, 0px));
		bottom: max(var(--inset), env(safe-area-inset-bottom, 0px));
		display: grid;
		visibility: hidden;
		transition: visibility 0s 0.3s;
	}

	.pair .call,
	.short {
		display: none;
	}

	.pair a {
		gap: 0.75em;
		padding: 1.05em 1.5em;
		font-size: clamp(0.8rem, 0.7rem + 0.25vw, 0.95rem);
		letter-spacing: 0.14em;
		white-space: nowrap;
		opacity: 0;
		transform: translateY(0.6em);
		transition:
			opacity 0.3s ease-in,
			transform 0.3s ease-in,
			background-color 0.2s,
			color 0.2s;
	}

	/* Filled with the wall, to stand out from anything scrolling beneath. */
	.quote {
		background: var(--wall);
		color: #fff;
	}

	.away .pair {
		visibility: visible;
		transition: none;
	}

	.away .pair a {
		opacity: 1;
		transform: none;
		transition:
			opacity 0.45s ease-out,
			transform 0.45s cubic-bezier(0.2, 0.7, 0.3, 1),
			background-color 0.2s,
			color 0.2s;
	}

	/*
	 * In the one-column layout (see Landing.svelte for when): the button spans
	 * the column (`--column`, in app.css), and gives way to the pair. Their
	 * lettering grows with it, up to a point. (`away` is never set here.)
	 */
	@media (orientation: portrait), (max-width: 49rem) {
		.start {
			justify-self: stretch;
			padding-inline: 1em;
			font-size: clamp(0.875rem, var(--column) / 25, 1.1rem);
		}

		/*
		 * Docked at the foot of the window, `--dock-inset` up, just where the
		 * button is on the first screen (its bottom edge on the button's), and
		 * kept there as the page scrolls on beneath. Over the page (z 1: further
		 * down, it keeps its own layering to itself, see +page.svelte), but
		 * under the light map, which comes later (see PendantLight.svelte), so
		 * it's lit like the wall around it.
		 */
		.pair {
			right: 0;
			bottom: var(--dock-inset);
			left: 0;
			grid-template-columns: 1fr 1fr;
			gap: 0.75rem;
			width: var(--column);
			margin-inline: auto;
			transition: opacity 0.2s;
		}

		.pair .call {
			display: flex;
		}

		.short {
			display: inline;
		}

		.long {
			display: none;
		}

		/*
		 * Out of the way while something's being typed in, and so a phone's
		 * keyboard is up. (Tabbing back to them takes focus out of the box,
		 * bringing them back.)
		 */
		:global(html:has(:is(input:not([type='file']), textarea):focus)) .pair {
			opacity: 0;
			pointer-events: none;
		}

		.pair a {
			gap: 0.6em;
			padding: 1.1em 0.5em;
			font-size: var(--dock-type);
			letter-spacing: 0.1em;
			transition:
				background-color 0.2s,
				color 0.2s;
		}

		.call {
			background: #29a8ef;
			color: #00112e;
		}

		.working .pair,
		:global(html:not([data-lights='off'])) .pair {
			visibility: visible;
		}

		.working .pair a,
		:global(html:not([data-lights='off'])) .pair a {
			opacity: 1;
			transform: none;
		}

		/* Rising into place, one just after the other, as the lights strike. */
		.working .pair a {
			transition:
				opacity 0.55s calc(var(--swap-at) + 0.3s) ease-out,
				transform 0.55s calc(var(--swap-at) + 0.3s) cubic-bezier(0.2, 0.7, 0.3, 1),
				background-color 0.2s,
				color 0.2s;
		}

		.working .pair a + a {
			transition-delay: calc(var(--swap-at) + 0.42s), calc(var(--swap-at) + 0.42s), 0s, 0s;
		}
	}

	/* Let the buttons scroll away instead of covering fields on short screens. */
	@media (max-width: 49rem) and (max-height: 34rem) {
		.pair {
			position: static;
		}
	}

	/* Which way the form is: down the page, or (`.up`) back up it. */
	.way {
		width: 0.9em;
		height: 0.55em;
		fill: none;
		stroke: #29a8ef;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
		transition:
			transform 0.3s cubic-bezier(0.3, 0.7, 0.4, 1),
			stroke 0.2s;
	}

	.up .way {
		transform: rotate(180deg);
	}

	@media (prefers-reduced-motion: reduce) {
		.working .start,
		.pair a {
			transform: none;
		}

		/* Just turned, not turning. */
		.way {
			transition: stroke 0.2s;
		}
	}
</style>
