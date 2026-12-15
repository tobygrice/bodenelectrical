<!--
	The job sheet, taken down off its nail (see JobSheet.svelte) and held up
	to read: every job on the shelf, newest first, each ticked off as done.
	Picking one asks for it to be found on the shelf and taken down; the
	sheet goes back up first.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import site from '$content/site';
	import { prefersReducedMotion } from '$lib/motion';
	import type { Project } from '$lib/projects';
	import Clipboard from './props/Clipboard.svelte';

	interface Props {
		projects: Project[];
		/** Whether it's down, to pick from. */
		open: boolean;
		/** Whether it's off its nail, from taking it down until it's back up. */
		away?: boolean;
		/** Asks for it to be put back: by the close button, Escape or a click outside. */
		onclose: () => void;
		/** One's picked, by its folder's name. */
		onchoose: (id: string) => void;
		/** It's back on its nail. */
		onback?: () => void;
	}

	let { projects, open, away = $bindable(false), onclose, onchoose, onback }: Props = $props();
	const id = $props.id();

	let dialog = $state<HTMLDialogElement>();
	let scrim = $state<HTMLElement>();
	/** The clipboard, in hand. */
	let held = $state<HTMLElement>();
	let list = $state<HTMLElement>();

	$effect(() => {
		const down = open;
		untrack(() => (down ? takeDown() : putBack()));
	});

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

	/** Lifted off the nail and brought up to read, straightening as it comes. */
	async function takeDown() {
		if (!dialog) return;
		const mine = ++turn;
		stop();
		if (!dialog.open) {
			dialog.showModal();
			if (list) list.scrollTop = 0;
		}
		away = true;
		const still = prefersReducedMotion();
		await Promise.all([
			animate(scrim, [{ opacity: 0 }, { opacity: 1 }], { duration: 260 }),
			animate(
				held,
				still
					? [{ opacity: 0 }, { opacity: 1 }]
					: [
							{ opacity: 0, transform: 'translateY(3rem) rotate(-5deg) scale(0.96)' },
							{ opacity: 1, transform: 'none' }
						],
				{ duration: still ? 200 : 420, easing: 'cubic-bezier(0.2, 0.75, 0.25, 1)' }
			)
		]);
		if (mine === turn) stop();
	}

	async function putBack() {
		if (!dialog?.open) {
			// Already shut by the browser itself (see oncancel, below): just back on its nail.
			away = false;
			return;
		}
		const mine = ++turn;
		// From wherever it's got to, if it's still on its way up.
		const scrimFrom = scrim ? getComputedStyle(scrim).opacity : '1';
		const heldFrom = held ? getComputedStyle(held).opacity : '1';
		stop();
		const still = prefersReducedMotion();
		await Promise.all([
			animate(scrim, [{ opacity: scrimFrom }, { opacity: 0 }], { duration: 220, fill: 'forwards' }),
			animate(
				held,
				still
					? [{ opacity: heldFrom }, { opacity: 0 }]
					: [
							{ opacity: heldFrom, transform: 'none' },
							{ opacity: 0, transform: 'translateY(2rem) rotate(3deg) scale(0.97)' }
						],
				{ duration: 220, easing: 'ease-in', fill: 'forwards' }
			)
		]);
		if (mine !== turn) return;
		dialog.close();
		stop();
		away = false;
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

	/* As tall as the list, or the window: then the list scrolls, under the heading. */
	.held {
		position: relative;
		display: flex;
		flex-direction: column;
		width: min(25rem, 100%);
		max-height: 100%;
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
