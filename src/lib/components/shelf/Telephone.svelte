<!-- An old, yellowed rotary desk telephone. Sits on its bottom edge. -->
<script lang="ts">
	const id = $props.id();

	/** Ten finger holes round the dial, leaving a gap at the finger stop on the right. */
	const holes = Array.from({ length: 10 }, (_, k) => {
		const a = ((310 - k * 30) * Math.PI) / 180;
		return { x: 50 + 10.5 * Math.cos(a), y: 52 + 10.5 * Math.sin(a) };
	});
</script>

<svg viewBox="0 0 100 76" aria-hidden="true">
	<defs>
		<linearGradient id="{id}-body" x1="0" y1="0" x2="0" y2="1">
			<stop stop-color="#ecdca2" />
			<stop offset="1" stop-color="#c3a75f" />
		</linearGradient>
		<linearGradient id="{id}-handset" x1="0" y1="0" x2="0" y2="1">
			<stop stop-color="#f2e3ae" />
			<stop offset="1" stop-color="#c9ae6a" />
		</linearGradient>
	</defs>

	<!-- Curly cord, trailing off behind the shelf. -->
	<path
		d="M84 60q5-3 7 1t5 1 4 4"
		fill="none"
		stroke="#b39853"
		stroke-width="1.6"
		stroke-linecap="round"
	/>

	<rect x="6" y="68" width="88" height="8" rx="3" fill="#a48a4c" />
	<path d="M12 70 22 36q2-6 9-6h38q7 0 9 6l10 34Z" fill="url(#{id}-body)" />
	<!-- Age stains. -->
	<ellipse cx="30" cy="58" rx="7" ry="4" fill="#8a6a2a" opacity="0.1" />
	<ellipse cx="72" cy="44" rx="5" ry="3" fill="#8a6a2a" opacity="0.08" />

	<!-- Cradle. -->
	<path d="M24 32 22 21h10l-1 9ZM76 32l2-11H68l1 9Z" fill="#d6be7e" />

	<path
		d="M4 20Q3 9 15 10q35-3 70 0 12-1 11 10 0 7-9 5-5-1-7-5-30-4-60 0-2 4-7 5-9 2-9-5Z"
		fill="url(#{id}-handset)"
		stroke="#9c8448"
		stroke-width="0.8"
	/>

	<!-- Rotary dial. -->
	<circle cx="50" cy="52" r="15" fill="#f3e7bf" stroke="#9c8448" />
	{#each holes as hole, i (i)}
		<circle cx={hole.x} cy={hole.y} r="2.6" fill="#5e4e2c" stroke="#d9c690" stroke-width="0.6" />
	{/each}
	<circle cx="50" cy="52" r="5" fill="#e3cf8d" stroke="#9c8448" stroke-width="0.8" />
	<rect x="47.5" y="51" width="5" height="2" rx="0.5" fill="#fbf6e6" />
	<path d="M61.6 55.1 64.9 56" stroke="#7d7d7d" stroke-width="1.6" stroke-linecap="round" />
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
</style>
