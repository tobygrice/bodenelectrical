<!--
	The phone number, lettered on the wall under the logo, lit and shadowed
	like it. It comes up once the lights are on (or straight away, if they
	already were), timed from `--swap-at`, set by Landing.svelte.
-->
<script lang="ts">
	import site from '$content/site';
	import { telLink } from '$lib/format';

	interface Props {
		/** Whether the lights are coming on (or are on). */
		working: boolean;
		/** The number, to cast its shadow. */
		element?: HTMLElement;
	}

	let { working, element = $bindable() }: Props = $props();
</script>

{#snippet sign()}
	<span class="label">
		<svg class="handset" viewBox="0 0 24 24" aria-hidden="true">
			<path
				d="M6.6 2.6 9.4 5.4a1.5 1.5 0 0 1 0 2.1L7.9 9a11.5 11.5 0 0 0 7.1 7.1l1.5-1.5a1.5 1.5 0 0 1 2.1 0l2.8 2.8a1.5 1.5 0 0 1 0 2.1l-1.6 1.6c-1 1-2.6 1.3-3.9.7A19 19 0 0 1 2.2 8.1c-.6-1.3-.3-2.9.7-3.9l1.6-1.6a1.5 1.5 0 0 1 2.1 0Z"
			/>
		</svg>
		{site.callToAction}
	</span>
	<span class="number">{site.phone}</span>
{/snippet}

<!-- Stacked in a single grid cell. -->
<div class="sign" class:working>
	<a class="call" href={telLink(site.phone)} bind:this={element}>
		{@render sign()}
	</a>
	<!-- Lifts the number a touch under the work lights, like the logo's (see Brand.svelte). -->
	<div class="call boost" aria-hidden="true">{@render sign()}</div>
</div>

<style>
	.sign {
		display: grid;
		justify-items: center;
		font-family: var(--font-display);
		font-stretch: 125%;
	}

	.sign > * {
		grid-area: 1 / 1;
	}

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

	/* Visible straight away, so it can take focus; its lettering rises in below. */
	.working .call,
	:global(html:not([data-lights='off'])) .call {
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

	.label {
		display: inline-flex;
		align-items: center;
		gap: 0.7em;
		color: #3d86f5;
		/* Each kept inside the logo's side of the room (see Landing.svelte): this runs to about 24.5em, */
		font-size: min(clamp(0.7rem, 0.58rem + 0.3vw, 0.95rem), var(--brand-room, 100vw) / 25);
		font-weight: 600;
		line-height: 1;
		letter-spacing: 0.3em;
		text-transform: uppercase;
	}

	.number {
		padding-bottom: 0.14em;
		/* and this to about 8.9em. */
		font-size: min(clamp(1.5rem, 0.9rem + 1.8vw, 2.75rem), var(--brand-room, 100vw) / 9.2);
		font-weight: 700;
		line-height: 1;
		letter-spacing: 0.05em;
		/* An underline that draws in on hover. */
		background: linear-gradient(#29a8ef, #29a8ef) left bottom / 0 2px no-repeat;
	}

	/* Rising into place, the label just ahead of the number. */
	.label,
	.number {
		opacity: 0;
		transform: translateY(0.6em);
	}

	.working .label,
	.working .number,
	:global(html:not([data-lights='off'])) .label,
	:global(html:not([data-lights='off'])) .number {
		opacity: 1;
		transform: none;
	}

	.working .label {
		transition:
			opacity 0.55s calc(var(--swap-at) + 0.3s) ease-out,
			transform 0.55s calc(var(--swap-at) + 0.3s) cubic-bezier(0.2, 0.7, 0.3, 1);
	}

	.working .number {
		transition:
			opacity 0.55s calc(var(--swap-at) + 0.42s) ease-out,
			transform 0.55s calc(var(--swap-at) + 0.42s) cubic-bezier(0.2, 0.7, 0.3, 1),
			background-size 0.3s,
			color 0.2s;
	}

	/* Only where hovering is real: on touch screens a tap would leave it stuck on. */
	@media (hover: hover) {
		.call:hover .number {
			color: #fff;
			background-size: 100% 2px;
		}
	}

	.handset {
		width: 1.25em;
		height: 1.25em;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linejoin: round;
	}

	@media (prefers-reduced-motion: reduce) {
		.label,
		.number {
			transform: none;
		}
	}
</style>
