<!--
	Every job, on a job sheet on a clipboard, hung on a nail in the wall under
	the shelf, with a label lettered beside it saying what it's for. For
	phones, where the shelf shows one project at a time: it's taken down to
	pick one from when clicked (see JobList.svelte), and while it's down, the
	nail's left bare.
-->
<script lang="ts">
	import type { Project } from '$lib/projects';
	import Clipboard, { HOLE_TOP } from './props/Clipboard.svelte';

	interface Props {
		projects: Project[];
		/** Whether it's off its nail, being looked at. */
		away: boolean;
		onopen: () => void;
	}

	let { projects, away, onopen }: Props = $props();

	/** How many of them can be made out on the sheet, from across the room. */
	const SEEN = 6;
</script>

<button class="hanging" class:away type="button" aria-haspopup="dialog" onclick={onopen}>
	<span class="hook" style:--hole="{HOLE_TOP}cqi" aria-hidden="true">
		<span class="nail"></span>
		<span class="swing">
			<Clipboard as="span">
				<span class="sheet">
					<span class="heading">Job sheet</span>
					{#each projects.slice(0, SEEN) as project, i (project.id)}
						<span class="row">
							<span class="no">{i + 1}</span>
							<span class="job">{project.title}</span>
						</span>
					{/each}
				</span>
			</Clipboard>
		</span>
	</span>
	<span class="label">
		<span class="title">Tap to see all {projects.length} jobs</span>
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

	.hanging:focus-visible {
		outline: none;
	}

	/* Sizes in cqi, in here: hundredths of the clipboard's width. */
	.hook {
		position: relative;
		flex: none;
		display: block;
		width: 8rem;
		container-type: inline-size;
	}

	/* In the wall, through the hole in the clip's lever. */
	.nail {
		position: absolute;
		z-index: 1;
		top: var(--hole);
		left: 50%;
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 30%, #f1f3f6, #9aa1ab 40%, #3d424a 75%);
		box-shadow: 1px 2px 2px rgb(0 0 0 / 0.6);
		translate: -50% -50%;
	}

	/* Hung a little crooked, from the nail. */
	.swing {
		display: block;
		rotate: -3deg;
		transform-origin: 50% var(--hole);
	}

	/* Taken down to look at: the nail's left bare till it's back. */
	.away .swing {
		visibility: hidden;
	}

	/* What's on the sheet, too small to read from here, but it looks the part. */
	.sheet {
		display: flex;
		flex-direction: column;
		height: 118cqi;
		overflow: hidden;
		padding: 6cqi 6cqi 0;
	}

	.heading {
		padding-bottom: 3cqi;
		border-bottom: 0.8cqi solid #2871ed;
		color: #2871ed;
		font: 800 7cqi / 1 var(--font-display);
		font-stretch: 125%;
		letter-spacing: 0.12em;
		text-align: center;
		text-transform: uppercase;
	}

	.row {
		display: flex;
		gap: 3cqi;
		padding: 4cqi 0 2.4cqi;
		border-bottom: 1px solid rgb(40 113 237 / 0.25);
		font: 500 6.2cqi / 1.2 var(--font-body);
		white-space: nowrap;
	}

	.no {
		flex: none;
		width: 4cqi;
		color: #8a93a3;
		font-variant-numeric: tabular-nums;
	}

	.job {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	/* Lettered on the wall, like the frames' labels (see Frame.svelte). */
	/*
	 * Kept narrow: wrapped, it'd otherwise take all the room going, and push
	 * the clipboard off to the side, where they should sit together, centred.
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

	.hanging:focus-visible .swing {
		outline: 2px solid #29a8ef;
		outline-offset: 4px;
	}

	.hanging:focus-visible .title {
		color: #29a8ef;
	}

	@media (hover: hover) {
		.hanging:hover .swing {
			animation: sway 1.4s ease-in-out;
		}

		.hanging:hover .title {
			color: #29a8ef;
		}
	}

	/* Knocked, it swings on the nail, and settles. */
	@keyframes sway {
		20% {
			rotate: 1.5deg;
		}
		42% {
			rotate: -6deg;
		}
		62% {
			rotate: -1deg;
		}
		80% {
			rotate: -4deg;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.hanging:hover .swing {
			animation: none;
		}
	}
</style>
