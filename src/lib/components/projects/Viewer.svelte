<!--
	A project taken down off the shelf: its photos, big, to flick through,
	and what the job was. The cover photo flies out of its frame on the shelf
	to open it, and back into the frame (which stays put) to close.
-->
<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { fade } from 'svelte/transition';
	import quote from '$content/quote';
	import site from '$content/site';
	import { telLink } from '$lib/format';
	import { goToQuote } from '$lib/quote/navigate';
	import type { Project } from '$lib/projects';
	import { FRAME_SIZES, STAGE_SIZES, THUMB_SIZES } from './sizes';

	interface Props {
		/** The project to show, or none to put it back. */
		project: Project | undefined;
		/** Each frame's photo on the shelf, by project: where to fly from and back to. */
		origins: Record<string, HTMLElement | undefined>;
		/** The project that's off the shelf, from taking it down until it's back. */
		away?: string;
		/** Asks for it to be put back: by the close button, Escape or a click outside. */
		onclose: () => void;
	}

	let { project, origins, away = $bindable(), onclose }: Props = $props();

	/** How long (ms) the cover takes to fly between the shelf and here. */
	const FLY_TIME = 520;
	/** How far (px) a finger has to move sideways to flick to the next photo. */
	const SWIPE_DISTANCE = 40;

	let dialog = $state<HTMLDialogElement>();
	let scrim = $state<HTMLElement>();
	let panel = $state<HTMLElement>();
	/** The box the big photo's fitted into. */
	let fit = $state<HTMLElement>();
	/** The cover, flying between the shelf and here. */
	let flyer = $state<HTMLElement>();

	/** What's showing: it stays while it's being put back. */
	let shown = $state<Project>();
	let index = $state(0);
	/** While the cover's in the air, the big photo's hidden under it. */
	let flying = $state(false);
	const photo = $derived(shown?.photos[index]);

	$effect(() => {
		const next = project;
		untrack(() => (next ? takeDown(next) : putBack()));
	});

	interface Box {
		left: number;
		top: number;
		width: number;
		height: number;
	}

	function boxOf(element: Element): Box {
		const { left, top, width, height } = element.getBoundingClientRect();
		return { left, top, width, height };
	}

	/** Where a photo shows in a box, whole and centred (as object-fit: contain). */
	function fitted(box: Box, ratio: number): Box {
		const width = Math.min(box.width, box.height * ratio);
		const height = width / ratio;
		return {
			left: box.left + (box.width - width) / 2,
			top: box.top + (box.height - height) / 2,
			width,
			height
		};
	}

	function at(box: Box, brightness: number): Keyframe {
		return {
			left: `${box.left}px`,
			top: `${box.top}px`,
			width: `${box.width}px`,
			height: `${box.height}px`,
			// Dimmer on the shelf, under the room's lights; brighter here, held up to look at.
			filter: `brightness(${brightness})`
		};
	}

	let running: Animation[] = [];
	/** Bumped by every take-down and put-back, so one that's been overtaken stops. */
	let turn = 0;
	/** Whether to go on down to the quote form, once it's back on the shelf. */
	let thenQuote = false;

	/** Puts it back, then goes to the quote form. */
	function quoteForThis() {
		thenQuote = true;
		onclose();
	}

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

	const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
	const travel = { duration: FLY_TIME, easing: 'cubic-bezier(0.2, 0.75, 0.25, 1)' };

	async function takeDown(next: Project) {
		if (shown?.id === next.id && dialog?.open) return;
		const mine = ++turn;
		thenQuote = false;
		stop();
		shown = next;
		index = 0;
		flying = true;
		const origin = origins[next.id];
		const from = origin && boxOf(origin);
		await tick();
		if (mine !== turn || !dialog) return;
		if (!dialog.open) dialog.showModal();
		away = next.id;

		const cover = next.photos[0].picture.img;
		const to = fit && fitted(boxOf(fit), cover.w / cover.h);
		const big = fit?.querySelector('img');
		const loaded = big ? big.decode().catch(() => {}) : Promise.resolve();

		if (!from || !to || reducedMotion()) {
			flying = false;
			await Promise.all([
				animate(scrim, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 }),
				animate(panel, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 })
			]);
			return;
		}

		await Promise.all([
			animate(flyer, [at(from, 0.75), at(to, 1)], { ...travel, fill: 'forwards' }),
			animate(scrim, [{ opacity: 0 }, { opacity: 1 }], { duration: FLY_TIME }),
			animate(
				panel,
				[
					{ opacity: 0, transform: 'translateY(1rem) scale(0.985)' },
					{ opacity: 1, transform: 'none' }
				],
				{ duration: 380, delay: 140, easing: 'ease-out', fill: 'backwards' }
			)
		]);
		// Lands, then hands over to the big photo once it's ready.
		await Promise.race([loaded, new Promise((resolve) => setTimeout(resolve, 1200))]);
		if (mine !== turn) return;
		flying = false;
		stop();
	}

	async function putBack() {
		if (!shown || !dialog?.open) return;
		const mine = ++turn;
		// From wherever it's got to, if it's still on its way.
		const midAir = flying && flyer ? boxOf(flyer) : undefined;
		const scrimFrom = scrim ? getComputedStyle(scrim).opacity : '1';
		const panelFrom = panel ? getComputedStyle(panel).opacity : '1';
		stop();

		const cover = shown.photos[0].picture.img;
		const from = midAir ?? (fit && fitted(boxOf(fit), cover.w / cover.h));
		const origin = origins[shown.id];
		const to = origin && boxOf(origin);

		if (!from || !to || reducedMotion()) {
			await Promise.all([
				animate(scrim, [{ opacity: scrimFrom }, { opacity: 0 }], { duration: 200, fill: 'forwards' }),
				animate(panel, [{ opacity: panelFrom }, { opacity: 0 }], { duration: 200, fill: 'forwards' })
			]);
		} else {
			flying = true;
			await Promise.all([
				animate(flyer, [at(from, 1), at(to, 0.75)], { ...travel, fill: 'both' }),
				animate(scrim, [{ opacity: scrimFrom }, { opacity: 0 }], { duration: FLY_TIME, fill: 'forwards' }),
				animate(
					panel,
					[
						{ opacity: panelFrom, transform: 'none' },
						{ opacity: 0, transform: 'translateY(1rem) scale(0.985)' }
					],
					{ duration: 220, easing: 'ease-in', fill: 'forwards' }
				)
			]);
		}
		if (mine !== turn) return;
		// Back in its frame, under the cover as it lands; then gone.
		away = undefined;
		await tick();
		dialog.close();
		stop();
		flying = false;
		shown = undefined;
		if (thenQuote) {
			thenQuote = false;
			goToQuote();
		}
	}

	function go(by: number) {
		if (!shown) return;
		const count = shown.photos.length;
		index = (index + by + count) % count;
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'ArrowRight') go(1);
		else if (e.key === 'ArrowLeft') go(-1);
	}

	/** A click on the dimmed page around it. */
	function onclick(e: MouseEvent) {
		if (e.target === dialog || e.target === scrim) onclose();
	}

	/** Flicking through with a finger: as well as the buttons and arrow keys, not instead. */
	function swipeable(element: HTMLElement) {
		let swipe: { id: number; x: number; y: number } | undefined;
		const down = (e: PointerEvent) => {
			swipe = e.isPrimary ? { id: e.pointerId, x: e.clientX, y: e.clientY } : undefined;
		};
		const up = (e: PointerEvent) => {
			if (!swipe || e.pointerId !== swipe.id) return;
			const across = e.clientX - swipe.x;
			if (Math.abs(across) > SWIPE_DISTANCE && Math.abs(across) > Math.abs(e.clientY - swipe.y)) {
				go(across < 0 ? 1 : -1);
			}
			swipe = undefined;
		};
		const cancel = () => (swipe = undefined);
		element.addEventListener('pointerdown', down);
		element.addEventListener('pointerup', up);
		element.addEventListener('pointercancel', cancel);
		return () => {
			element.removeEventListener('pointerdown', down);
			element.removeEventListener('pointerup', up);
			element.removeEventListener('pointercancel', cancel);
		};
	}
