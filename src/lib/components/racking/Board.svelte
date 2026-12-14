<!--
	A project on the racking: its cover photo, mounted on a black board with
	the title printed beneath, leaning back against the rack. It's taken down
	to look at when clicked (see Viewer.svelte).
-->
<script lang="ts">
	import type { Project } from '$lib/projects';
	import { BOARD_SIZES } from './sizes';

	interface Props {
		project: Project;
		/** Whether it's off the shelf, being looked at: it leaves a gap. */
		away: boolean;
		onopen: () => void;
		/** Its photo, for the one taken down to fly from and back to. */
		cover?: HTMLElement;
	}

	let { project, away, onopen, cover = $bindable() }: Props = $props();
	const photo = $derived(project.photos[0]);
</script>

<button class="board" class:away type="button" aria-haspopup="dialog" onclick={onopen}>
	<span class="photo" bind:this={cover}>
		<enhanced:img class="cover" src={photo.picture} alt="" sizes={BOARD_SIZES} loading="lazy" />
	</span>
	<span class="title">{project.title}</span>
	<span class="meta">
		{project.when}{#if project.location}<span class="dot" aria-hidden="true"></span>{project.location}{/if}
	</span>
</button>

<style>
	.board {
		box-sizing: border-box;
		display: grid;
		width: 100%;
		max-width: 24rem;
		margin: 0;
		/* The board's edge, around the photo; deeper below, for the title. */
		padding: clamp(5px, 1.2cqi, 8px) clamp(5px, 1.2cqi, 8px) 0.85rem;
		border: 0;
		border-radius: 3px;
		background: linear-gradient(#23262c, #121418 40%, #0c0d10);
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 0.1),
			inset 0 -2px 0 rgb(0 0 0 / 0.5),
			0 2px 2px rgb(0 0 0 / 0.5),
			0 18px 22px -14px rgb(0 0 0 / 0.85);
		color: #eef2f8;
		font: inherit;
		text-align: left;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
		/* Leaning back against the rack, its top a little further away. */
		transform-origin: 50% 100%;
		transform: perspective(50rem) rotateX(4deg);
		transition:
			transform 0.3s cubic-bezier(0.3, 0.7, 0.4, 1.3),
			box-shadow 0.3s;
	}

	/* Lifted a touch and stood up straight, ready to take down. */
	.board:focus-visible {
		outline: 2px solid #29a8ef;
		outline-offset: 5px;
		transform: translateY(-6px) perspective(50rem) rotateX(0deg);
	}

	@media (hover: hover) {
		.board:hover {
			transform: translateY(-6px) perspective(50rem) rotateX(0deg);
			box-shadow:
				inset 0 1px 0 rgb(255 255 255 / 0.1),
				inset 0 -2px 0 rgb(0 0 0 / 0.5),
				0 2px 2px rgb(0 0 0 / 0.4),
				0 26px 28px -16px rgb(0 0 0 / 0.85);
		}
	}

	.away {
		visibility: hidden;
	}

	.photo {
		display: block;
		aspect-ratio: 4 / 3;
		overflow: hidden;
		border-radius: 1px;
		background: #0b1120;
	}

	.cover {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	/* Printed on the board. */
	.title {
		margin: 0.7rem 0.15rem 0.35rem;
		font: 600 clamp(0.9rem, 0.8rem + 0.6cqi, 1.05rem) / 1.2 var(--font-display);
		font-stretch: 104%;
	}

	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.3rem 0.55rem;
		margin: 0 0.15rem;
		color: #7f9cc9;
		font: 600 0.66rem / 1.2 var(--font-display);
		font-stretch: 125%;
		letter-spacing: 0.16em;
		text-transform: uppercase;
	}

	.dot {
		width: 3px;
		height: 3px;
		border-radius: 50%;
		background: #3d86f5;
	}

	@media (prefers-reduced-motion: reduce) {
		.board {
			transition: none;
		}
	}
</style>
