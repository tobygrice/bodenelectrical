<!--
	The job sheet, taken down off its nail on the wall (see JobSheet.svelte,
	and PinnedSheet.svelte) and held up to read: every job, newest first,
	each ticked off as done. The clipboard flies off the wall to here, and
	back onto its nail to put it back, as a project's photo flies out of its
	frame (see Viewer.svelte); and the sheet on it comes clear as it lands.

	Picking a job hands it to Shelving.svelte to take down. If that's
	straight away, over this (`superseded`), this fades where it is, rather
	than going back to the wall first.
-->
<script lang="ts">
	import { tick, untrack } from 'svelte';
	import site from '$content/site';
	import { prefersReducedMotion } from '$lib/motion';
	import type { Project } from '$lib/projects';
	import SheetPreview, { type Seen } from './SheetPreview.svelte';
	import Clipboard from './props/Clipboard.svelte';

	interface Props {
		projects: Project[];
		/** Whether it's down, to pick from. */
		open: boolean;
		/** The clipboards on the wall it's taken down from and put back on: whichever's in sight. */
		origins: (HTMLElement | undefined)[];
		/** Whether it's put back because a project's being taken down over it instead. */
		superseded?: boolean;
		/** Whether it's off its nail, from taking it down until it's back up. */
		away?: boolean;
		/** Asks for it to be put back: by the close button, Escape or a click outside. */
		onclose: () => void;
		/** One's picked, by its folder's name. */
		onchoose: (id: string) => void;
		/** It's back on its nail. */
		onback?: () => void;
	}

	let {
		projects,
		open,
		origins,
		superseded = false,
		away = $bindable(false),
		onclose,
		onchoose,
		onback
	}: Props = $props();
	const id = $props.id();

	/** How long (ms) the clipboard takes to fly between the wall and here. */
	const FLY_TIME = 460;
	/** How long (ms) a project takes to fly out of its frame (see Viewer.svelte), for this to fade under it. */
	const HANDOVER_TIME = 520;

	let dialog = $state<HTMLDialogElement>();
	let scrim = $state<HTMLElement>();
	/** The clipboard, in hand. */
	let held = $state<HTMLElement>();
	let list = $state<HTMLElement>();
	/** The clipboard, flying between the wall and here, and what's written on it. */
	let flyer = $state<HTMLElement>();
	let writing = $state<HTMLElement>();
	/** Which jobs can be made out on it in the air: the same as on the clipboard it's flying from, or to. */
	let flyerSeen = $state<Seen>('first');
	/** While it's in the air, the one in hand is hidden under it. */
	let flying = $state(false);

	$effect(() => {
		const down = open;
		untrack(() => (down ? takeDown() : putBack()));
	});

	/** Where a clipboard is, laid out, and how far it's turned (it turns about its middle). */
	interface Placing {
		left: number;
		top: number;
		width: number;
		height: number;
		angle: number;
	}

	/** Where a clipboard is, if it can be seen: not if it's on a wall that isn't shown, or scrolled out of sight. */
	function placingOf(element: HTMLElement | undefined): Placing | undefined {
		if (!element) return undefined;
		// Around it, as it's turned; its middle's the same either way.
		const around = element.getBoundingClientRect();
		const seen =
			around.width > 0 &&
			around.top < innerHeight &&
			around.bottom > 0 &&
			around.left < innerWidth &&
			around.right > 0;
		if (!seen) return undefined;
		const width = element.offsetWidth;
		const height = element.offsetHeight;
		return {
			left: around.left + around.width / 2 - width / 2,
			top: around.top + around.height / 2 - height / 2,
			width,
			height,
			angle: parseFloat(getComputedStyle(element).rotate) || 0
		};
	}

	function at(placing: Placing): Keyframe {
		return {
			left: `${placing.left}px`,
			top: `${placing.top}px`,
			width: `${placing.width}px`,
			height: `${placing.height}px`,
			rotate: `${placing.angle}deg`
		};
	}

	/** Whichever clipboard on the wall can be seen, and which jobs can be made out on it (see HungSheet.svelte). */
	function onWall(): { placing: Placing; seen: Seen } | undefined {
		for (const origin of origins) {
			const placing = placingOf(origin);
			if (origin && placing) return { placing, seen: origin.dataset.seen === 'last' ? 'last' : 'first' };
		}
	}

	let running: Animation[] = [];
	/** Bumped by every take-down and put-back, so one that's been overtaken stops. */
	let turn = 0;

	function animate(element: Element | undefined, keyframes: Keyframe[], options: KeyframeAnimationOptions) {
		if (!element) return Promise.resolve();
		const animation = element.animate(keyframes, options);
		running.push(animation);
		return animation.finished.then(
			() => {},
			() => {}
		);
	}

	function stop() {
		for (const animation of running) animation.cancel();
		running = [];
	}

	const travel = { duration: FLY_TIME, easing: 'cubic-bezier(0.2, 0.75, 0.25, 1)' };

	/**
	 * Lifted off the nail and brought up to read, straightening as it comes,
	 * the writing on it fading till it lands and the whole sheet comes clear.
	 */
	async function takeDown() {
		if (!dialog) return;
		const mine = ++turn;
		// From the wall, or from wherever it's got to, if it's on its way back there.
		const wall = onWall();
		const from = (flying && placingOf(flyer)) || wall?.placing;
		if (wall) flyerSeen = wall.seen;
		const scrimFrom = dialog.open && scrim ? getComputedStyle(scrim).opacity : '0';
		stop();
		if (!dialog.open) {
			dialog.showModal();
			if (list) list.scrollTop = 0;
		}
		away = true;
		const to = placingOf(held);
		const still = prefersReducedMotion();

		if (!from || !to || still) {
			flying = false;
			await Promise.all([
				animate(scrim, [{ opacity: scrimFrom }, { opacity: 1 }], { duration: 260 }),
				animate(
					held,
					still
						? [{ opacity: 0 }, { opacity: 1 }]
						: [
								{ opacity: 0, transform: 'translateY(3rem) rotate(-5deg) scale(0.96)' },
								{ opacity: 1, transform: 'none' }
							],
					{ duration: still ? 200 : 420, easing: travel.easing }
				)
			]);
			if (mine === turn) stop();
			return;
		}

		flying = true;
		await Promise.all([
			animate(flyer, [at(from), at(to)], { ...travel, fill: 'forwards' }),
			animate(writing, [{ opacity: 1 }, { opacity: 0 }], { duration: FLY_TIME * 0.6, fill: 'forwards' }),
			animate(scrim, [{ opacity: scrimFrom }, { opacity: 1 }], { duration: FLY_TIME })
		]);
		if (mine !== turn) return;
		await animate(held, [{ opacity: 0 }, { opacity: 1 }], { duration: 160, fill: 'forwards' });
		if (mine !== turn) return;
		flying = false;
		stop();
	}

	/**
	 * Back onto its nail, the writing on it fading back in as it goes; or,
	 * `superseded`, faded where it is, under the project taken down over it.
	 */
	async function putBack() {
		if (!dialog?.open) {
			// Already shut by the browser itself (see oncancel, below): just back on its nail.
			away = false;
			return;
		}
		const mine = ++turn;
		// From wherever it's got to, if it's still on its way here.
		const from = (flying && placingOf(flyer)) || placingOf(held);
		const wall = superseded ? undefined : onWall();
		const to = wall?.placing;
		if (wall) flyerSeen = wall.seen;
		const scrimFrom = scrim ? getComputedStyle(scrim).opacity : '1';
		const heldFrom = held ? getComputedStyle(held).opacity : '1';
		stop();
		const still = prefersReducedMotion();

		if (!from || !to || still) {
			flying = false;
			await Promise.all([
				animate(scrim, [{ opacity: scrimFrom }, { opacity: 0 }], {
					duration: superseded ? HANDOVER_TIME : 220,
					fill: 'forwards'
				}),
				animate(
					held,
					still || superseded
						? [{ opacity: heldFrom }, { opacity: 0 }]
						: [
								{ opacity: heldFrom, transform: 'none' },
								{ opacity: 0, transform: 'translateY(2rem) rotate(3deg) scale(0.97)' }
							],
					{ duration: superseded ? 180 : 220, easing: 'ease-in', fill: 'forwards' }
				)
			]);
		} else {
			flying = true;
			await Promise.all([
				animate(held, [{ opacity: heldFrom }, { opacity: 0 }], { duration: 140, fill: 'forwards' }),
				animate(flyer, [at(from), at(to)], { ...travel, fill: 'both' }),
				animate(writing, [{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], {
					duration: FLY_TIME,
					fill: 'both'
				}),
				animate(scrim, [{ opacity: scrimFrom }, { opacity: 0 }], { duration: FLY_TIME, fill: 'forwards' })
			]);
		}
		if (mine !== turn) return;
		// Back on its nail, under the one in the air as it lands; then gone.
		away = false;
		await tick();
		dialog.close();
		stop();
		flying = false;
		onback?.();
	}

	/**
	 * Whether it's been asked to go back, or a job's been picked, this time
	 * it's down: once's enough, or a second click (or Escape) on its way back
	 * would go back through the browser's history again, past the page.
	 */
	let asked = $state(false);
	$effect(() => {
		if (open) asked = false;
	});

	function close() {
		if (!open || asked) return;
		asked = true;
		onclose();
	}

	function choose(id: string) {
		if (!open || asked) return;
		asked = true;
		onchoose(id);
	}

	/** A click on the dimmed page around it. */
	function onclick(e: MouseEvent) {
		if (e.target === dialog || e.target === scrim) close();
	}
</script>

<dialog
	class="jobs"
	class:flying
	aria-labelledby="{id}-title"
	bind:this={dialog}
	oncancel={(e) => {
		// Escape (or a phone's back gesture): put back, through the browser's
		// history. Chrome doesn't always let it be held off for that, and
		// shuts it there and then; putBack catches up.
		e.preventDefault();
		close();
	}}
	{onclick}
>
	<div class="scrim" bind:this={scrim}></div>

	<!-- In the air: only seen while it flies. Under the one in hand, which comes clear over it. -->
	<span class="flyer" bind:this={flyer} aria-hidden="true">
		<SheetPreview {projects} seen={flyerSeen} bind:writing />
	</span>

	<div class="held" bind:this={held}>
		<Clipboard>
			<header class="head">
				<p class="firm">{site.name}</p>
				<h2 id="{id}-title">Job sheet</h2>
				<!-- After the heading, but the first thing that takes focus. -->
				<button class="close" type="button" aria-label="Close" onclick={close}>
					<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2 2 12" /></svg>
				</button>
			</header>

			<p class="columns" aria-hidden="true"><span>No.</span><span>Job</span><span>Done</span></p>

			<ol class="list" bind:this={list}>
				{#each projects as project, i (project.id)}
					<li>
						<button class="job" type="button" onclick={() => choose(project.id)}>
							<span class="no" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
							<span class="what">
								<span class="title">{project.title}</span>
								<span class="meta">
									<span class="parts">
										<span>{project.when}</span>
										{#if project.location}<span class="where">{project.location}</span>{/if}
									</span>
								</span>
							</span>
							<svg class="tick" viewBox="0 0 20 20" aria-hidden="true">
								<rect x="2.5" y="4.5" width="13" height="13" rx="1.5" />
								<path d="M5.5 11 9 15.5 18 2.5" />
							</svg>
						</button>
					</li>
				{/each}
			</ol>
		</Clipboard>
	</div>
</dialog>

<style>
	/* The page stays put behind it, without shifting over where its scrollbar was. */
	:global(html:has(dialog.jobs[open])) {
		overflow: hidden;
		scrollbar-gutter: stable;
	}

	dialog {
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		max-width: none;
		max-height: none;
		margin: 0;
		/* Clear of a phone's notch and rounded corners, too. */
		--pad: clamp(1rem, 3vw, 3rem);
		padding: max(var(--pad), env(safe-area-inset-top, 0px)) max(var(--pad), env(safe-area-inset-right, 0px))
			max(var(--pad), env(safe-area-inset-bottom, 0px)) max(var(--pad), env(safe-area-inset-left, 0px));
		border: 0;
		background: none;
		overflow: hidden;
	}

	dialog[open] {
		display: flex;
		align-items: center;
		justify-content: center;
	}

	dialog::backdrop {
		background: none;
	}

	.scrim {
		position: fixed;
		inset: 0;
		background: rgb(2 5 13 / 0.84);
		backdrop-filter: blur(4px);
	}

	/*
	 * As tall as the list, or the window, or a clipboard as wide as it is
	 * (the same shape as the one on the wall: see PinnedSheet.svelte), if
	 * that's shorter: then the list scrolls, under the heading.
	 */
	.held {
		--wide: min(25rem, 100vw - 2 * var(--pad));
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		width: min(25rem, 100%);
		max-height: min(100%, var(--wide) * 1.385);
	}

	/* Under the one in the air, while it flies. */
	.flying .held {
		opacity: 0;
	}

	/* The clipboard in the air: only seen while it flies, turning about its middle. */
	.flyer {
		position: fixed;
		top: 0;
		left: 0;
		display: grid;
		grid-template-rows: minmax(0, 1fr);
		pointer-events: none;
		visibility: hidden;
	}

	.flying .flyer {
		visibility: visible;
	}

	/* Printed at the top of the sheet, under the clip. */
	.head {
		position: relative;
		flex: none;
		padding: 1.5rem 4rem 0.9rem 1.25rem;
	}

	.firm {
		margin: 0 0 0.3rem;
		color: #6b7486;
		font: 600 0.62rem / 1.2 var(--font-display);
		font-stretch: 125%;
		letter-spacing: 0.2em;
		text-transform: uppercase;
	}

	h2 {
		margin: 0;
		color: #2871ed;
		font: 800 1.4rem / 1.1 var(--font-display);
		font-stretch: 115%;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.close {
		position: absolute;
		top: 1.15rem;
		right: 0.9rem;
		display: grid;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: rgb(20 30 50 / 0.07);
		color: #3a4252;
		cursor: pointer;
		transition: background-color 0.2s;
	}

	.close svg {
		width: 0.8rem;
		height: 0.8rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
	}

	/* The form's columns, ruled off from the jobs. */
	.columns {
		flex: none;
		display: grid;
		grid-template-columns: 2.25rem minmax(0, 1fr) auto;
		margin: 0;
		padding: 0 1.25rem 0.4rem;
		border-bottom: 2px solid #2871ed;
		color: #8a93a3;
		font: 600 0.6rem / 1 var(--font-display);
		font-stretch: 125%;
		letter-spacing: 0.18em;
		text-transform: uppercase;
	}

	.list {
		flex: 1 1 auto;
		min-height: 0;
		margin: 0;
		padding: 0 0 0.5rem;
		overflow-y: auto;
		overscroll-behavior: contain;
		list-style: none;
	}

	li {
		border-bottom: 1px solid rgb(40 113 237 / 0.22);
	}

	.job {
		display: grid;
		grid-template-columns: 2.25rem minmax(0, 1fr) auto;
		align-items: center;
		width: 100%;
		margin: 0;
		padding: 0.8rem 1.25rem;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
		transition: background-color 0.15s;
	}

	.no {
		align-self: start;
		color: #8a93a3;
		font: 600 0.8rem / 1.6 var(--font-display);
		font-variant-numeric: tabular-nums;
	}

	.what {
		display: grid;
		gap: 0.3rem;
		padding-right: 1rem;
	}

	.title {
		color: #1d2433;
		font: 600 1rem / 1.3 var(--font-display);
		font-stretch: 104%;
		transition: color 0.15s;
	}

	/*
	 * When and where, with a dot between. Each part's dot is in the room to
	 * its left, which, for whichever starts a line, is cut off at the edge:
	 * so wrapped onto two lines, there's no dot left dangling.
	 */
	.meta {
		display: block;
		overflow: hidden;
		color: #6b7486;
		font: 600 0.62rem / 1.2 var(--font-display);
		font-stretch: 125%;
		letter-spacing: 0.16em;
		text-transform: uppercase;
	}

	.parts {
		--apart: 1.1rem;
		display: flex;
		flex-wrap: wrap;
		row-gap: 0.25rem;
		margin-left: calc(-1 * var(--apart));
	}

	.parts > span {
		position: relative;
		padding-left: var(--apart);
	}

	.where::before {
		content: '';
		position: absolute;
		top: 50%;
		left: calc(0.5 * var(--apart) - 0.1em);
		width: 3px;
		height: 3px;
		border-radius: 50%;
		background: #2871ed;
		translate: -50% -50%;
	}

	/* Ticked off, in pen. */
	.tick {
		width: 1.4rem;
		height: 1.4rem;
		fill: none;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.tick rect {
		stroke: #9aa3b2;
		stroke-width: 1.3;
	}

	.tick path {
		stroke: #2871ed;
		stroke-width: 2.2;
	}

	.job:active {
		background: rgb(40 113 237 / 0.1);
	}

	.job:focus-visible {
		outline: 2px solid #29a8ef;
		outline-offset: -3px;
	}

	.close:focus-visible {
		outline: 2px solid #29a8ef;
		outline-offset: 3px;
	}

	.job:focus-visible .title {
		color: #1f63d6;
	}

	@media (hover: hover) {
		.job:hover {
			background: rgb(40 113 237 / 0.08);
		}

		.job:hover .title {
			color: #1f63d6;
		}

		.close:hover {
			background: rgb(20 30 50 / 0.14);
		}
	}
</style>
