<!--
	A cordless drill, side on, standing on its battery: chuck to the left,
	with a bit in it. Sits on its bottom edge.
-->
<script lang="ts">
	const id = $props.id();
</script>

<svg viewBox="0 0 96 90" aria-hidden="true">
	<defs>
		<linearGradient id="{id}-shell" x1="0" y1="0" x2="0" y2="1">
			<stop stop-color="#ff9f52" />
			<stop offset="0.45" stop-color="#f2711d" />
			<stop offset="1" stop-color="#c2500c" />
		</linearGradient>
		<linearGradient id="{id}-handle" x1="0" y1="0" x2="1" y2="0">
			<stop stop-color="#ff9447" />
			<stop offset="0.5" stop-color="#e8651a" />
			<stop offset="1" stop-color="#b5480b" />
		</linearGradient>
		<linearGradient id="{id}-rubber" x1="0" y1="0" x2="0" y2="1">
			<stop stop-color="#454952" />
			<stop offset="1" stop-color="#17181c" />
		</linearGradient>
		<linearGradient id="{id}-steel" x1="0" y1="0" x2="0" y2="1">
			<stop stop-color="#f1f3f6" />
			<stop offset="0.5" stop-color="#a0a7af" />
			<stop offset="1" stop-color="#5c626a" />
		</linearGradient>
	</defs>

	<!-- The bit. -->
	<path d="M1 23.5 4 22.2h10v2.6H4Z" fill="url(#{id}-steel)" />
	<path d="M5.5 24.8 7 22.2M8.5 24.8 10 22.2M11.5 24.8 13 22.2" stroke="#5c626a" stroke-width="0.6" />

	<!-- The chuck, with its grip, and the clutch ring behind it. -->
	<path d="M29 15.5v16l-13-3.4q-2-.5-2-2.1v-5q0-1.6 2-2.1Z" fill="url(#{id}-rubber)" />
	<path d="M18 21.2 27 18.6M18 23.5h9M18 25.8l9 2.6" stroke="#5a5f68" stroke-width="0.8" />
	<rect x="12.5" y="21" width="2" height="5" rx="0.6" fill="url(#{id}-steel)" />
	<rect x="28.5" y="12.5" width="8" height="22" rx="2" fill="url(#{id}-rubber)" />
	<path d="M31 14v19M33.5 14v19" stroke="#5a5f68" stroke-width="0.9" />

	<!-- The trigger, behind the front of the handle. -->
	<rect x="48" y="39" width="11" height="12" rx="3.5" fill="#1d1f24" />

	<!-- The handle, flaring out at the foot to hold the battery. -->
	<path
		d="M55 37c1.5 9 3 17 4 24q.8 4-5 4.5-4 .5-4 3.5v3h40v-3q0-3-3-3.5-4-.5-4-4.5c-1-8-2.5-15-3.5-24Z"
		fill="url(#{id}-handle)"
	/>
	<!-- Its rubber grip, up the back. -->
	<path d="M72 39c1.5 8 2.5 15 3 21.5q.1 1.5 1.6 1.5H83c-1-8.5-2.5-16-3.5-23Z" fill="url(#{id}-rubber)" />

	<!-- The body: gearbox at the front, motor behind, a rubber cap on the end. -->
	<path d="M36 12l10-4.5q1-.5 2.5-.5H82c8 0 12 5 12 13v7c0 8-5 12-13 12H47l-11-3.5Z" fill="url(#{id}-shell)" />
	<path d="M78 7h3c8 0 13 5 13 13v7c0 8-5 12-13 12h-3c3.5-6 4-26 0-32Z" fill="url(#{id}-rubber)" />
	<path d="M47 8v31" stroke="#8a3a08" stroke-width="0.8" opacity="0.5" />
	<!-- Vents in the motor housing, and a sheen along the top. -->
	{#each [64, 67.5, 71] as x (x)}
		<rect {x} y="13" width="1.8" height="11" rx="0.9" fill="#5a2606" opacity="0.75" />
	{/each}
	<path d="M49 9h28" stroke="#ffd2ad" stroke-width="1.2" stroke-linecap="round" opacity="0.6" />

	<!-- The battery, with its charge lights. -->
	<path d="M46 72h48v15q0 3-3 3H49q-3 0-3-3Z" fill="url(#{id}-rubber)" />
	<rect x="46" y="72" width="48" height="1.5" fill="#000" opacity="0.4" />
	{#each [52, 56, 60] as x (x)}
		<rect {x} y="82" width="2.6" height="1.6" rx="0.5" fill="#5ee07c" />
	{/each}
	<rect x="64" y="82" width="2.6" height="1.6" rx="0.5" fill="#3a3e45" />
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
</style>
