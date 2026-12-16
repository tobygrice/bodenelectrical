<!--
	A project on the shelf: its cover photo in a black frame with a cream mat,
	standing on the plank against the wall, with its title lettered on the
	wall under the plank (like the menu shelf's labels). It's taken down to
	look at when clicked (see Viewer.svelte).

	Laid out in its place's three rows (see Shelving.svelte): the frame, the
	plank (which the place draws), and the label.
-->
<script lang="ts">
	import type { Project } from '#lib/projects/index.ts';
	import { FRAME_SIZES } from './sizes';

	interface Props {
		project: Project;
		/** Whether its photo's out, being looked at: the frame stays, empty, for it to go back into. */
		away: boolean;
		onopen: () => void;
		/** Its photo, for the one taken down to fly from and back to. */
		cover?: HTMLElement;
	}

	let { project, away, onopen, cover = $bindable() }: Props = $props();
	const photo = $derived(project.photos[0]);
</script>

<button class="item" class:away type="button" aria-haspopup="dialog" onclick={onopen}>
	<span class="frame">
		<span class="mat">
			<span class="photo" bind:this={cover}>
				<enhanced:img class="cover" src={photo.picture} alt="" sizes={FRAME_SIZES} loading="lazy" />
			</span>
		</span>
	</span>
	<span class="label">
		<span class="title">{project.title}</span>
		<span class="meta">
			{project.when}{#if project.location}<span class="dot" aria-hidden="true"></span>{project.location}{/if}
		</span>
	</span>
</button>

<style>
	/* All three of its place's rows, over the plank in the middle one. */
	.item {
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

	.item:focus-visible {
		outline: none;
	}

	/*
	 * Black moulding, catching the light along its top and left edges. It
	 * stands at the back of the plank, leaning on the wall.
	 */
	.frame {
		position: relative;
		grid-row: 1;
		align-self: end;
		box-sizing: border-box;
		display: block;
		width: 88%;
		max-width: 23rem;
		padding: var(--moulding);
		border-radius: 2px;
		background: linear-gradient(150deg, #3a3e45, #15171b 28%, #0b0c0f 70%, #1d1f24);
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.06),
			inset 1px 1px 0 rgb(255 255 255 / 0.12),
			0 1px 1px rgb(0 0 0 / 0.6),
			0 18px 26px -16px rgb(0 0 0 / 0.9);
		transition:
			transform 0.3s cubic-bezier(0.3, 0.7, 0.4, 1.3),
			box-shadow 0.3s;
	}

	/* Bevelled into the frame, with the photo set into it. */
	.mat {
		display: block;
		padding: 7%;
		background: linear-gradient(#efe9dd, #e2dbcc);
		box-shadow:
			inset 0 0 0 1px rgb(0 0 0 / 0.2),
			inset 2px 2px 4px rgb(0 0 0 / 0.3);
	}

	.photo {
		display: block;
		aspect-ratio: 4 / 3;
		overflow: hidden;
		background: #0b1120;
		box-shadow: 0 0 0 1px rgb(0 0 0 / 0.3);
	}

	.cover {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	/* The glass: a sheen across it from the lights. */
	.frame::after {
		content: '';
		position: absolute;
		inset: var(--moulding);
		background: linear-gradient(
			115deg,
			rgb(255 255 255 / 0.13),
			rgb(255 255 255 / 0.04) 30%,
			transparent 31% 72%,
			rgb(255 255 255 / 0.05) 73%,
			transparent 86%
		);
		pointer-events: none;
	}

	/* Its shadow on the plank, where it stands. It stays put when the frame's lifted. */
	.item::after {
		content: '';
		grid-row: 2;
		grid-column: 1;
		align-self: start;
		width: 84%;
		height: 70%;
		background: radial-gradient(closest-side, rgb(0 0 0 / 0.6), transparent);
		pointer-events: none;
		transition:
			opacity 0.3s,
			transform 0.3s;
	}

	/* Taken out to look at: the frame stays on the shelf, empty, till it's back. */
	.away .cover {
		visibility: hidden;
	}

	/* Lettered on the wall under the plank. */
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
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		align-items: center;
		gap: 0.3rem 0.55rem;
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

	/* Lifted off the shelf, ready to take down. */
	.item:focus-visible .frame {
		outline: 2px solid #29a8ef;
		outline-offset: 5px;
	}

	.item:focus-visible .frame,
	.item:focus-visible::after {
		transform: translateY(-6px);
	}

	.item:focus-visible .title {
		color: #29a8ef;
	}

	@media (hover: hover) {
		.item:hover .frame {
			transform: translateY(-6px);
			box-shadow:
				inset 0 0 0 1px rgb(255 255 255 / 0.06),
				inset 1px 1px 0 rgb(255 255 255 / 0.12),
				0 1px 1px rgb(0 0 0 / 0.4),
				0 28px 32px -18px rgb(0 0 0 / 0.9);
		}

		.item:hover::after {
			opacity: 0.35;
			transform: scaleX(0.85);
		}

		.item:hover .title {
			color: #29a8ef;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.frame,
		.item::after {
			transition: none;
		}
	}
</style>
