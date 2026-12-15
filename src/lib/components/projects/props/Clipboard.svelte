<!--
	A clipboard: a hardboard board, a steel clip across its top with a hole
	in its lever to hang it up by, and a sheet of paper under the clip, with
	whatever's on it (its children). It's as wide as it's given, and
	everything on the board scales with that (cqi, inside, is hundredths of
	the board's width); it's as tall as what's on the paper, or as it's let be.
-->
<script module lang="ts">
	/** Where the hole in the clip's lever is, down from its top (cqi), centred across it. */
	export const HOLE_TOP = 5.32;
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** `span` inside a button, where only phrasing content's allowed. */
		as?: 'div' | 'span';
		children: Snippet;
	}

	let { as = 'div', children }: Props = $props();
	const id = $props.id();
</script>

<svelte:element this={as} class="clipboard">
	<svelte:element this={as} class="board">
		<svelte:element this={as} class="paper">
			{@render children()}
		</svelte:element>

		<svg class="clip" viewBox="0 0 100 36" aria-hidden="true">
			<defs>
				<linearGradient id="{id}-plate" x1="0" y1="0" x2="0" y2="1">
					<stop stop-color="#f4f6f8" />
					<stop offset="0.35" stop-color="#c2c8cf" />
					<stop offset="0.6" stop-color="#8e959f" />
					<stop offset="1" stop-color="#b9bfc7" />
				</linearGradient>
				<linearGradient id="{id}-lever" x1="0" y1="0" x2="1" y2="0">
					<stop stop-color="#7c838d" />
					<stop offset="0.45" stop-color="#eef1f4" />
					<stop offset="1" stop-color="#868d97" />
				</linearGradient>
			</defs>

			<!-- Its shadow on the paper. -->
			<rect x="5" y="17.5" width="90" height="17" rx="4" fill="#000" opacity="0.28" />
			<!-- The lever, curling up off the plate, with the hole (at HOLE_TOP) to hang it by. -->
			<path
				d="M33 17C35 8 40 3 50 3s15 5 17 14ZM45.5 6.5h9a3 3 0 0 1 0 6h-9a3 3 0 0 1 0-6Z"
				fill="url(#{id}-lever)"
				fill-rule="evenodd"
			/>
			<!-- The plate, holding the paper down, its top edge catching the light. -->
			<rect x="4" y="15" width="92" height="17" rx="3.5" fill="url(#{id}-plate)" />
			<path d="M7.5 15.6h85" stroke="#fff" stroke-width="0.9" opacity="0.85" />
			<!-- Rivets. -->
			<circle cx="11" cy="23.5" r="2.1" fill="#6c737d" />
			<circle cx="89" cy="23.5" r="2.1" fill="#6c737d" />
			<circle cx="10.4" cy="22.9" r="0.8" fill="#e8ebef" />
			<circle cx="88.4" cy="22.9" r="0.8" fill="#e8ebef" />
		</svg>
	</svelte:element>
</svelte:element>

<style>
	.clipboard {
		container-type: inline-size;
		display: flex;
		flex-direction: column;
		min-height: 0;
	}

	/* Hardboard, catching the light at its top left; room above it for the lever. */
	.board {
		position: relative;
		flex: 1 1 auto;
		min-height: 0;
		display: flex;
		flex-direction: column;
		margin-top: 7cqi;
		padding: 8cqi 4.5cqi 5.5cqi;
		border-radius: 3.5cqi;
		background:
			radial-gradient(120% 70% at 25% 0%, rgb(255 255 255 / 0.1), transparent 60%),
			linear-gradient(165deg, #93643d, #774b28 50%, #5b3819);
		box-shadow:
			inset 0 0 0 1px rgb(0 0 0 / 0.3),
			inset 1px 1px 0 rgb(255 255 255 / 0.18),
			0 14px 24px -12px rgb(0 0 0 / 0.85);
	}

	.paper {
		flex: 1 1 auto;
		min-height: 0;
		display: flex;
		flex-direction: column;
		background: linear-gradient(#f6f3ec, #ece7dc);
		box-shadow:
			0 0 0 1px rgb(0 0 0 / 0.06),
			0 1px 2px rgb(0 0 0 / 0.35);
		color: #1d2433;
	}

	/* Over the top of the paper, its lever sticking up past the board. */
	.clip {
		position: absolute;
		z-index: 1;
		top: -7cqi;
		left: 50%;
		display: block;
		width: 56cqi;
		height: auto;
		translate: -50% 0;
	}
</style>
