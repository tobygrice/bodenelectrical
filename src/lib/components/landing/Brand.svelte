<!--
	The logo, lettered on the wall: side by side, or stacked on phones (only
	one is ever shown). It fills the width it's given.
-->
<script lang="ts">
	import site from '$content/site';
	import Logo from '$lib/components/Logo.svelte';

	interface Props {
		/** The heading itself, for the bulb to hang over and to cast its shadow. */
		element?: HTMLElement;
	}

	let { element = $bindable() }: Props = $props();
</script>

<!--
	Both are hidden from assistive tech, which gets the name from the heading:
	otherwise the hidden one's title can be read out too.
-->
{#snippet logo()}
	<span class="wide" aria-hidden="true"><Logo /></span>
	<span class="stacked" aria-hidden="true"><Logo stacked /></span>
{/snippet}

<div class="brand">
	<h1 aria-label={site.name} bind:this={element}>{@render logo()}</h1>
	<!-- Lifts the logo a touch under the work lights, without touching the wall. -->
	<div class="boost" aria-hidden="true">{@render logo()}</div>
</div>

<style>
	.brand {
		position: relative;
	}

	h1 {
		margin: 0;
		filter: drop-shadow(
			var(--shadow-x, 0) var(--shadow-y, 0) var(--shadow-blur, 0) rgb(0 0 0 / var(--shadow-alpha, 0))
		);
	}

	.wide {
		display: block;
	}

	.stacked {
		display: none;
	}

	/* Above the light map (z 1), below the fixture (z 2): see PendantLight.svelte. */
	.boost {
		position: absolute;
		inset: 0;
		z-index: 2;
		pointer-events: none;
		mix-blend-mode: screen;
		opacity: calc(0.35 * var(--daylight, 0));
	}

	/* Phones held upright: the emblem on top, the name beneath. */
	@media (max-width: 48rem) and (orientation: portrait) {
		.wide {
			display: none;
		}

		.stacked {
			display: block;
		}
	}
</style>
