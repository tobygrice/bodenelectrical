<!--
	The job sheet, hung on the wall over the last shelf where a frame would
	stand, for when the shelves are stacked and there are more projects than
	fit on them. It's taken down when clicked (see JobList.svelte), to pick
	any of them from, on the shelves or not; while it's down, the nail's
	left bare. Across the room, the jobs that can be made out on it are the
	last few, down to the very last: the ones the shelves run out before.

	Laid out in its place's three rows (see Shelving.svelte), like a frame:
	the clipboard, the plank (which the place draws), and a label lettered on
	the wall under the plank.
-->
<script lang="ts">
	import type { Project } from '#lib/projects/index.ts';
	import HungSheet from './HungSheet.svelte';

	interface Props {
		projects: Project[];
		/** Whether it's off its nail, being looked at. */
		away: boolean;
		onopen: () => void;
		/** The clipboard, for it to be taken down from (see JobList.svelte). */
		swing?: HTMLElement;
	}

	let { projects, away, onopen, swing = $bindable() }: Props = $props();
</script>

<button class="pinned" type="button" aria-haspopup="dialog" onclick={onopen}>
	<span class="wall">
		<span class="hold">
			<HungSheet {projects} seen="last" {away} tilt={-2} bind:swing />
		</span>
	</span>
	<span class="label">
		<span class="title"><span class="coarse">Tap</span><span class="fine">Click</span> to see all {projects.length} jobs</span>
		<span class="meta">Pick one to take a look</span>
	</span>
</button>

<style>
	/* All three of its place's rows, over the plank in the middle one. */
	.pinned {
		position: relative;
		z-index: 1;
		grid-row: 1 / -1;
		grid-column: 1;
		display: grid;
		grid-template-rows: subgrid;
		justify-items: center;
		width: 100%;
		margin: 0;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: center;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}

	/* Ringed on the clipboard instead (see HungSheet.svelte). */
	.pinned:focus-visible {
		outline: none;
	}

	/*
	 * Where a frame would stand: as tall as the frames along the shelf, and
	 * no taller, however tall the clipboard would like to be (`size`).
	 */
	.wall {
		grid-row: 1;
		align-self: stretch;
		display: block;
		width: 100%;
		contain: size;
	}

	/*
	 * Hung a little above the frames' tops, clear of the plank, and as wide
	 * as a clipboard that tall would be: the same shape as the one on phones
	 * (see SheetPreview.svelte), a real clipboard's.
	 */
	.hold {
		display: block;
		height: calc(100% + 0.65rem);
		aspect-ratio: 100 / 138.5;
		margin: -1.25rem auto 0;
	}

	/* Lettered on the wall under the plank, like the frames' labels (see Frame.svelte). */
	.label {
		grid-row: 3;
		display: grid;
		justify-items: center;
		align-content: start;
		gap: 0.35rem;
		max-width: 88%;
		padding: 0.9rem 0 var(--between);
	}

	.title {
		color: #eef2f8;
		font: 600 clamp(0.95rem, 0.85rem + 0.4cqi, 1.1rem) / 1.25 var(--font-display);
		font-stretch: 104%;
		text-wrap: balance;
		transition: color 0.2s;
	}

	.meta {
		color: #7f9cc9;
		font: 600 0.66rem / 1.2 var(--font-display);
		font-stretch: 125%;
		letter-spacing: 0.16em;
		text-transform: uppercase;
	}

	/* Tapped, on a touchscreen; clicked, with a mouse. */
	.fine {
		display: none;
	}

	@media (pointer: fine) {
		.fine {
			display: inline;
		}

		.coarse {
			display: none;
		}
	}

	.pinned:focus-visible .title {
		color: #29a8ef;
	}

	@media (hover: hover) {
		.pinned:hover .title {
			color: #29a8ef;
		}
	}
</style>
