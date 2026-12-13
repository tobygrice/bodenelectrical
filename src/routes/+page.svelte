<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { browser } from '$app/environment';
	// Saira, expanded: squared and rounded like the logo's lettering.
	import '@fontsource-variable/saira/wdth.css';
	import Logo from '$lib/components/Logo.svelte';
	import PendantLight from '$lib/components/PendantLight.svelte';
	import Shelf from '$lib/components/shelf/Shelf.svelte';

	/** Keys that would scroll down the page. (Space too, without Shift.) */
	const SCROLL_KEYS = ['ArrowDown', 'PageDown', 'End'];
	/** How far (px) a finger has to move up the screen to count as a swipe. */
	const SWIPE_DISTANCE = 24;

	let room = $state<HTMLElement>();
	let brand = $state<HTMLElement>();
	let shelf = $state<HTMLElement>();
	let startButton = $state<HTMLElement>();
	let callSign = $state<HTMLElement>();
	const casters = $derived([shelf, callSign].filter((el) => el !== undefined));
	let pendant = $state<ReturnType<typeof PendantLight>>();
	/** Whether the lights are coming on (or are on): the button gives way to the phone number. */
	let working = $state(false);

	/*
	 * `data-lights` on the root is set before anything's drawn, by the script
	 * in app.html: "on" if the lights are already on (linked to further down
	 * the page), "off" while the page waits for them. While it's off, the page
	 * can't scroll.
	 */
	const startLit = browser && document.documentElement.dataset.lights === 'on';
	let unlocking: Promise<void> | undefined;

	/**
	 * Lights on, then let the page scroll. Every way of moving on from the
	 * landing comes through here: the button, scrolling, swiping, the keys, the
	 * shelf and the cue. The page holds still until the work lights strike.
	 * `refocus` carries keyboard focus from the button, which goes, to the
	 * phone number, which takes its place.
	 */
	function getToWork(refocus = false): Promise<void> {
		if (!unlocking) {
			working = true;
			unlocking = (pendant?.lightsOn() ?? Promise.resolve()).then(() => {
				document.documentElement.dataset.lights = 'on';
			});
			if (refocus) tick().then(() => callSign?.focus({ preventScroll: true }));
		}
		return unlocking;
	}

	onMount(() => {
		const root = document.documentElement;
		const locked = () => root.dataset.lights === 'off';
		const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (startLit) {
			working = true;
			unlocking = Promise.resolve();
		}

		/** Scrolling down with a wheel or trackpad. */
		function onWheel(e: WheelEvent) {
			// (Ctrl is a pinch, zooming.)
			if (locked() && e.deltaY > 0 && !e.ctrlKey) getToWork();
		}

		function onKeyDown(e: KeyboardEvent) {
			if (!locked() || e.altKey || e.ctrlKey || e.metaKey) return;
			const space = e.key === ' ' && !e.shiftKey;
			if (!space && !SCROLL_KEYS.includes(e.key)) return;
			// Space on a button presses it.
			if (space && (e.target as Element).closest('button')) return;
			e.preventDefault();
			getToWork(document.activeElement === startButton);
		}

		/** A finger swiping up the screen, anywhere but on the bulb. */
		let swipe: { id: number; x: number; y: number } | undefined;
		function onPointerDown(e: PointerEvent) {
			swipe =
				locked() && e.pointerType === 'touch' && e.isPrimary
					? { id: e.pointerId, x: e.clientX, y: e.clientY }
					: undefined;
		}
		function onPointerMove(e: PointerEvent) {
			if (!swipe || e.pointerId !== swipe.id) return;
			// Swinging the bulb about, not moving on.
			if (pendant?.isHeld()) {
				swipe = undefined;
				return;
			}
			const up = swipe.y - e.clientY;
			if (up > SWIPE_DISTANCE && up > Math.abs(e.clientX - swipe.x)) {
				swipe = undefined;
				getToWork();
			}
		}
		function onPointerEnd() {
			swipe = undefined;
		}

		/** Links to somewhere on the page: the shelf, the cue. */
		function onClick(e: MouseEvent) {
			if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
			const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
			if (!link) return;
			if (locked()) {
				// Lights first; then follow it.
				e.preventDefault();
				e.stopPropagation();
				getToWork().then(() => link.click());
			} else {
				glide();
			}
		}

		/**
		 * Scroll smoothly for this one jump, then go back to jumping straight
		 * there, so the browser restoring your place on a reload doesn't glide.
		 */
		function glide() {
			if (reducedMotion) return;
			root.style.scrollBehavior = 'smooth';
			const done = () => {
				root.style.scrollBehavior = '';
				document.removeEventListener('scrollend', done);
				clearTimeout(timer);
			};
			document.addEventListener('scrollend', done);
			const timer = setTimeout(done, 3000);
		}

		/*
		 * Nothing scrolls the landing away while it's dark: not even the router
		 * putting you back where you were before a refresh.
		 */
		function onScroll() {
			if (locked() && (scrollX || scrollY)) scrollTo(0, 0);
		}

		/** Tabbing on past the landing. */
		function onFocusIn(e: FocusEvent) {
			if (locked() && room && !room.contains(e.target as Node)) getToWork();
		}

		// Added after the bulb's own handlers (children mount first), so a click
		// it swallows after a drag arrives here already cancelled.
		window.addEventListener('wheel', onWheel, { passive: true });
		window.addEventListener('keydown', onKeyDown);
		window.addEventListener('pointerdown', onPointerDown);
		window.addEventListener('pointermove', onPointerMove, { passive: true });
		window.addEventListener('pointerup', onPointerEnd);
		window.addEventListener('pointercancel', onPointerEnd);
		window.addEventListener('click', onClick, true);
		window.addEventListener('focusin', onFocusIn);
		window.addEventListener('scroll', onScroll, { passive: true });
		onScroll();
		return () => {
			window.removeEventListener('wheel', onWheel);
			window.removeEventListener('keydown', onKeyDown);
			window.removeEventListener('pointerdown', onPointerDown);
			window.removeEventListener('pointermove', onPointerMove);
			window.removeEventListener('pointerup', onPointerEnd);
			window.removeEventListener('pointercancel', onPointerEnd);
			window.removeEventListener('click', onClick, true);
			window.removeEventListener('focusin', onFocusIn);
			window.removeEventListener('scroll', onScroll);
		};
	});
