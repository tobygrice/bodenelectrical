<!--
	A yellow hard hat, from the front at about eye level, with a sticker in
	the logo's colours. Its brim is seen nearly edge-on, swept up a little at
	the sides, so it rests on the middle of the brim. Sits on its bottom edge.
-->
<script lang="ts">
	const id = $props.id();
</script>

<svg viewBox="0 0 100 60" aria-hidden="true">
	<defs>
		<linearGradient id="{id}-shell" x1="0" y1="0" x2="1" y2="1">
			<stop stop-color="#ffd94d" />
			<stop offset="0.55" stop-color="#f3b90c" />
			<stop offset="1" stop-color="#cf9300" />
		</linearGradient>
		<linearGradient id="{id}-brim" x1="0" y1="0" x2="0" y2="1">
			<stop stop-color="#f6c21c" />
			<stop offset="0.45" stop-color="#d99d00" />
			<stop offset="1" stop-color="#9a6a00" />
		</linearGradient>
	</defs>

	<!-- Shell, its bottom tucked behind the brim. -->
	<path d="M12 55.5C12 22 28 6 50 6s38 16 38 49.5Q50 62 12 55.5Z" fill="url(#{id}-shell)" />
	<!-- The ridge down the middle, lit along one side. -->
	<path d="M44 7.5Q50 5 56 7.5L57.5 58h-15Z" fill="#ffe27a" opacity="0.55" />
	<path d="M56 7.5 57.5 58" stroke="#c98f00" stroke-width="1.2" opacity="0.6" />
	<!-- Sheen. -->
	<path d="M22 32Q26 17 40 11Q31 20 28 34Z" fill="#fff" opacity="0.28" />
	<!-- Shade cast by the brim on the bottom of the shell. -->
	<path d="M13 52Q50 58 87 52L87.5 55Q50 61.5 12.5 55Z" fill="#8a5d00" opacity="0.35" />
	<!-- A sticker: the logo's bolt. -->
	<circle cx="71" cy="37" r="7.5" fill="#2871ed" />
	<path d="M72.6 31.2 67.8 38h3.4l-1.5 5 5.1-7h-3.6Z" fill="#fff" />
	<!-- Brim: a thin band, its top catching the light. -->
	<path d="M2 52.5Q50 61.5 98 52.5L97.5 55.5Q50 64.5 2.5 55.5Z" fill="url(#{id}-brim)" />
	<path d="M2 52.5Q50 61.5 98 52.5" fill="none" stroke="#ffe680" stroke-width="0.9" opacity="0.8" />
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
</style>
