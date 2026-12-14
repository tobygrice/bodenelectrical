<!--
	The button gets things started. Once the lights are on, it gives way to the
	phone number, lettered on the wall like the logo. The two share one spot.
	Times its swap from `--swap-at`, set by Landing.svelte.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import site from '$content/site';
	import { telLink } from '$lib/format';

	interface Props {
		/** Whether the lights are coming on (or are on). */
		working: boolean;
		onstart: () => void;
		/** The phone number, to cast its shadow. */
		callSign?: HTMLElement;
	}

	let { working, onstart, callSign = $bindable() }: Props = $props();
	let button = $state<HTMLButtonElement>();

	/*
	 * Focus goes on from the button, which goes, to the phone number, which
	 * takes its place. (Checked before the button's made inert, which drops it.)
	 */
	$effect.pre(() => {
		if (working && button && document.activeElement === button) {
			tick().then(() => callSign?.focus({ preventScroll: true }));
		}
	});
</script>

{#snippet sign()}
	<span class="call-label">
		<svg class="handset" viewBox="0 0 24 24" aria-hidden="true">
			<path
				d="M6.6 2.6 9.4 5.4a1.5 1.5 0 0 1 0 2.1L7.9 9a11.5 11.5 0 0 0 7.1 7.1l1.5-1.5a1.5 1.5 0 0 1 2.1 0l2.8 2.8a1.5 1.5 0 0 1 0 2.1l-1.6 1.6c-1 1-2.6 1.3-3.9.7A19 19 0 0 1 2.2 8.1c-.6-1.3-.3-2.9.7-3.9l1.6-1.6a1.5 1.5 0 0 1 2.1 0Z"
			/>
		</svg>
		{site.callToAction}
	</span>
	<span class="call-number">{site.phone}</span>
{/snippet}

<div class="cta" class:working>
	<button class="start" type="button" onclick={onstart} inert={working} bind:this={button}>
		{site.startButton}
		<svg class="chevron" viewBox="0 0 8 14" aria-hidden="true">
			<polyline points="1.5,1.5 6.5,7 1.5,12.5" />
		</svg>
	</button>
	<a class="call" href={telLink(site.phone)} inert={!working} bind:this={callSign}>
		{@render sign()}
	</a>
	<!-- Lifts the number a touch under the work lights, like the logo's (see Brand.svelte). -->
	<div class="call boost" aria-hidden="true">{@render sign()}</div>
</div>

<style>
	/* Stacked in a single grid cell. */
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

	/*
	 * Once clicked, it bows out as the lights come on... (Or, if they were on
	 * from the start, it's gone before the page is even running.)
	 */
	.working .start,
	:global(html[data-lights='on']) .start {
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
	.working .call,
	:global(html[data-lights='on']) .call {
		visibility: visible;
	}

	/* A copy over the light map (z 1), screened on to brighten it. */
	.boost {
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
	.working .call-number,
	:global(html[data-lights='on']) .call-label,
	:global(html[data-lights='on']) .call-number {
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

	/* Phones held upright: the button spans the column, and there's room for a bolder number. */
	@media (max-width: 40rem) and (orientation: portrait) {
		.start {
			justify-self: stretch;
		}

		.call-label {
			font-size: 0.75rem;
		}

		.call-number {
			font-size: min(1.9rem, 8vw);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.working .start,
		.call-label,
		.call-number {
			transform: none;
		}
	}
</style>
