<!--
	Warehouse pallet racking, with the projects standing on it, newest first.
	It's as many boards across as there's room for (up to three), and as many
	levels high as it takes to fit them all.

	Taking one down to look at adds a step to the browser's history, so Back
	(or a phone's back gesture) puts it back on the shelf.
-->
<script lang="ts">
	import { pushState } from '$app/navigation';
	import { page } from '$app/state';
	import type { Project } from '$lib/projects';
	import Board from './Board.svelte';
	import Viewer from './Viewer.svelte';

	let { projects }: { projects: Project[] } = $props();

	/** Each board's photo, by project, for the one taken down to fly from and back to. */
	const covers: Record<string, HTMLElement | undefined> = $state({});
	/** The project that's off the shelf, from taking it down until it's back. */
	let away = $state<string>();
	const open = $derived(projects.find((project) => project.id === page.state.project));
</script>

<div class="racking">
	<div class="frame">
		<ul class="levels">
			{#each projects as project, i (project.id)}
				<li class="slot">
					<Board
						{project}
						away={away === project.id}
						onopen={() => pushState('', { project: project.id })}
						bind:cover={covers[project.id]}
					/>
					<!-- A stock label on the beam, like any warehouse. -->
					<span class="tag" aria-hidden="true">{String(i + 1).padStart(3, '0')}</span>
				</li>
			{/each}
		</ul>

		<span class="post start" aria-hidden="true"></span>
		<span class="post end" aria-hidden="true"></span>
		<span class="floor" aria-hidden="true"></span>
	</div>
</div>

<Viewer project={open} origins={covers} bind:away onclose={() => history.back()} />

<style>
	.racking {
		container: racking / inline-size;
	}

	/* Sizes in cqi: hundredths of the racking's width. */
	.frame {
		--cols: 1;
		--post: clamp(12px, 1.5cqi, 18px);
		--beam: clamp(18px, 2.3cqi, 26px);
		--gap: clamp(16px, 3.6cqi, 44px);
		--headroom: clamp(30px, 5cqi, 56px);
		/* Under the bottom beam, down to the floor. */
		--foot: clamp(16px, 2.6cqi, 30px);
		position: relative;
		padding-bottom: var(--foot);
	}

	@container racking (min-width: 30rem) {
		.frame {
			--cols: 2;
		}
	}

	@container racking (min-width: 62rem) {
		.frame {
			--cols: 3;
		}
	}

	/* Each level a row; the beams run right across, from upright to upright. */
	.levels {
		display: grid;
		grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
		column-gap: var(--gap);
		margin: 0;
		padding: 0 calc(var(--post) + 0.75 * var(--gap));
		list-style: none;
		overflow-x: clip;
	}

	/* A board standing on the beam, with headroom above. */
	.slot {
		position: relative;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		align-items: center;
		padding-top: var(--headroom);
		padding-bottom: var(--beam);
	}

	/*
	 * Its stretch of beam, running out past both ends of the racking, which
	 * clips it to the uprights: so a level's beam goes the whole way across,
	 * even where there's nothing on it yet.
	 */
	.slot::after {
		content: '';
		position: absolute;
		bottom: 0;
		left: -100vw;
		right: -100vw;
		height: var(--beam);
		background: linear-gradient(#ffb460, #f68a1f 16%, #e8761a 55%, #c25d0c 88%, #7a3906);
		box-shadow: 0 7px 10px -5px rgb(0 0 0 / 0.6);
	}

	.tag {
		position: absolute;
		z-index: 1;
		bottom: calc(var(--beam) * 0.2);
		left: 50%;
		translate: -50%;
		display: flex;
		align-items: center;
		gap: 0.45em;
		box-sizing: border-box;
		height: calc(var(--beam) * 0.6);
		padding: 0 0.5em;
		border-radius: 1px;
		background: #f2eee3;
		box-shadow: 0 0 0 1px rgb(0 0 0 / 0.18);
		color: #1d1f24;
		font: 700 clamp(7px, 0.9cqi, 9px) / 1 ui-monospace, 'Cascadia Mono', Consolas, monospace;
		letter-spacing: 0.08em;
	}

	/* And a barcode. */
	.tag::after {
		content: '';
		width: 3.2em;
		height: 62%;
		background: repeating-linear-gradient(
			90deg,
			currentColor 0 1px,
			transparent 1px 2px,
			currentColor 2px 4px,
			transparent 4px 5px,
			currentColor 5px 6px,
			transparent 6px 8px
		);
	}

	/* Steel uprights, punched all the way up for the beams to hook into. */
	.post {
		position: absolute;
		z-index: 2;
		top: 0;
		bottom: 0;
		width: var(--post);
		border-radius: 1px;
		background:
			repeating-linear-gradient(transparent 0 7px, rgb(3 9 22 / 0.85) 7px 14px, transparent 14px 20px) 50% 0 /
				32% 100% no-repeat,
			linear-gradient(90deg, #14367a, #3b78e0 26%, #2e66c6 64%, #12306c);
		box-shadow: 4px 0 8px -2px rgb(0 0 0 / 0.45);
	}

	/* Capped at the top... */
	.post::before {
		content: '';
		position: absolute;
		top: -2px;
		left: -1px;
		right: -1px;
		height: 4px;
		border-radius: 1px;
		background: #1a3f86;
	}

	/* ...and bolted down on a base plate. */
	.post::after {
		content: '';
		position: absolute;
		bottom: 0;
		left: -4px;
		right: -4px;
		height: 5px;
		border-radius: 1px;
		background: linear-gradient(#8a919b, #4b5058);
	}

	.start {
		left: 0;
	}

	.end {
		right: 0;
	}

	/* The floor it stands on, painted with a safety line along the front. */
	.floor {
		position: absolute;
		top: 100%;
		left: calc(-1 * var(--gap));
		right: calc(-1 * var(--gap));
		height: 12px;
		border-radius: 0 0 2px 2px;
		background:
			repeating-linear-gradient(-45deg, #f2c230 0 9px, #17191d 9px 18px) 0 0 / 100% 4px no-repeat,
			linear-gradient(#2b2f37, #14171c);
		box-shadow: 0 10px 18px -6px rgb(0 0 0 / 0.6);
	}
</style>
