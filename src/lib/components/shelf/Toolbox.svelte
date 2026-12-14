<!-- A red metal toolbox. Sits flat on its bottom edge. -->
<script lang="ts">
	const id = $props.id();
</script>

<svg viewBox="0 0 110 70" aria-hidden="true">
	<defs>
		<linearGradient id="{id}-lid" x1="0" y1="0" x2="0" y2="1">
			<stop stop-color="#ef4a3f" />
			<stop offset="1" stop-color="#c62828" />
		</linearGradient>
		<linearGradient id="{id}-body" x1="0" y1="0" x2="0" y2="1">
			<stop stop-color="#d0302b" />
			<stop offset="1" stop-color="#8e1717" />
		</linearGradient>
		<linearGradient id="{id}-chrome" x1="0" y1="0" x2="1" y2="0">
			<stop stop-color="#8d939a" />
			<stop offset="0.4" stop-color="#eef1f4" />
			<stop offset="1" stop-color="#7c8289" />
		</linearGradient>
	</defs>

	<!-- Handle and its mounts. -->
	<path
		d="M39 19V10q0-5 5-5h22q5 0 5 5v9"
		fill="none"
		stroke="#262626"
		stroke-width="5"
		stroke-linecap="round"
	/>
	<rect x="34" y="15" width="10" height="6" rx="1" fill="url(#{id}-chrome)" />
	<rect x="66" y="15" width="10" height="6" rx="1" fill="url(#{id}-chrome)" />

	<path d="M9 34 15 19h80l6 15Z" fill="url(#{id}-lid)" />
	<path d="M15 19h80" stroke="#ff8a7a" stroke-width="1" opacity="0.7" />

	<!-- Body: rounded at the top, flat along the bottom to stand square. -->
	<path d="M4 36q0-3 3-3h96q3 0 3 3v34H4Z" fill="url(#{id}-body)" />
	<rect x="4" y="33" width="102" height="3" fill="#6d0e0e" opacity="0.7" />
	<rect x="9" y="41" width="92" height="1.6" fill="#fff" opacity="0.14" />
	<rect x="4" y="65" width="102" height="5" fill="#6a0e0e" />

	<!-- Latches. -->
	<rect x="18" y="29" width="10" height="12" rx="1.5" fill="url(#{id}-chrome)" />
	<rect x="82" y="29" width="10" height="12" rx="1.5" fill="url(#{id}-chrome)" />
	<path d="M20 37h6M84 37h6" stroke="#5c6168" stroke-width="1" />
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
</style>
