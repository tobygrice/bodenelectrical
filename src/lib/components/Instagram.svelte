<!-- An Instagram camera mark, drawn in the colour of the text around it, to go with Handset.svelte and Envelope.svelte. -->
<script lang="ts">
	interface Props {
		/** How big it is. In ems, it keeps in step with the text beside it. */
		size?: string;
	}

	let { size = '1.2em' }: Props = $props();
</script>

<svg viewBox="0 0 24 24" aria-hidden="true" style:width={size} style:height={size}>
	<rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
	<circle cx="12" cy="12" r="4.5" />
	<circle class="dot" cx="17.5" cy="6.5" r="1.15" />
</svg>

<style>
	svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linejoin: round;
		stroke-linecap: round;
	}

	.dot {
		fill: currentColor;
		stroke: none;
	}
</style>
