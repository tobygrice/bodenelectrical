<!--
	The Boden Electrical logo (from assets/boden-electrical-dark.svg) without its
	background panel, with the viewBox cropped to the artwork. `stacked` puts the
	emblem on its own line, centred above the wordmark, with no divider (as in
	assets/boden-electrical-stacked-dark.svg), for narrow spaces.
-->
<script lang="ts">
	import site from '#content/site.ts';

	interface Props {
		/** The emblem over the wordmark, rather than beside it. */
		stacked?: boolean;
	}

	let { stacked = false }: Props = $props();
	const id = $props.id();

	/*
	 * Where everything goes. The artwork is drawn in the original logo's
	 * coordinates: the emblem spans x 55–364, y 44–360, and the wordmark
	 * x 559–1446, y 80–287. Stacked, the emblem is centred over the wordmark,
	 * a little over half a capital's height above it.
	 */
	const layout = $derived(
		stacked
			? { viewBox: '557 -2 891 599', emblem: 'translate(793 -44)', wordmark: 'translate(0 308)' }
			: { viewBox: '56 24 1395 356', emblem: 'translate(3 0)', wordmark: 'translate(3 18.5)' }
	);
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox={layout.viewBox}
	role="img"
	aria-labelledby="{id}-title"
>
	<title id="{id}-title">{site.name}</title>
	<defs>
		<linearGradient id="{id}-blue" x1="0" y1="0" x2="1" y2="1">
			<stop stop-color="#347ff5" />
			<stop offset="1" stop-color="#2871ed" />
		</linearGradient>
		<linearGradient id="{id}-white" x1="0" y1="0" x2="0" y2="1">
			<stop stop-color="#ffffff" />
			<stop offset="1" stop-color="#f6f7fa" />
		</linearGradient>
	</defs>
	<g transform={layout.emblem}>
		<path
			fill="url(#{id}-blue)"
			d="M114 44H296C337 44 364 66 364 101C364 139 341 166 300 166C278 166 252 157 232 152C278 148 299 144 299 121C299 106 291 98 276 98H166L144 169H204L55 360L106 216H58Z"
		/>
		<path
			fill="url(#{id}-white)"
			d="M228 170H274C328 170 363 200 363 246C363 309 317 349 254 349H89L136 289H250C273 289 288 274 288 252C288 231 275 218 253 218H190Z"
		/>
	</g>
	{#if !stacked}
		<path d="M463 26V378" fill="none" stroke="#29a8ef" stroke-width="3" />
	{/if}
	<g transform={layout.wordmark}>
		<g fill="url(#{id}-white)" fill-rule="evenodd">
			<path
				d="M559 80H667C692 80 704 91 704 115C704 129 700 137 690 143C701 148 706 157 706 171C706 195 694 207 669 207H559ZM593 109V131H660C666 131 669 127 669 120C669 113 666 109 660 109ZM593 155V178H662C669 178 672 174 672 166C672 159 669 155 662 155Z"
			/>
			<path
				d="M776 80H863C888 80 900 92 900 117V170C900 195 888 207 863 207H776C752 207 740 195 740 170V117C740 92 752 80 776 80ZM787 110C779 110 774 115 774 123V163C774 172 779 177 787 177H852C861 177 865 172 865 163V123C865 115 861 110 852 110Z"
			/>
			<path
				d="M936 80H1045C1072 80 1086 94 1086 120V167C1086 194 1072 207 1045 207H936ZM969 110V177H1036C1046 177 1051 172 1051 161V126C1051 116 1046 110 1036 110Z"
			/>
			<path d="M1123 128H1242V156H1157V178H1258V207H1123Z" />
			<path d="M1296 80H1329L1410 160V80H1444V207H1409L1329 128V207H1296Z" />
		</g>
		<path fill="url(#{id}-blue)" d="M1123 81H1257V110H1123Z" />
		<g fill="url(#{id}-blue)" fill-rule="evenodd">
			<path d="M559 244H601V253H570V261H599V270H570V278H601V287H559Z" />
			<path d="M656 244H667V278H695V287H656Z" />
			<path d="M747 244H789V253H758V261H787V270H758V278H789V287H747Z" />
			<path
				d="M856 244H875Q890 244 890 259V262H879V258Q879 253 874 253H858Q853 253 853 258V273Q853 278 858 278H874Q879 278 879 273V269H890V273Q890 287 875 287H856Q841 287 841 273V259Q841 244 856 244Z"
			/>
			<path d="M939 244H984V253H967V287H956V253H939Z" />
			<path
				d="M1036 244H1067Q1082 244 1082 257V260Q1082 270 1073 273L1084 287H1071L1061 274H1047V287H1036ZM1047 253V265H1065Q1071 265 1071 260V258Q1071 253 1065 253Z"
			/>
			<path d="M1137 244H1148V287H1137Z" />
			<path
				d="M1217 244H1236Q1251 244 1251 259V262H1240V258Q1240 253 1235 253H1219Q1214 253 1214 258V273Q1214 278 1219 278H1235Q1240 278 1240 273V269H1251V273Q1251 287 1236 287H1217Q1202 287 1202 273V259Q1202 244 1217 244Z"
			/>
			<path d="M1321 244H1336L1357 287H1344L1340 278H1317L1313 287H1301ZM1321 269H1336L1328.5 253Z" />
			<path d="M1406 244H1417V278H1446V287H1406Z" />
		</g>
	</g>
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
</style>
