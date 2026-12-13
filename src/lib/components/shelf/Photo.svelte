<!-- A framed photo of a simple, faceless person in the logo's colours. Sits on its bottom edge. -->
<script lang="ts">
	const id = $props.id();
</script>

<svg viewBox="0 0 72 76" aria-hidden="true">
	<defs>
		<linearGradient id="{id}-frame" x1="0" y1="0" x2="1" y2="1">
			<stop stop-color="#4d3626" />
			<stop offset="1" stop-color="#24170e" />
		</linearGradient>
		<linearGradient id="{id}-backdrop" x1="0" y1="0" x2="0" y2="1">
			<stop stop-color="#0d2b66" />
			<stop offset="1" stop-color="#00112e" />
		</linearGradient>
		<linearGradient id="{id}-blue" x1="0" y1="0" x2="1" y2="1">
			<stop stop-color="#347ff5" />
			<stop offset="1" stop-color="#2871ed" />
		</linearGradient>
		<clipPath id="{id}-photo">
			<rect x="11" y="10" width="50" height="56" />
		</clipPath>
	</defs>

	<rect x="1" y="0" width="70" height="76" rx="1.5" fill="url(#{id}-frame)" />
	<rect x="6" y="5" width="60" height="66" fill="#ece5d6" />
	<rect x="11" y="10" width="50" height="56" fill="url(#{id}-backdrop)" />
	<g clip-path="url(#{id}-photo)">
		<path d="M14 67C14 52 24 45.5 36 45.5S58 52 58 67Z" fill="url(#{id}-blue)" />
		<path d="M31.5 46.5 36 53l4.5-6.5" fill="none" stroke="#00112e" stroke-width="1.6" />
		<circle cx="36" cy="32" r="9" fill="#f6f7fa" />
	</g>
	<!-- Glare on the glass. -->
	<path d="M11 10h14L11 30Z" fill="#fff" opacity="0.07" />
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
</style>
