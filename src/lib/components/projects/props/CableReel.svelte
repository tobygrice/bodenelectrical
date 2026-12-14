<!--
	An orange extension lead reel, side on: black lead wound on the drum,
	showing between the spokes, and a winding handle. Sits on its bottom edge.
-->
<script lang="ts">
	const id = $props.id();

	/** Four spokes from the hub out to the rim. */
	const spokes = [20, 110, 200, 290].map((deg) => {
		const a = (deg * Math.PI) / 180;
		return { x: 45 + 37 * Math.cos(a), y: 45 + 37 * Math.sin(a) };
	});
</script>

<svg viewBox="0 0 90 92" aria-hidden="true">
	<defs>
		<radialGradient id="{id}-lead" cx="0.5" cy="0.5" r="0.5">
			<stop offset="0.3" stop-color="#2c2f35" />
			<stop offset="1" stop-color="#121316" />
		</radialGradient>
		<linearGradient id="{id}-plastic" x1="0" y1="0" x2="1" y2="1">
			<stop stop-color="#ff8a3d" />
			<stop offset="1" stop-color="#d4520c" />
		</linearGradient>
	</defs>

	<!-- Feet. -->
	<path d="M26 92 33 80h24l7 12Z" fill="#b8470a" />

	<!-- The lead, wound round the drum. -->
	<circle cx="45" cy="45" r="38" fill="url(#{id}-lead)" />
	{#each [34, 30, 26, 22] as r (r)}
		<circle cx="45" cy="45" {r} fill="none" stroke="#000" stroke-width="0.8" opacity="0.35" />
	{/each}

	<!-- The rim and spokes. -->
	<circle cx="45" cy="45" r="40.5" fill="none" stroke="url(#{id}-plastic)" stroke-width="7" />
	{#each spokes as spoke, i (i)}
		<path d="M45 45 {spoke.x} {spoke.y}" stroke="url(#{id}-plastic)" stroke-width="7" stroke-linecap="round" />
	{/each}

	<!-- The hub, with its sockets. -->
	<circle cx="45" cy="45" r="14" fill="url(#{id}-plastic)" />
	<circle cx="45" cy="45" r="10" fill="#e7e2d6" />
	<rect x="40" y="41" width="2.2" height="5" rx="0.5" fill="#3a3530" />
	<rect x="47.8" y="41" width="2.2" height="5" rx="0.5" fill="#3a3530" />
	<rect x="43.9" y="47.5" width="2.2" height="3.5" rx="0.5" fill="#3a3530" />

	<!-- The winding handle. -->
	<circle cx="76" cy="27" r="4.5" fill="#1b1d21" />
	<circle cx="75" cy="26" r="1.4" fill="#5d636c" />

	<!-- Sheen on the rim. -->
	<path d="M14 30A36 36 0 0 1 36 8" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.35" />
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
</style>
