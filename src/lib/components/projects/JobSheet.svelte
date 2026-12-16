<!--
	Every job, on a job sheet on a clipboard, hung on a nail in the wall under
	the shelf, with a label lettered beside it saying what it's for. For
	phones, where the shelf shows one project at a time: it's taken down to
	pick one from when clicked (see JobList.svelte), and while it's down, the
	nail's left bare.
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

<button class="hanging" type="button" aria-haspopup="dialog" onclick={onopen}>
	<span class="hold">
		<HungSheet {projects} {away} bind:swing />
	</span>
	<span class="label">
		<span class="title"><span class="coarse">Tap</span><span class="fine">Click</span> to see all {projects.length} jobs</span>
		<span class="meta">Pick one to jump straight to it</span>
	</span>
</button>

<style>
	.hanging {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 1.1rem;
		width: 100%;
		margin: 0;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}

	/* Ringed on the clipboard instead (see HungSheet.svelte). */
	.hanging:focus-visible {
		outline: none;
	}

	.hold {
		flex: none;
		display: block;
		width: 8rem;
	}

	/*
	 * Lettered on the wall, like the frames' labels (see Frame.svelte). Kept
	 * narrow: wrapped, it'd otherwise take all the room going, and push the
	 * clipboard off to the side, where they should sit together, centred.
	 */
	.label {
		display: grid;
		gap: 0.5rem;
		width: max-content;
		max-width: 10rem;
		text-wrap: balance;
	}

	.title {
		color: #eef2f8;
		font: 600 clamp(0.95rem, 0.85rem + 0.4cqi, 1.1rem) / 1.25 var(--font-display);
		font-stretch: 104%;
		transition: color 0.2s;
	}

	.meta {
		color: #7f9cc9;
		font: 600 0.66rem / 1.6 var(--font-display);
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

	.hanging:focus-visible .title {
		color: #29a8ef;
	}

	@media (hover: hover) {
		.hanging:hover .title {
			color: #29a8ef;
		}
	}
</style>
