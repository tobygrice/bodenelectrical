<!-- A telephone handset, drawn in the colour of the text around it. -->
<script lang="ts">
	interface Props {
		/** How big it is. In ems, it keeps in step with the text beside it. */
		size?: string;
	}

	let { size = '1.2em' }: Props = $props();
</script>

<svg viewBox="0 0 24 24" aria-hidden="true" style:width={size} style:height={size}>
	<path
		d="M6.6 2.6 9.4 5.4a1.5 1.5 0 0 1 0 2.1L7.9 9a11.5 11.5 0 0 0 7.1 7.1l1.5-1.5a1.5 1.5 0 0 1 2.1 0l2.8 2.8a1.5 1.5 0 0 1 0 2.1l-1.6 1.6c-1 1-2.6 1.3-3.9.7A19 19 0 0 1 2.2 8.1c-.6-1.3-.3-2.9.7-3.9l1.6-1.6a1.5 1.5 0 0 1 2.1 0Z"
	/>
</svg>

<style>
	svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linejoin: round;
	}
</style>
