<!--
	A section of the site, on down the wall under the same lights: a heading,
	some words, and anything wider (`wide`) across the bottom. It keeps clear
	of the menu shelf, which stays up in the top right as it scrolls by.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** For links to it, like the shelf's: `#about`. */
		id: string;
		/** The little label over the heading. */
		eyebrow: string;
		heading: string;
		/** The words, beside the heading where there's room. */
		children?: Snippet;
		wide?: Snippet;
		/** Ends flush at the bottom, for what's in it to stand on the floor below (Floor.svelte). */
		grounded?: boolean;
	}

	let { id, eyebrow, heading, children, wide, grounded = false }: Props = $props();
</script>

<section class="section" class:grounded {id} aria-labelledby="{id}-title">
	<div class="inner">
		<div class="head">
			<p class="eyebrow">{eyebrow}</p>
			<h2 id="{id}-title">{heading}</h2>
		</div>
		{#if children}
			<div class="prose">
				{@render children()}
			</div>
		{/if}
		{#if wide}
			<div class="wide">
				{@render wide()}
			</div>
		{/if}
	</div>
</section>

<style>
	.section {
		--gutter: clamp(1.5rem, 4vw, 4rem);
		container-type: inline-size;
		padding: clamp(4.5rem, 14vh, 9rem) var(--edge);
		padding-right: calc(var(--edge) + var(--shelf-width) + var(--gutter));
		background: var(--wall);
		color: #ccd6e8;
		font: 400 clamp(1rem, 0.94rem + 0.25vw, 1.125rem) / 1.7 var(--font-body);
	}

	/* With a soft shadow along the foot of the wall, where it meets the floor. */
	.grounded {
		padding-bottom: 0;
		background:
			linear-gradient(transparent calc(100% - clamp(1.5rem, 4vh, 2.5rem)), rgb(2 6 16 / 0.3)),
			var(--wall);
	}

	.inner {
		display: grid;
		gap: var(--gutter);
		max-width: 72rem;
		margin-inline: auto;
	}

	/* Heading on the left, words on the right, where there's room. */
	@container (min-width: 60rem) {
		.inner {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		}
	}

	.wide {
		grid-column: 1 / -1;
		margin-top: clamp(0.5rem, 3vw, 2rem);
	}

	.eyebrow {
		margin: 0 0 1.1rem;
		color: #4a90f7;
		font: 600 0.8rem / 1 var(--font-display);
		font-stretch: 125%;
		letter-spacing: 0.3em;
		text-transform: uppercase;
	}

	h2 {
		margin: 0;
		color: #f6f8fb;
		font: 700 clamp(1.75rem, 1.2rem + 2vw, 2.75rem) / 1.15 var(--font-display);
		font-stretch: 104%;
		letter-spacing: -0.005em;
		text-wrap: balance;
	}

	.prose :global(p) {
		max-width: 60ch;
		margin: 0 0 1.2em;
	}

	.prose :global(p:last-child) {
		margin-bottom: 0;
	}

	/* Phones held upright: the shelf's along the bottom instead. */
	@media (max-width: 40rem) and (orientation: portrait) {
		.section {
			padding-right: var(--edge);
		}
	}
</style>
