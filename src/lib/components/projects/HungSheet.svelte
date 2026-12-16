<!--
	The job sheet on its clipboard (see SheetPreview.svelte), hung on a nail
	in the wall, a little crooked. It sways when the pointer's anywhere on the
	button it's in, its label included, it's ringed when that has keyboard
	focus, and while it's taken down (`away`), the nail's left bare. As wide
	as it's given, and as tall as it is, or as it's given, if that's set.
-->
<script lang="ts">
	import type { Project } from '#lib/projects/index.ts';
	import { HOLE_TOP } from './props/Clipboard.svelte';
	import SheetPreview, { type Seen } from './SheetPreview.svelte';

	interface Props {
		projects: Project[];
		/** Which of the jobs can be made out on it. */
		seen?: Seen;
		/** Whether it's off its nail, being looked at. */
		away: boolean;
		/** How crooked it hangs (degrees). */
		tilt?: number;
		/** What swings on the nail: the clipboard, for it to be taken down from (see JobList.svelte). */
		swing?: HTMLElement;
	}

	let { projects, seen = 'first', away, tilt = -3, swing = $bindable() }: Props = $props();
</script>

<!--
	Sizes in cqi, in here: hundredths of the clipboard's width. Which jobs it
	shows is marked on it, for the one taken down to show the same.
-->
<span class="hook" class:away style:--hole="{HOLE_TOP}cqi" style:--tilt="{tilt}deg" aria-hidden="true">
	<span class="nail"></span>
	<span class="swing" data-seen={seen} bind:this={swing}>
		<SheetPreview {projects} {seen} />
	</span>
</span>

<style>
	.hook {
		position: relative;
		display: grid;
		grid-template-rows: minmax(0, 1fr);
		width: 100%;
		height: 100%;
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

	/* Hung from the nail. */
	.swing {
		display: grid;
		grid-template-rows: minmax(0, 1fr);
		min-height: 0;
		rotate: var(--tilt);
		transform-origin: 50% var(--hole);
	}

	/* Taken down to look at: the nail's left bare till it's back. */
	.away .swing {
		visibility: hidden;
	}

	:global(:focus-visible) .swing {
		outline: 2px solid #29a8ef;
		outline-offset: 4px;
	}

	@media (hover: hover) {
		:global(button:hover) .swing {
			animation: sway 1.4s ease-in-out;
		}
	}

	/* Knocked, it swings on the nail, and settles. */
	@keyframes sway {
		20% {
			rotate: calc(var(--tilt) + 4.5deg);
		}
		42% {
			rotate: calc(var(--tilt) - 3deg);
		}
		62% {
			rotate: calc(var(--tilt) + 2deg);
		}
		80% {
			rotate: calc(var(--tilt) - 1deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		:global(button:hover) .swing {
			animation: none;
		}
	}
</style>
