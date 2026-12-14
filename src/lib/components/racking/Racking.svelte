<!--
	Warehouse pallet racking, with the projects standing on it, newest first.
	It's as many boards across as there's room for (up to three), and as many
	levels high as it takes to fit them all, with a beam over the top. It
	stands on the floor at the foot of the page (Floor.svelte), so it's the
	last thing in its section.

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
		<span class="beam top" aria-hidden="true"></span>
		<ul class="levels">
			{#each projects as project (project.id)}
				<li class="slot">
					<Board
						{project}
						away={away === project.id}
						onopen={() => pushState('', { project: project.id })}
						bind:cover={covers[project.id]}
					/>
				</li>
			{/each}
		</ul>

		<span class="post start" aria-hidden="true"></span>
		<span class="post end" aria-hidden="true"></span>
		<!-- Caught in the floor's gloss: see Floor.svelte. -->
		<span class="reflection" aria-hidden="true"></span>
	</div>
</div>

<Viewer project={open} origins={covers} bind:away onclose={() => history.back()} />

<style>
	.racking {
		container: racking / inline-size;
		/* Keeps the uprights' z-index in here, under the menu shelf. */
		isolation: isolate;
		/* Standing a little way out from the wall, on the floor rather than at its back edge. */
		margin-bottom: calc(-1 * var(--floor-inset, 0px));
	}

	/* Sizes in cqi: hundredths of the racking's width. */
	.frame {
		--cols: 1;
		--post: clamp(12px, 1.4cqi, 17px);
		--beam: clamp(15px, 1.9cqi, 22px);
		--gap: clamp(16px, 3.6cqi, 44px);
		--headroom: clamp(30px, 5cqi, 56px);
		/* How far the uprights stand up past the top beam. */
		--overhang: clamp(10px, 1.6cqi, 18px);
		/* Under the bottom beam, down to the floor. */
		--foot: clamp(14px, 2.2cqi, 26px);
		position: relative;
		padding: calc(var(--overhang) + var(--beam)) 0 var(--foot);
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
	 * Powder-coated box-section beams: a lit top edge, the step the boards sit
	 * on, then the face, shading off underneath.
	 */
	.beam,
	.slot::after {
		height: var(--beam);
		background: linear-gradient(
			#ffb867 0 1px,
			#f08a2c 1px 16%,
			#b9600f 16% calc(16% + 1px),
			#ec7d20 calc(16% + 1px) 40%,
			#e07219 75%,
			#c45f10 calc(100% - 1px),
			#7d3a07 calc(100% - 1px)
		);
		box-shadow: 0 6px 9px -6px rgb(0 0 0 / 0.55);
	}

	/*
	 * Each board's stretch of beam, running out past both ends of the racking,
	 * which clips it to the uprights: so a level's beam goes the whole way
	 * across, even where there's nothing on it yet.
	 */
	.slot::after {
		content: '';
		position: absolute;
		bottom: 0;
		left: -100vw;
		right: -100vw;
	}

	/* And one over the top. */
	.top {
		position: absolute;
		top: var(--overhang);
		left: 0;
		right: 0;
	}

	/*
	 * Steel uprights: a flat face between two folded-back flanges, punched all
	 * the way up for the beams to hook into.
	 */
	.post {
		position: absolute;
		z-index: 2;
		top: 0;
		bottom: 0;
		width: var(--post);
		background:
			repeating-linear-gradient(transparent 0 5px, rgb(4 12 32 / 0.75) 5px 9px, transparent 9px 12px) 50% 0 / 2px 100%
				no-repeat,
			linear-gradient(
				90deg,
				#173c8c,
				#2453b4 1px 18%,
				#3368d6 18% 50%,
				#2c5fca 50% 82%,
				#163a86 82%
			);
		box-shadow: 3px 0 6px -2px rgb(0 0 0 / 0.4);
	}

	/* Capped at the top... */
	.post::before {
		content: '';
		position: absolute;
		top: -2px;
		left: 0;
		right: 0;
		height: 3px;
		border-radius: 2px 2px 0 0;
		background: #15181d;
	}

	/* ...and bolted down on a galvanised base plate. */
	.post::after {
		content: '';
		position: absolute;
		bottom: 0;
		left: -3px;
		right: -3px;
		height: 4px;
		border-radius: 1px 1px 0 0;
		background: linear-gradient(#d3d7dc 0 1px, #9aa0a8 1px, #6b7079);
	}

	.start {
		left: 0;
	}

	.end {
		right: 0;
	}

	/*
	 * Mirrored, softly, in the resin under it: the uprights as long blue
	 * streaks, the bottom beam as an orange band, and a little shadow where
	 * each upright stands.
	 */
	.reflection {
		position: absolute;
		top: 100%;
		left: 0;
		right: 0;
		/* Down to the front edge of the floor. */
		height: calc(var(--floor-height) - var(--floor-inset));
		pointer-events: none;
		opacity: 0.38;
		filter: blur(3px);
		mask-image: linear-gradient(black, transparent);
		background:
			radial-gradient(closest-side, rgb(0 0 0 / 0.9), transparent) calc(var(--post) / 2 - 1rem) -0.3rem / 2rem
				0.6rem no-repeat,
			radial-gradient(closest-side, rgb(0 0 0 / 0.9), transparent) right calc(var(--post) / 2 - 1rem) top -0.3rem /
				2rem 0.6rem no-repeat,
			linear-gradient(#3368d6, #3368d6) left top / var(--post) 100% no-repeat,
			linear-gradient(#3368d6, #3368d6) right top / var(--post) 100% no-repeat,
			linear-gradient(rgb(224 114 25 / 0.55), rgb(224 114 25 / 0)) 0 var(--foot) / 100% calc(1.6 * var(--beam)) no-repeat;
	}
</style>
