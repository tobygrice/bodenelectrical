<!-- An envelope, drawn in the colour of the text around it, to go with Handset.svelte. -->
<script lang="ts">
	interface Props {
		/** How big it is. In ems, it keeps in step with the text beside it. */
		size?: string;
	}

	let { size = '1.2em' }: Props = $props();
</script>

<svg viewBox="0 0 24 24" aria-hidden="true" style:width={size} style:height={size}>
	<rect x="2" y="4.5" width="20" height="15" rx="2.5" />
	<path d="m3 6 9 7 9-7" />
</svg>

<style>
	svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linejoin: round;
		stroke-linecap: round;
	}
</style>