</script>

{#snippet sign()}
	<span class="call-label">
		<svg class="handset" viewBox="0 0 24 24" aria-hidden="true">
			<path
				d="M6.6 2.6 9.4 5.4a1.5 1.5 0 0 1 0 2.1L7.9 9a11.5 11.5 0 0 0 7.1 7.1l1.5-1.5a1.5 1.5 0 0 1 2.1 0l2.8 2.8a1.5 1.5 0 0 1 0 2.1l-1.6 1.6c-1 1-2.6 1.3-3.9.7A19 19 0 0 1 2.2 8.1c-.6-1.3-.3-2.9.7-3.9l1.6-1.6a1.5 1.5 0 0 1 2.1 0Z"
			/>
		</svg>
		Call for a free quote
	</span>
	<span class="call-number">08 8269 1886</span>
{/snippet}

<!--
	Side by side, or stacked on phones (see the styles); only one is ever shown.
	Both are hidden from assistive tech, which gets the name from the heading:
	otherwise the hidden one's title can be read out too.
-->
{#snippet logo()}
	<span class="logo-wide" aria-hidden="true"><Logo /></span>
	<span class="logo-stacked" aria-hidden="true"><Logo stacked /></span>
{/snippet}

<svelte:head>
	<title>Boden Electrical</title>
	<meta name="description" content="Boden Electrical" />
	<meta name="theme-color" content="#00112e" />
	<!-- Without the script there's no bulb, so leave the lights on. -->
	<noscript><style>.light-map { display: none; }</style></noscript>
</svelte:head>

<div class="site">
	<!-- The landing: a dark room, lit through the light map by the bulb, then the work lights. -->
	<header class="room" id="home" bind:this={room}>
		<div class="layout">
			<div class="menu">
				<Shelf bind:element={shelf} />
			</div>

			<div class="footer" class:working>
				<div class="brand-wrap">
					<h1 class="brand" aria-label="Boden Electrical" bind:this={brand}>{@render logo()}</h1>
					<!-- Lifts the logo a touch under the work lights, without touching the wall. -->
					<div class="brand-boost" aria-hidden="true">{@render logo()}</div>
				</div>
				<!--
					The button gets things started. Once the lights are on, it gives way
					to the phone number, lettered on the wall like the logo.
				-->
				<div class="cta">
					<button
						class="start"
						type="button"
						onclick={(e) => getToWork(e.detail === 0)}
						inert={working}
						bind:this={startButton}
					>
						Let's get to work
						<svg class="chevron" viewBox="0 0 8 14" aria-hidden="true">
							<polyline points="1.5,1.5 6.5,7 1.5,12.5" />
						</svg>
					</button>
					<a
						class="call"
						href="tel:+61882691886"
						aria-label="Call Boden Electrical on 08 8269 1886 for a free quote"
						inert={!working}
						bind:this={callSign}
					>
						{@render sign()}
					</a>
					<!-- Lifts the number a touch under the work lights, like the logo. -->
					<div class="call call-boost" aria-hidden="true">{@render sign()}</div>
				</div>
				<!-- And once there's light to see by, on down the page. -->
				<a class="cue" href="#about" inert={!working}>
					About us
					<svg class="cue-chevron" viewBox="0 0 14 8" aria-hidden="true">
						<polyline points="1.5,1.5 7,6.5 12.5,1.5" />
					</svg>
				</a>
			</div>
		</div>

		<PendantLight
			bind:this={pendant}
			target={brand}
			{casters}
			hangOver={shelf}
			lit={startLit}
		/>
	</header>

	<!-- The rest of the site, evenly lit by the work lights. -->
	<main>
		<section class="section" id="about" aria-labelledby="about-title">
			<div class="section-inner">
				<div class="section-head">
					<p class="eyebrow">About us</p>
					<h2 id="about-title">Local electricians who turn up, sort it out and leave it tidy.</h2>
				</div>
				<div class="prose">
					<p>
						Boden Electrical looks after homes and businesses across the area, from a single
						faulty power point to full rewires, switchboard upgrades and new builds.
					</p>
					<p>
						Every job starts with a clear, upfront quote and ends with a clean site and work
						that's tested and signed off. We turn up when we say we will, explain what we're
						doing in plain English, and don't leave until it's right.
					</p>
					<p>
						Whether it's a new circuit for the kitchen, lighting for the shop floor or an
						after-hours fault, give us a call and we'll talk you through it.
					</p>
				</div>
			</div>
		</section>

		<section class="section work" id="our-work" aria-labelledby="work-title">
			<div class="section-inner">
				<div class="section-head">
					<p class="eyebrow">Our work</p>
					<h2 id="work-title">Recent projects</h2>
				</div>
				<div class="prose">
					<p>Coming soon: photos and write-ups of recent jobs.</p>
				</div>
			</div>
		</section>
	</main>

	<div class="grain" aria-hidden="true"></div>
</div>

<style>
	.site {
		--edge: clamp(1.25rem, 4.5vw, 4.5rem);
		/*
		 * The wall at the foot of the room under the work lights: #071a48, times
		 * the tubes' cool white at 0.72 (see drawOverheadLight in render.ts). The
		 * rest of the site carries on from there, evenly lit.
		 */
		--wall-lit: rgb(5 18 52);
	}

	/* Until the lights are on, the landing is all there is: see getToWork. */
	:global(html[data-lights='off']) {
		overflow: hidden;
	}

	/* The landing: a screen tall, and steady as a phone's toolbars come and go. */
	.room {
		position: relative;
		height: 100vh;
		height: 100svh;
		overflow: hidden;
		/* Its light map darkens only what's in here. */
		isolation: isolate;
		/* The wall's colour under full light; the light map darkens it. */
		background: #071a48;
		/*
		 * Single-finger drags belong to the bulb, or turn the lights on;
		 * pinch-zoom still works. Once they're on, it scrolls like anything else.
		 */
		touch-action: pinch-zoom;
		user-select: none;
		-webkit-user-select: none;
		-webkit-tap-highlight-color: transparent;
	}

	/*
	 * Everything on the wall, inset from the edges: the menu up top, and the
	 * logo with the button beneath it, centred under the bulb.
	 */
	.layout {
		position: absolute;
		inset: var(--edge);
		display: flex;
		flex-direction: column;
		justify-content: space-between;
	}

	/* The shelf hangs in the top right, clear of the cord down the middle. */
	.menu {
		align-self: flex-end;
		width: clamp(16rem, 28vw, 30rem);
		margin-top: calc(clamp(4.5rem, 12vh, 8rem) - var(--edge));
	}

	/* The bulb hangs clear above it: see the cord length in PendantLight.svelte. */
	:global(html[data-lights='on']) .room {
		touch-action: auto;
	}

	.footer {
		/*
		 * Start the swap soon after the click: the button bows out as the work
		 * lights come in, and the number arrives as they strike (see PendantLight.svelte).
		 */
		--swap-at: 0.4s;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: clamp(1.5rem, 4vh, 2.75rem);
		margin-bottom: clamp(0rem, 6vh - 1rem, 3rem);
	}

	.brand {
		margin: 0;
		width: clamp(12rem, 32vw, 36rem);
		filter: drop-shadow(
			var(--shadow-x, 0) var(--shadow-y, 0) var(--shadow-blur, 0) rgb(0 0 0 / var(--shadow-alpha, 0))
		);
	}

	.brand-wrap {
		position: relative;
	}

	.logo-wide {
		display: block;
	}

	.logo-stacked {
		display: none;
	}

	/* Above the light map (z 1), below the fixture (z 2): see PendantLight.svelte. */
	.brand-boost {
		position: absolute;
		inset: 0;
		z-index: 2;
		pointer-events: none;
		mix-blend-mode: screen;
		opacity: calc(0.35 * var(--daylight, 0));
	}

	/* The button and the phone number share one spot, stacked in a single grid cell. */
	.cta {
		flex: none;
		display: grid;
		justify-items: center;
		align-items: center;
		font-family: 'Saira Variable', system-ui, sans-serif;
		font-stretch: 125%;
	}

	.cta > * {
		grid-area: 1 / 1;
	}

	.start {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.9em;
		margin: 0;
		padding: 1.15em 2em;
		border: 2px solid #29a8ef;
		border-radius: 0.6em;
		background: none;
		color: #fff;
		font: inherit;
		font-size: clamp(0.875rem, 0.68rem + 0.62vw, 1.25rem);
		font-weight: 600;
		line-height: 1;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		cursor: pointer;
		transition:
			background-color 0.2s,
			color 0.2s;
	}

	.start:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 4px;
	}

	/*
	 * Once clicked, it bows out as the lights come on... (Or, if they were on
	 * from the start, it's gone before the page is even running.)
	 */
	.working .start,
	:global(html[data-lights='on']) .start {
		opacity: 0;
		transform: translateY(-0.6em);
		visibility: hidden;
		transition:
			opacity 0.4s var(--swap-at) ease-in,
			transform 0.4s var(--swap-at) ease-in,
			visibility 0s calc(var(--swap-at) + 0.4s);
	}

	/*
	 * ...and the phone number takes its place: lettered on the wall like the
	 * logo, and lit and shadowed like it too.
	 */
	.call {
		display: grid;
		justify-items: center;
		gap: 0.55em;
		border-radius: 4px;
		color: #eef1f6;
		text-decoration: none;
		visibility: hidden;
		filter: drop-shadow(
			var(--shadow-x, 0) var(--shadow-y, 0) var(--shadow-blur, 0) rgb(0 0 0 / var(--shadow-alpha, 0))
		);
	}

	/* Visible straight away, so it can take focus; its lettering fades in below. */
	.working .call,
	:global(html[data-lights='on']) .call {
		visibility: visible;
	}

	/* A copy over the light map (z 1), screened on to brighten it as the logo's is: see .brand-boost. */
	.call-boost {
		position: relative;
		z-index: 2;
		pointer-events: none;
		mix-blend-mode: screen;
		opacity: calc(0.35 * var(--daylight, 0));
		filter: none;
	}

	.call:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 8px;
	}

	.call-label {
		display: inline-flex;
		align-items: center;
		gap: 0.7em;
		/* Balances the letter-spacing trailing the last letter. */
		padding-inline-start: 0.3em;
		color: #3d86f5;
		font-size: clamp(0.7rem, 0.58rem + 0.3vw, 0.95rem);
		font-weight: 600;
		line-height: 1;
		letter-spacing: 0.3em;
		text-transform: uppercase;
	}

	.call-number {
		padding-bottom: 0.14em;
		font-size: clamp(1.5rem, 0.9rem + 1.8vw, 2.75rem);
		font-weight: 700;
		line-height: 1;
		letter-spacing: 0.05em;
		/* An underline that draws in on hover. */
		background: linear-gradient(#29a8ef, #29a8ef) left bottom / 0 2px no-repeat;
	}

	/* Rising into place, the label just ahead of the number. */
	.call-label,
	.call-number {
		opacity: 0;
		transform: translateY(0.6em);
	}

	.working .call-label,
	.working .call-number,
	:global(html[data-lights='on']) .call-label,
	:global(html[data-lights='on']) .call-number {
		opacity: 1;
		transform: none;
	}

	.working .call-label {
		transition:
			opacity 0.55s calc(var(--swap-at) + 0.3s) ease-out,
			transform 0.55s calc(var(--swap-at) + 0.3s) cubic-bezier(0.2, 0.7, 0.3, 1);
	}

	.working .call-number {
		transition:
			opacity 0.55s calc(var(--swap-at) + 0.42s) ease-out,
			transform 0.55s calc(var(--swap-at) + 0.42s) cubic-bezier(0.2, 0.7, 0.3, 1),
			background-size 0.3s,
			color 0.2s;
	}

	/* Only where hovering is real: on touch screens a tap would leave it stuck on. */
	@media (hover: hover) {
		.start:hover {
			background: #29a8ef;
			color: #00112e;
		}

		.start:hover .chevron {
			transform: translateX(0.25em);
		}

		.call:hover .call-number {
			color: #fff;
			background-size: 100% 2px;
		}

		.cue:hover {
			color: #fff;
		}
	}

	/* Pointing on down the page, once the number's in. */
	.cue {
		display: grid;
		justify-items: center;
		gap: 0.6em;
		/* Balances the letter-spacing trailing the last letter. */
		padding-inline-start: 0.3em;
		border-radius: 4px;
		color: #9db3da;
		font: 600 0.75rem / 1 'Saira Variable', system-ui, sans-serif;
		font-stretch: 125%;
		letter-spacing: 0.3em;
		text-decoration: none;
		text-transform: uppercase;
		opacity: 0;
		visibility: hidden;
		transition: color 0.2s;
	}

	.working .cue,
	:global(html[data-lights='on']) .cue {
		opacity: 1;
		visibility: visible;
		transition:
			opacity 0.6s calc(var(--swap-at) + 1s) ease-out,
			color 0.2s;
	}

	.cue:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 6px;
	}

	.cue-chevron {
		width: 1.15em;
		height: 0.66em;
		fill: none;
		stroke: #3d86f5;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
		animation: bob 1.8s ease-in-out infinite;
	}

	@keyframes bob {
		50% {
			transform: translateY(0.35em);
		}
	}

	.chevron {
		width: 0.55em;
		height: 0.95em;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
		transition: transform 0.2s;
	}

	.handset {
		width: 1.25em;
		height: 1.25em;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linejoin: round;
	}

	/*
	 * Film grain over the whole site: a little texture, and it dithers away
	 * banding in the dark gradients. It eases back, but doesn't vanish, under
	 * the work lights.
	 */
	.grain {
		position: fixed;
		inset: 0;
		z-index: 3;
		pointer-events: none;
		opacity: calc(0.05 - 0.025 * var(--daylight, 0));
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
	}

	/* The rest of the site, on down the wall. */
	.section {
		padding: clamp(4.5rem, 14vh, 9rem) var(--edge);
		background: var(--wall-lit);
		color: #b4c1d9;
		font: 400 clamp(1rem, 0.94rem + 0.25vw, 1.125rem) / 1.7 system-ui, sans-serif;
	}

	.section-inner {
		display: grid;
		gap: clamp(1.5rem, 4vw, 4rem);
		max-width: 72rem;
		margin-inline: auto;
	}

	/* Heading on the left, words on the right, where there's room. */
	@media (min-width: 56rem) {
		.section-inner {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		}
	}

	.eyebrow {
		margin: 0 0 1.1rem;
		color: #3d86f5;
		font: 600 0.8rem / 1 'Saira Variable', system-ui, sans-serif;
		font-stretch: 125%;
		letter-spacing: 0.3em;
		text-transform: uppercase;
	}

	h2 {
		margin: 0;
		color: #eef1f6;
		font: 700 clamp(1.75rem, 1.2rem + 2vw, 2.75rem) / 1.15 'Saira Variable', system-ui, sans-serif;
		font-stretch: 112%;
		text-wrap: balance;
	}

	.prose p {
		max-width: 60ch;
		margin: 0 0 1.2em;
	}

	.prose p:last-child {
		margin-bottom: 0;
	}

	/* Tall enough to scroll its heading up to the top. */
	.work {
		min-height: 70vh;
		min-height: 70svh;
	}

	/*
	 * Phones held upright: there's no room beside the cord, so everything
	 * lines up in one centred column. The logo goes up top, and the button
	 * and the menu below it stay at the bottom, where thumbs can reach them.
	 * The bulb hangs in between, its cord running down past the logo (see the
	 * cord length in PendantLight.svelte).
	 */
	@media (max-width: 40rem) and (orientation: portrait) {
		.layout {
			gap: clamp(1.75rem, 5vh, 3rem);
		}

		/* Its children join the column. */
		.footer {
			display: contents;
		}

		/* The logo, stacked: the emblem on top, the name beneath. Clear of the work light. */
		.brand-wrap {
			order: -1;
			align-self: center;
			width: min(72%, 16rem);
			margin-top: calc(clamp(5.5rem, 15vh, 8.5rem) - var(--edge));
		}

		.brand {
			width: 100%;
		}

		.logo-wide {
			display: none;
		}

		.logo-stacked {
			display: block;
		}

		/* At the very bottom. No rods to run past the logo: it's fixed to the wall instead. */
		.menu {
			--shelf-rods: none;
			order: 1;
			align-self: center;
			width: min(100%, 26rem);
			margin-top: 0;
		}

		.cta {
			align-self: center;
			width: min(100%, 26rem);
			margin-top: auto;
		}

		.start {
			justify-self: stretch;
		}

		.call-label {
			font-size: 0.75rem;
		}

		/* There's room for it to be bolder here, across the column. */
		.call-number {
			font-size: min(1.9rem, 8vw);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		/* The lights just fade up, so there's no flicker to wait out. */
		.footer {
			--swap-at: 0.2s;
		}

		.cue-chevron {
			animation: none;
		}

		.working .start,
		.call-label,
		.call-number {
			transform: none;
		}
	}
</style>
