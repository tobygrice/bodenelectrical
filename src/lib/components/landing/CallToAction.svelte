<!--
	The button that gets things started. Once the lights are on, it bows out:
	on wide screens for the phone number, which takes its place under the logo
	(see Landing.svelte); on phones for a pair of buttons, to call or to go
	down to the form. Times its swap from `--swap-at`, set by Landing.svelte.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import quote from '$content/quote';
	import site from '$content/site';
	import { telLink } from '$lib/format';
	import { QUOTE_ID } from '$lib/quote/navigate';

	interface Props {
		/** Whether the lights are coming on (or are on). */
		working: boolean;
		onstart: () => void;
		/** The whole of it, wherever it is: the bulb hangs clear of it on phones. */
		element?: HTMLElement;
	}

	let { working, onstart, element = $bindable() }: Props = $props();
	let button = $state<HTMLButtonElement>();
	let pair = $state<HTMLElement>();

	/*
	 * Focus goes on from the button, which goes, to whatever takes its place:
	 * the pair of buttons, or the form's heading (not its first box, which
	 * would pop a keyboard up). Checked before the button's made inert, which
	 * drops it.
	 */
	$effect.pre(() => {
		if (working && button && document.activeElement === button) {
			tick().then(() => {
				const next =
					pair && getComputedStyle(pair).display !== 'none'
						? pair.querySelector('a')
						: document.getElementById(`${QUOTE_ID}-title`);
				next?.focus({ preventScroll: true });
			});
		}
	});
</script>

<!-- Stacked in a single grid cell. -->
<div class="cta" class:working bind:this={element}>
	<button class="start" type="button" onclick={onstart} inert={working} bind:this={button}>
		{site.startButton}
		<svg class="chevron" viewBox="0 0 8 14" aria-hidden="true">
			<polyline points="1.5,1.5 6.5,7 1.5,12.5" />
		</svg>
	</button>

	<!-- Phones only. -->
	<div class="pair" bind:this={pair}>
		<a class="call" href={telLink(site.phone)}>
			<svg class="handset" viewBox="0 0 24 24" aria-hidden="true">
				<path
					d="M6.6 2.6 9.4 5.4a1.5 1.5 0 0 1 0 2.1L7.9 9a11.5 11.5 0 0 0 7.1 7.1l1.5-1.5a1.5 1.5 0 0 1 2.1 0l2.8 2.8a1.5 1.5 0 0 1 0 2.1l-1.6 1.6c-1 1-2.6 1.3-3.9.7A19 19 0 0 1 2.2 8.1c-.6-1.3-.3-2.9.7-3.9l1.6-1.6a1.5 1.5 0 0 1 2.1 0Z"
				/>
			</svg>
			Call
		</a>
		<a class="quote" href="#{QUOTE_ID}">
			{quote.link}
			<svg class="down" viewBox="0 0 14 8" aria-hidden="true">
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

	.pair {
		display: none;
	}

	@media (hover: hover) {
		.start:hover {
			background: #29a8ef;
			color: #00112e;
		}

		.start:hover .chevron {
			transform: translateX(0.25em);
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
	 * In the one-column layout (see Landing.svelte for when): the button spans
	 * the column (`--column`), and gives way to the pair. Their lettering
	 * grows with it, up to a point.
	 */
	@media (orientation: portrait), (max-width: 49rem) and (min-height: 34rem) {
		.start {
			justify-self: stretch;
			padding-inline: 1em;
			font-size: clamp(0.875rem, var(--column, 22rem) / 25, 1.1rem);
		}

		.pair {
			display: grid;
			grid-template-columns: 1fr 1fr;
			gap: 0.75rem;
			justify-self: stretch;
			visibility: hidden;
		}

		.pair a {
			gap: 0.6em;
			padding: 1.1em 0.5em;
			font-size: clamp(0.8rem, (var(--column, 22rem) - 0.75rem) / 27, 1rem);
			letter-spacing: 0.1em;
			white-space: nowrap;
			opacity: 0;
			transform: translateY(0.6em);
		}

		.call {
			background: #29a8ef;
			color: #00112e;
		}

		.quote {
			color: #fff;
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
				transform 0.55s calc(var(--swap-at) + 0.3s) cubic-bezier(0.2, 0.7, 0.3, 1);
		}

		.working .pair a + a {
			transition-delay: calc(var(--swap-at) + 0.42s);
		}
	}

	.handset {
		width: 1.2em;
		height: 1.2em;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linejoin: round;
	}

	.down {
		width: 0.9em;
		height: 0.55em;
		fill: none;
		stroke: #29a8ef;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	@media (prefers-reduced-motion: reduce) {
		.working .start,
		.pair a {
			transform: none;
		}
	}
</style>
