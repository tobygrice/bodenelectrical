<!-- A multimeter in a yellow holster, standing up, reading mains voltage. Sits on its bottom edge. -->
<script lang="ts">
	const id = $props.id();
</script>

<svg viewBox="0 0 48 88" aria-hidden="true">
	<defs>
		<linearGradient id="{id}-holster" x1="0" y1="0" x2="1" y2="0">
			<stop stop-color="#d99a00" />
			<stop offset="0.35" stop-color="#ffc21a" />
			<stop offset="1" stop-color="#c98b00" />
		</linearGradient>
		<linearGradient id="{id}-screen" x1="0" y1="0" x2="0" y2="1">
			<stop stop-color="#b9c9b0" />
			<stop offset="1" stop-color="#93a68b" />
		</linearGradient>
	</defs>

	<rect x="1" y="1" width="46" height="87" rx="7" fill="url(#{id}-holster)" />
	<rect x="6" y="6" width="36" height="77" rx="4" fill="#24272d" />
	<!-- Display. -->
	<rect x="9" y="10" width="30" height="16" rx="1.5" fill="url(#{id}-screen)" />
	<text
		x="36"
		y="22.5"
		text-anchor="end"
		font-family="ui-monospace, monospace"
		font-size="10.5"
		font-weight="700"
		fill="#1e2a1c">240</text
	>
	<text x="12" y="15.5" font-family="system-ui, sans-serif" font-size="4" font-weight="700" fill="#1e2a1c">V~</text>
	<!-- Buttons. -->
	<rect x="9" y="30" width="8" height="3.5" rx="1" fill="#4a4f57" />
	<rect x="20" y="30" width="8" height="3.5" rx="1" fill="#4a4f57" />
	<rect x="31" y="30" width="8" height="3.5" rx="1" fill="#4a4f57" />
	<!-- Dial. -->
	<circle cx="24" cy="51" r="11" fill="#3a3f47" />
	<circle cx="24" cy="51" r="8" fill="#17191d" />
	<path d="M24 51 19 44" stroke="#f3f4f6" stroke-width="2.4" stroke-linecap="round" />
	<circle cx="24" cy="51" r="1.6" fill="#f3f4f6" />
	<!-- Sockets for the leads. -->
	<circle cx="13" cy="74" r="3" fill="#0d0e10" stroke="#5b6068" stroke-width="0.8" />
	<circle cx="24" cy="74" r="3" fill="#0d0e10" stroke="#c7372f" stroke-width="0.8" />
	<circle cx="35" cy="74" r="3" fill="#0d0e10" stroke="#5b6068" stroke-width="0.8" />
	<!-- Sheen on the holster. -->
	<rect x="3" y="4" width="2" height="80" rx="1" fill="#fff" opacity="0.25" />
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
</style>
