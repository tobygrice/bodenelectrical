<!-- A white enamel mug with a blue rim, chipped. Sits on its bottom edge. -->
<script lang="ts">
	const id = $props.id();
</script>

<svg viewBox="0 0 48 44" aria-hidden="true">
	<defs>
		<linearGradient id="{id}-enamel" x1="0" y1="0" x2="1" y2="0">
			<stop stop-color="#d5dae2" />
			<stop offset="0.35" stop-color="#f7f8fa" />
			<stop offset="1" stop-color="#c3c9d2" />
		</linearGradient>
	</defs>

	<!-- Handle. -->
	<path d="M33 12h3.5a8 8 0 0 1 0 16H33" fill="none" stroke="#dde1e8" stroke-width="4.5" />
	<path d="M33 12h3.5a8 8 0 0 1 0 16H33" fill="none" stroke="#2871ed" stroke-width="1" opacity="0.5" />
	<!-- Body, with a blue rim and base. -->
	<path d="M4 6h30v33q0 4-4 4H8q-4 0-4-4Z" fill="url(#{id}-enamel)" />
	<rect x="3" y="4" width="32" height="4" rx="2" fill="#2871ed" />
	<path d="M4 40.5h30q-.4 2.5-4 2.5H8q-3.6 0-4-2.5Z" fill="#2871ed" />
	<!-- Chips in the enamel. -->
	<circle cx="11" cy="15" r="1.2" fill="#1b1d22" />
	<circle cx="27" cy="33" r="0.9" fill="#1b1d22" />
	<path d="M30 7.5q2 1.5 1 3" stroke="#1b1d22" stroke-width="1.1" fill="none" />
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
</style>