</script>

<dialog
	class="viewer"
	class:flying
	aria-labelledby="viewer-title"
	bind:this={dialog}
	oncancel={(e) => {
		// Escape: put back with the rest, through the browser's history.
		e.preventDefault();
		onclose();
	}}
	{onclick}
	{onkeydown}
>
	<div class="scrim" bind:this={scrim}></div>

	{#if shown && photo}
		<article class="panel" bind:this={panel}>
			<!-- First, so it's where focus starts. -->
			<button class="close" type="button" aria-label="Close" onclick={onclose}>
				<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2 2 12" /></svg>
			</button>

			<div class="stage">
				<div class="frame" {@attach swipeable}>
					<div class="fit" bind:this={fit}>
						{#key photo}
							<div class="shot" transition:fade={{ duration: 180 }}>
								<enhanced:img class="photo" src={photo.picture} alt={photo.alt} sizes={STAGE_SIZES} />
							</div>
						{/key}
					</div>

					{#if shown.photos.length > 1}
						<button class="step back" type="button" aria-label="Previous photo" onclick={() => go(-1)}>
							<svg viewBox="0 0 8 14" aria-hidden="true"><polyline points="6.5,1.5 1.5,7 6.5,12.5" /></svg>
						</button>
						<button class="step on" type="button" aria-label="Next photo" onclick={() => go(1)}>
							<svg viewBox="0 0 8 14" aria-hidden="true"><polyline points="1.5,1.5 6.5,7 1.5,12.5" /></svg>
						</button>
					{/if}
				</div>

				{#if shown.photos.length > 1}
					<div class="thumbs">
						{#each shown.photos as each, i (i)}
							<button
								class="thumb"
								type="button"
								aria-label="Photo {i + 1}: {each.alt}"
								aria-current={i === index ? 'true' : undefined}
								onclick={() => (index = i)}
							>
								<enhanced:img class="thumb-photo" src={each.picture} alt="" sizes={THUMB_SIZES} />
							</button>
						{/each}
					</div>
					<p class="count" aria-live="polite">Photo {index + 1} of {shown.photos.length}</p>
				{/if}
			</div>

			<div class="info">
				<p class="meta">
					{shown.when}{#if shown.location}<span class="dot" aria-hidden="true"></span>{shown.location}{/if}
				</p>
				<h2 id="viewer-title">{shown.title}</h2>
				{#each shown.paragraphs as paragraph, i (i)}
					<p>{paragraph}</p>
				{/each}
				<!-- Like it? -->
				<div class="actions">
					<a class="call" href={telLink(site.phone)}>
						<svg class="handset" viewBox="0 0 24 24" aria-hidden="true">
							<path
								d="M6.6 2.6 9.4 5.4a1.5 1.5 0 0 1 0 2.1L7.9 9a11.5 11.5 0 0 0 7.1 7.1l1.5-1.5a1.5 1.5 0 0 1 2.1 0l2.8 2.8a1.5 1.5 0 0 1 0 2.1l-1.6 1.6c-1 1-2.6 1.3-3.9.7A19 19 0 0 1 2.2 8.1c-.6-1.3-.3-2.9.7-3.9l1.6-1.6a1.5 1.5 0 0 1 2.1 0Z"
							/>
						</svg>
						{site.phone}
					</a>
					<button class="call quote" type="button" onclick={quoteForThis}>
						{quote.link}
						<svg class="arrow" viewBox="0 0 16 12" aria-hidden="true">
							<path d="M1 6h13M9.5 1.5 14 6l-4.5 4.5" />
						</svg>
					</button>
				</div>
			</div>
		</article>

		<span class="flyer" bind:this={flyer} aria-hidden="true">
			<enhanced:img class="flyer-photo" src={shown.photos[0].picture} alt="" sizes={FRAME_SIZES} />
		</span>
	{/if}
</dialog>

<style>
	/* The page stays put behind it, without shifting over where its scrollbar was. */
	:global(html:has(dialog.viewer[open])) {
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
		color: #ccd6e8;
		font: 400 clamp(1rem, 0.96rem + 0.15vw, 1.0625rem) / 1.7 var(--font-body);
	}

	dialog[open] {
		display: grid;
		place-items: center;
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

	.panel {
		position: relative;
		box-sizing: border-box;
		display: grid;
		grid-template-columns: minmax(0, 1fr) clamp(19rem, 27vw, 25rem);
		width: min(84rem, 100%);
		height: min(50rem, 100%);
		overflow: hidden;
		border: 1px solid rgb(255 255 255 / 0.07);
		border-radius: 0.75rem;
		background: #0a1430;
		box-shadow: 0 40px 100px -20px rgb(0 0 0 / 0.75);
	}

	.stage {
		display: grid;
		grid-template-rows: minmax(0, 1fr) auto;
		min-height: 0;
		background: #03060e;
	}

	.frame {
		position: relative;
		min-height: 0;
		/* Sideways flicks are for the photos; up and down still scrolls. */
		touch-action: pan-y pinch-zoom;
		user-select: none;
		-webkit-user-select: none;
	}

	.fit {
		position: absolute;
		inset: clamp(0.75rem, 2vw, 1.75rem);
	}

	.shot {
		position: absolute;
		inset: 0;
	}

	.photo {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: contain;
	}

	/* Under the cover while it flies in and out. */
	.flying .shot {
		visibility: hidden;
	}

	.step {
		position: absolute;
		top: 50%;
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: rgb(8 16 36 / 0.65);
		backdrop-filter: blur(6px);
		color: #fff;
		cursor: pointer;
		translate: 0 -50%;
		transition: background-color 0.2s;
	}

	.back {
		left: 0.75rem;
	}

	.on {
		right: 0.75rem;
	}

	.step svg {
		width: 0.6rem;
		height: 1rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.thumbs {
		display: flex;
		gap: 0.5rem;
		justify-content: center;
		padding: 0 0.75rem 0.9rem;
		overflow-x: auto;
	}

	.thumb {
		flex: none;
		width: 4.5rem;
		aspect-ratio: 4 / 3;
		padding: 0;
		border: 0;
		border-radius: 0.3rem;
		overflow: hidden;
		background: #0b1120;
		opacity: 0.5;
		outline: 2px solid transparent;
		outline-offset: 2px;
		cursor: pointer;
		transition:
			opacity 0.2s,
			outline-color 0.2s;
	}

	.thumb[aria-current='true'] {
		opacity: 1;
		outline-color: #29a8ef;
	}

	.thumb-photo {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	/* For screen readers: which photo's showing. */
	.count {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	.info {
		overflow-y: auto;
		padding: 3.75rem clamp(1.75rem, 3vw, 2.75rem) clamp(1.75rem, 3vw, 2.75rem);
	}

	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.3rem 0.7rem;
		margin: 0 0 0.9rem;
		color: #4a90f7;
		font: 600 0.75rem / 1.3 var(--font-display);
		font-stretch: 125%;
		letter-spacing: 0.24em;
		text-transform: uppercase;
	}

	.dot {
		width: 4px;
		height: 4px;
		border-radius: 50%;
		background: currentColor;
	}

	h2 {
		margin: 0 0 1.25rem;
		color: #f6f8fb;
		font: 700 clamp(1.6rem, 1.2rem + 1.2vw, 2.2rem) / 1.15 var(--font-display);
		font-stretch: 104%;
		letter-spacing: -0.005em;
		text-wrap: balance;
	}

	.info p:not(.meta) {
		margin: 0 0 1.1em;
	}

	/* Like it? Call, or ask for a quote. */
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		margin-top: 0.75rem;
	}

	.call {
		box-sizing: border-box;
		display: inline-flex;
		align-items: center;
		gap: 0.7em;
		margin: 0;
		padding: 0.85em 1.3em;
		border: 2px solid #29a8ef;
		border-radius: 0.55em;
		background: none;
		color: #fff;
		font: 600 0.95rem / 1 var(--font-display);
		font-stretch: 125%;
		letter-spacing: 0.08em;
		text-decoration: none;
		cursor: pointer;
		transition:
			background-color 0.2s,
			color 0.2s;
	}

	.quote {
		background: #29a8ef;
		color: #00112e;
		text-transform: uppercase;
		letter-spacing: 0.12em;
	}

	.arrow {
		width: 1.1em;
		height: 0.85em;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.handset {
		width: 1.15em;
		height: 1.15em;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linejoin: round;
	}

	.close {
		position: absolute;
		z-index: 2;
		top: 0.75rem;
		right: 0.75rem;
		display: grid;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: rgb(255 255 255 / 0.07);
		color: #dfe7f3;
		cursor: pointer;
		transition: background-color 0.2s;
	}

	.close svg {
		width: 0.85rem;
		height: 0.85rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
	}

	button:focus-visible,
	.call:focus-visible {
		outline: 2px solid #29a8ef;
		outline-offset: 3px;
	}

	@media (hover: hover) {
		.step:hover {
			background: rgb(41 168 239 / 0.85);
		}

		.thumb:hover {
			opacity: 1;
		}

		.call:hover {
			background: #29a8ef;
			color: #00112e;
		}

		.quote:hover {
			background: #4cb8f4;
		}

		.close:hover {
			background: rgb(255 255 255 / 0.16);
		}
	}

	/* The cover, in the air: only seen while it flies. */
	.flyer {
		position: fixed;
		z-index: 3;
		top: 0;
		left: 0;
		overflow: hidden;
		border-radius: 2px;
		box-shadow: 0 30px 60px -20px rgb(0 0 0 / 0.8);
		pointer-events: none;
		visibility: hidden;
	}

	.flying .flyer {
		visibility: visible;
	}

	.flyer-photo {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	/*
	 * Small or short screens: the whole window, the photos up top and the
	 * words underneath, scrolling together.
	 */
	@media (max-width: 56rem), (max-height: 32rem) {
		dialog {
			padding: 0;
			overflow-y: auto;
			overscroll-behavior: contain;
		}

		dialog[open] {
			display: block;
		}

		.panel {
			grid-template-columns: minmax(0, 1fr);
			width: 100%;
			height: auto;
			min-height: 100%;
			overflow: visible;
			border: 0;
			border-radius: 0;
		}

		.frame {
			height: min(75vw, 62svh);
		}

		.fit {
			inset: 0;
		}

		.thumbs {
			justify-content: flex-start;
			padding-top: 0.75rem;
		}

		.info {
			overflow: visible;
			padding-top: clamp(1.5rem, 5vw, 2rem);
		}

		/* Over the photo, and staying put as the words scroll. */
		.close {
			position: fixed;
			background: rgb(3 6 14 / 0.6);
			backdrop-filter: blur(6px);
		}
	}
</style>
