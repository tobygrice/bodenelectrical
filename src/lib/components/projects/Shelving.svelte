<!--
	The projects, framed, newest first, on timber shelves along the wall:
	three to a shelf where there's room, then two, up to three shelves. Gaps
	on the last shelf are filled with odds and ends (a toolbox, a hard
	hat...), so it looks used rather than unfinished. If there are more than
	fit, the last shelf has one project on it, then a job sheet hung on the
	wall where a frame would stand (see PinnedSheet.svelte), then odds and
	ends in any room left. Taken down, the sheet lists every project, on the
	shelves or not (see JobList.svelte), and picking one takes it down to
	look at, straight away.

	On phones it's one shelf with all of them on it, to swipe along; and once
	there are a few, a job sheet hangs on the wall under it (see
	JobSheet.svelte). Picking one off that slides the shelf along to it
	first, and then takes it down.

	Each place on a shelf has three rows, shared with the others on the same
	shelf (subgrid): the thing standing on it, the plank, and the label under
	it. Each place draws its own stretch of plank, running out to meet its
	neighbours', so the shelf looks like one piece; and the steel brackets
	under it, at the joins and the ends.

	Taking a project (or the job sheet) down to look at adds a step to the
	browser's history, so Back (or a phone's back gesture) puts it back.
-->
<script lang="ts">
	import { onMount, type Component } from 'svelte';
	import { beforeNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import { prefersReducedMotion } from '#lib/motion.ts';
	import type { Project } from '#lib/projects/index.ts';
	import { arrival } from '#lib/arrival.ts';
	import Toolbox from '#lib/components/shelf/Toolbox.svelte';
	import Frame from './Frame.svelte';
	import JobList from './JobList.svelte';
	import JobSheet from './JobSheet.svelte';
	import PinnedSheet from './PinnedSheet.svelte';
	import Viewer from './Viewer.svelte';
	import Drill from './props/Drill.svelte';
	import HardHat from './props/HardHat.svelte';
	import Mug from './props/Mug.svelte';
	import Multimeter from './props/Multimeter.svelte';

	let { projects }: { projects: Project[] } = $props();

	/** Each frame's photo, by project, for the one taken down to fly from and back to. */
	const covers: Record<string, HTMLElement | undefined> = $state({});
	/** The project that's off the shelf, from taking it down until it's back. */
	let away = $state<string>();
	const taken = $derived(projects.find((project) => project.id === page.state.project));

	/** From how many projects the job sheet's hung up (on phones), for going straight to one. */
	const LISTED_FROM = 6;
	const listed = $derived(projects.length >= LISTED_FROM);
	/** Whether the job sheet's off its nail, from taking it down until it's back up. */
	let sheetAway = $state(false);
	/** Settles once the job sheet's back on its nail, while one picked off it waits. */
	let sheetBack: (() => void) | undefined;
	/** While one picked off the job sheet's on its way to being taken down (on phones): stops it. */
	let selection = $state<AbortController>();
	/** The job sheet on the wall: on phones, under the shelf; and on the last of the stacked shelves. */
	let phoneSheet = $state<HTMLElement>();
	let pinnedSheet = $state<HTMLElement>();
	/**
	 * What gets focus back once a project picked off the job sheet on the
	 * shelves is put back: the sheet on the wall. The browser would give it
	 * back to the job it was picked from, but that's been put back too, by
	 * then, so it can't.
	 */
	let refocus: HTMLElement | undefined;

	function cancelSelection() {
		selection?.abort();
		selection = undefined;
		sheetBack = undefined;
	}

	// Going anywhere else stops it. (Back and Forward between this page's own steps don't count as navigating.)
	beforeNavigate(({ shallow }) => {
		if (!shallow) cancelSelection();
	});
	onMount(() => {
		window.addEventListener('popstate', cancelSelection);
		window.addEventListener('hashchange', cancelSelection);
		return () => {
			cancelSelection();
			window.removeEventListener('popstate', cancelSelection);
			window.removeEventListener('hashchange', cancelSelection);
		};
	});

	/**
	 * Changes what's down off the wall, in a new step in the browser's
	 * history, or in place of the one it's on. It's only done once this
	 * settles, not straight away.
	 */
	function step(state: App.PageState, { replace }: { replace: boolean }): Promise<void> {
		return goto(location.href, { shallow: true, replace, state });
	}

	/** Takes a project, or the job sheet, down off the wall. */
	async function open(state: App.PageState) {
		// Instead of one that was on its way, if there is one, in the same step: or Back would bring the job sheet out again.
		const instead = selection;
		instead?.abort();
		await step(state, { replace: !!instead });
		// Not before then, or the job sheet would be brought out again until it's done.
		if (selection === instead) cancelSelection();
	}

	/**
	 * Picked off the job sheet. On phones, the sheet goes back up, the shelf
	 * slides along to bring the frame to the middle, and then it's taken
	 * down. Where the shelves are stacked, it's taken down straight away,
	 * over the sheet, which fades (see JobList.svelte).
	 */
	async function choose(id: string) {
		if (!phoneSheet?.offsetWidth) {
			refocus = pinnedSheet?.closest('button') ?? undefined;
			await step({ project: id }, { replace: true });
			return;
		}

		// The job sheet keeps its step in the history until then, so Back on the way calls it off, and Forward brings the sheet back.
		const controller = new AbortController();
		const { signal } = controller;
		const current = () => !signal.aborted && page.state.jobs;
		selection = controller;
		await new Promise<void>((resolve) => {
			sheetBack = resolve;
			signal.addEventListener('abort', () => resolve(), { once: true });
		});
		if (!current()) return;
		sheetBack = undefined;

		const photo = covers[id];
		photo?.scrollIntoView({
			behavior: prefersReducedMotion() ? 'instant' : 'smooth',
			block: 'nearest',
			inline: 'center'
		});
		await settled(signal);
		if (!current()) return;
		photo?.closest('button')?.focus({ preventScroll: true });
		await step({ project: id }, { replace: true });
		// (Not before then: see `open`.)
		if (selection === controller) cancelSelection();
	}

	/** Once whatever's scrolling has stopped: nothing's moved for a moment (or it's been too long). */
	function settled(signal: AbortSignal): Promise<void> {
		return new Promise((resolve) => {
			let quiet = setTimeout(done, 150);
			const most = setTimeout(done, 1500);
			function moved() {
				clearTimeout(quiet);
				quiet = setTimeout(done, 100);
			}
			function done() {
				clearTimeout(quiet);
				clearTimeout(most);
				removeEventListener('scroll', moved, true);
				signal.removeEventListener('abort', done);
				resolve();
			}
			signal.addEventListener('abort', done, { once: true });
			addEventListener('scroll', moved, { capture: true, passive: true });
		});
	}

	/**
	 * What fills each gap on the last shelf, in order. `width` is how much of
	 * the place (%) each thing takes up, which sets its size; `nudge`, how far
	 * (% of the place) it's moved left from where it would otherwise stand.
	 */
	const FILLERS: { thing: Component; width: number; nudge?: number }[][] = [
		[
			{ thing: Toolbox, width: 46 },
			{ thing: HardHat, width: 32 }
		],
		[
			{ thing: Drill, width: 32, nudge: 5 },
			{ thing: Multimeter, width: 13 },
			{ thing: Mug, width: 21.75 }
		]
	];

	/** How many shelves there are at most, where they're stacked. */
	const SHELVES = 3;

	/**
	 * Where everything goes, with this many to a shelf (`name`d, for its
	 * classes): which projects are out on the shelves, whether the job sheet's
	 * pinned up, and which odds and ends fill the gaps left on the last shelf.
	 * Each of them that's out gets `in-<name>`, and `start-<name>` or
	 * `end-<name>` at either end of a shelf; the rest are left off.
	 */
	function arrange(perShelf: number, name: string) {
		const room = SHELVES * perShelf;
		const pinned = projects.length > room;
		// More than fit: the last shelf has one, then the job sheet, then the last odds and ends in any room left.
		const shown = pinned ? room - perShelf + 1 : projects.length;
		const gaps = pinned ? perShelf - 2 : (perShelf - (projects.length % perShelf)) % perShelf;
		const fillers = FILLERS.map((_, i) => (pinned ? i >= FILLERS.length - gaps : i < gaps));

		// In order, as they're laid out on the shelves (and in the page).
		let at = 0;
		const place = (out: boolean) => {
			if (!out) return {};
			const spot = at++ % perShelf;
			return { [`in-${name}`]: true, [`start-${name}`]: spot === 0, [`end-${name}`]: spot === perShelf - 1 };
		};
		return {
			projects: projects.map((_, i) => place(i < shown)),
			sheet: place(pinned),
			fillers: fillers.map(place)
		};
	}

	const two = $derived(arrange(2, 'two'));
	const three = $derived(arrange(3, 'three'));
	/** Whether the job sheet's pinned up on the shelves, two or three to a shelf. */
	const pinnable = $derived(projects.length > SHELVES * 2);

	/*
	 * Coming back to the page (a refresh, or Back from another site) starts
	 * over with every project on its shelf. But the browser still remembers
	 * the one that was down, and coming back to this step later (by putting
	 * another back) would bring it out again, unasked. So forget it: once the
	 * router's running, which it isn't, quite, as the page mounts.
	 */
	onMount(() => {
		const how = arrival();
		if (how !== 'reload' && how !== 'back_forward') return;
		const timer = setTimeout(() => step({}, { replace: true }));
		return () => clearTimeout(timer);
	});
</script>

<div class="shelving">
	<ul class="shelves">
		{#each projects as project, i (project.id)}
			<li class={['place', two.projects[i], three.projects[i], { last: i === projects.length - 1 }]}>
				<Frame
					{project}
					away={away === project.id}
					onopen={() => open({ project: project.id })}
					bind:cover={covers[project.id]}
				/>
				<span class="plank" aria-hidden="true"></span>
				<!--
					What the job was, as the viewer tells it once it's taken down:
					in the page from the start, but hidden, so search engines read it
					(they don't open anything to see what's in it).
				-->
				<div hidden>
					{#each project.paragraphs as paragraph, j (j)}
						<p>{paragraph}</p>
					{/each}
				</div>
			</li>
		{/each}

		{#if pinnable}
			<li class={['place', 'pinned', two.sheet, three.sheet]}>
				<PinnedSheet
					{projects}
					away={sheetAway}
					onopen={() => open({ jobs: true })}
					bind:swing={pinnedSheet}
				/>
				<span class="plank" aria-hidden="true"></span>
			</li>
		{/if}

		{#each FILLERS as things, i (i)}
			<li class={['place', 'filler', two.fillers[i], three.fillers[i]]} aria-hidden="true">
				<span class="things">
					{#each things as { thing: Thing, width, nudge = 0 }, j (j)}
						<span class="thing" style:width="{width}%" style:right="{nudge}%"><Thing /></span>
					{/each}
				</span>
				<span class="plank"></span>
			</li>
		{/each}
	</ul>

	{#if listed}
		<div class="jobs">
			<JobSheet
				{projects}
				away={sheetAway}
				onopen={() => open({ jobs: true })}
				bind:swing={phoneSheet}
			/>
		</div>
	{/if}
</div>

<Viewer
	project={taken}
	origins={covers}
	bind:away
	onclose={() => history.back()}
	onback={() => {
		refocus?.focus({ preventScroll: true });
		refocus = undefined;
	}}
/>

{#if listed || pinnable}
	<JobList
		{projects}
		open={!!page.state.jobs && !selection}
		origins={[phoneSheet, pinnedSheet]}
		superseded={!!page.state.project}
		bind:away={sheetAway}
		onclose={() => history.back()}
		onchoose={choose}
		onback={() => sheetBack?.()}
	/>
{/if}

<style>
	.shelving {
		container: shelving / inline-size;
	}

	/* Sizes in cqi: hundredths of the shelving's width. */
	.shelves {
		--plank: clamp(14px, 1.6cqi, 20px);
		--gap: clamp(1rem, 3.5cqi, 3rem);
		/* How far the shelves run on past the things at their ends. */
		--overhang: clamp(0.75rem, 2.5cqi, 2rem);
		/* From one shelf's labels down to the next shelf. */
		--between: clamp(2.75rem, 7cqi, 5rem);
		--moulding: clamp(6px, 1.1cqi, 11px);
		--bracket-width: clamp(13px, 1.4cqi, 18px);
		--bracket-height: clamp(1.5rem, 3.2cqi, 2.25rem);
		display: grid;
		/* The last shelf's labels need no room under them for another shelf. */
		margin: 0 0 calc(-1 * var(--between));
		padding: 0;
		list-style: none;
	}

	.place {
		position: relative;
		grid-row: span 3;
		display: grid;
		grid-template-rows: subgrid;
		justify-items: center;
	}

	/*
	 * Odds and ends, stood on the plank where a frame would be.
	 *
	 * They stand forward of the frames, on the plank's top (its lit strip),
	 * rather than on its back edge where the frames lean on the wall.
	 */
	.things {
		position: relative;
		top: calc(0.2 * var(--plank));
		z-index: 1;
		grid-row: 1;
		grid-column: 1;
		align-self: end;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		gap: 5%;
		width: 100%;
	}

	.thing {
		position: relative;
		display: block;
	}

	/*
	 * Where each thing meets the plank: a tight shadow on the plank's top,
	 * behind its base, that never reaches down over the front edge.
	 */
	.thing::before {
		content: '';
		position: absolute;
		z-index: -1;
		bottom: 0;
		left: -3%;
		right: -3%;
		height: calc(0.2 * var(--plank));
		background: radial-gradient(farthest-side at 50% 100%, rgb(0 0 0 / 0.5), transparent);
	}

	/*
	 * Timber: a lit strip along its top, then its front edge, shading off
	 * underneath, with a faint grain. It casts a shadow on the wall below.
	 */
	.plank {
		/* How far it runs past its place, to meet its neighbours' or end the shelf. */
		--reach-left: calc(0.5 * var(--gap));
		--reach-right: calc(0.5 * var(--gap));
		position: relative;
		grid-row: 2;
		/* Placed outright, since what stands on it overlaps it (see Frame.svelte). */
		grid-column: 1;
		justify-self: stretch;
		margin-left: calc(-1 * var(--reach-left));
		margin-right: calc(-1 * var(--reach-right));
		background:
			repeating-linear-gradient(transparent 0 3px, rgb(40 20 6 / 0.12) 3px 4px) 0 0 / 100% 100%,
			linear-gradient(
				#dcae7c 0 1px,
				#c4925f 1px 24%,
				#6a4122 24% calc(24% + 1px),
				#94603a calc(24% + 1px) 42%,
				#7c4e2b 75%,
				#5a3519
			);
		box-shadow: 0 12px 16px -10px rgb(0 0 0 / 0.75);
	}

	/*
	 * Black steel brackets holding it up: one under each join (::before), and
	 * at the ends of each shelf (see below).
	 */
	.plank::before,
	.plank::after {
		content: '';
		position: absolute;
		top: calc(100% - 1px);
		width: var(--bracket-width);
		height: var(--bracket-height);
		background:
			radial-gradient(circle at 50% 78%, #a0a6ae 0 1.5px, #2a2d33 2px, transparent 2.5px),
			linear-gradient(#4a5058 0 2px, transparent 2px),
			linear-gradient(90deg, #0f1114, #434851 38%, #2a2d33 60%, #0c0d10);
		clip-path: polygon(0 0, 100% 0, 100% 12%, 62% 100%, 38% 100%, 0 12%);
	}

	.plank::before {
		left: calc(-0.5 * var(--bracket-width));
	}

	.plank::after {
		display: none;
		right: calc(var(--reach-right) - 0.5 * var(--bracket-width));
	}

	/* Hung up on phones only (below): wider, they're all on the shelves to see. */
	.jobs {
		display: none;
	}

	/*
	 * Phones, and anywhere narrow: every project on one long shelf, across
	 * the whole screen, to swipe along. A frame always comes to rest in the
	 * middle of the screen, with its neighbours peeking in from the sides
	 * (at either end, the end of the shelf); flicked hard, the shelf runs on
	 * past a few first. The job sheet hangs on the wall underneath.
	 */
	@container shelving (width < 34rem) {
		.shelves {
			/* Each place's width. */
			--place: min(76cqi, 20rem);
			grid-auto-flow: column;
			grid-auto-columns: var(--place);
			grid-template-rows: auto var(--plank) auto;
			column-gap: var(--gap);
			/* Out to the screen's edges, and room either side to bring the end frames to the middle. */
			margin-inline: calc(-1 * var(--edge));
			padding-inline: calc((100cqi + 2 * var(--edge) - var(--place)) / 2);
			/*
			 * Scrolling sideways, it cuts off anything sticking out of it, so
			 * there's room above for a frame lifted off the shelf, and its focus
			 * ring (see Frame.svelte), without moving the shelf.
			 */
			--lift-room: 1rem;
			margin-top: calc(-1 * var(--lift-room));
			padding-top: var(--lift-room);
			overflow-x: auto;
			overscroll-behavior-x: contain;
			scroll-snap-type: x mandatory;
			scrollbar-width: none;
		}

		.shelves::-webkit-scrollbar {
			display: none;
		}

		.place {
			scroll-snap-align: center;
		}

		/* Only the projects: the job sheet hangs underneath instead. */
		.filler,
		.pinned {
			display: none;
		}

		.jobs {
			display: block;
			margin-top: 2.25rem;
		}

		/* The ends of the shelf, a little past the end frames, a bracket under each. */
		.place:first-child .plank {
			--reach-left: var(--overhang);
		}

		.place:first-child .plank::before {
			left: calc(var(--reach-left) - 0.5 * var(--bracket-width));
		}

		.place.last .plank {
			--reach-right: var(--overhang);
		}

		.place.last .plank::after {
			display: block;
		}
	}

	@container shelving (width >= 34rem) {
		.shelves {
			grid-template-columns: repeat(var(--per-shelf), minmax(0, 1fr));
			grid-auto-rows: auto var(--plank) auto;
			column-gap: var(--gap);
			padding-inline: var(--overhang);
		}
	}

	/*
	 * Two to a shelf: only what's out (see arrange), with the shelves' ends
	 * a little past the things at either end, a bracket under each.
	 */
	@container shelving (34rem <= width < 58rem) {
		.shelves {
			--per-shelf: 2;
		}

		.place:not(.in-two) {
			display: none;
		}

		.start-two .plank {
			--reach-left: var(--overhang);
		}

		.start-two .plank::before {
			left: calc(var(--reach-left) - 0.5 * var(--bracket-width));
		}

		.end-two .plank {
			--reach-right: var(--overhang);
		}

		.end-two .plank::after {
			display: block;
		}
	}

	/* Three to a shelf: the same. */
	@container shelving (width >= 58rem) {
		.shelves {
			--per-shelf: 3;
		}

		.place:not(.in-three) {
			display: none;
		}

		.start-three .plank {
			--reach-left: var(--overhang);
		}

		.start-three .plank::before {
			left: calc(var(--reach-left) - 0.5 * var(--bracket-width));
		}

		.end-three .plank {
			--reach-right: var(--overhang);
		}

		.end-three .plank::after {
			display: block;
		}
	}
</style>
