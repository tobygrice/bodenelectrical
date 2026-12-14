<!--
	The logo, lettered on the wall: stacked, the emblem on top and the name
	beneath. It fills the width it's given.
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
	Hidden from assistive tech, which gets the name from the heading:
	otherwise the logo's own title can be read out too.
-->
{#snippet logo()}
	<span class="art" aria-hidden="true"><Logo stacked /></span>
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

	.art {
		display: block;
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
</style>
