<!-- A yellow hard hat, from the front, with a sticker in the logo's colours. Sits on its bottom edge. -->
<script lang="ts">
	const id = $props.id();
</script>

<svg viewBox="0 0 100 62" aria-hidden="true">
	<defs>
		<linearGradient id="{id}-shell" x1="0" y1="0" x2="1" y2="1">
			<stop stop-color="#ffd94d" />
			<stop offset="0.55" stop-color="#f3b90c" />
			<stop offset="1" stop-color="#cf9300" />
		</linearGradient>
		<linearGradient id="{id}-brim" x1="0" y1="0" x2="0" y2="1">
			<stop stop-color="#f0b30a" />
			<stop offset="1" stop-color="#b98100" />
		</linearGradient>
	</defs>

	<!-- Brim. -->
	<ellipse cx="50" cy="55" rx="48" ry="6.5" fill="url(#{id}-brim)" />
	<!-- Shell. -->
	<path d="M10 55C10 22 27 7 50 7s40 15 40 48Z" fill="url(#{id}-shell)" />
	<!-- The ridge down the middle, lit along one side. -->
	<path d="M44 8.5Q50 6 56 8.5L57.5 55h-15Z" fill="#ffe27a" opacity="0.55" />
	<path d="M56 8.5 57.5 55" stroke="#c98f00" stroke-width="1.2" opacity="0.6" />
	<!-- Sheen. -->
	<path d="M22 32Q26 17 40 11Q31 20 28 34Z" fill="#fff" opacity="0.28" />
	<!-- Where the shell meets the brim. -->
	<path d="M10 54.5h80" stroke="#a87400" stroke-width="1.5" opacity="0.7" />
	<!-- A sticker: the logo's bolt. -->
	<circle cx="72" cy="38" r="7.5" fill="#2871ed" />
	<path d="M73.6 32.2 68.8 39h3.4l-1.5 5 5.1-7h-3.6Z" fill="#fff" />
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
</style>
