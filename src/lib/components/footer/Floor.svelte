<!--
	The floor, in front of the skirting at the foot of the wall: polished
	concrete in the wall's blue-grey, seen in perspective from the room, with
	the copyright and the website's credit along its front edge.

	It's drawn on a canvas, so its clouding and aggregate shrink away towards
	the wall. Its gloss picks up the wall and the work lights overhead (lined
	up with them: see panelLayout in pendant/render.ts).
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import site from '#content/site.ts';
	import { panelLayout } from '#lib/pendant/render.ts';

	interface Props {
		/** The menu shelf and the logo, which the work lights are arranged around (see panelLayout). */
		over?: HTMLElement;
		twin?: HTMLElement;
	}

	let { over, twin }: Props = $props();
	let floor = $state<HTMLElement>();
	let canvas = $state<HTMLCanvasElement>();

	// When the site was built: it's rebuilt with every change.
	const year = new Date().getFullYear();

	/**
	 * How many times smaller things are where the floor meets the wall than at
	 * its front edge. Bigger makes the floor look deeper.
	 */
	const DEPTH = 3.2;
	/** How squashed things on the floor look, top to bottom, nearest the viewer. */
	const TILT = 0.5;
	/** Specks of aggregate along each pixel row, per 100 px across, at the front. */
	const SPECKS = 1.4;

	/** A repeatable random sequence, so the floor's the same every time. */
	function seeded(seed: number) {
		return () => {
			seed = (seed + 0x6d2b79f5) | 0;
			let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
			t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
			return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
		};
	}

	function draw() {
		if (!canvas || !floor) return;
		const width = canvas.clientWidth;
		const height = canvas.clientHeight;
		if (!width || !height) return;
		// Where the floor's front edge is: below it, it just runs on under the
		// phone's home indicator, if there is one (see .floor).
		const front = height - (parseFloat(getComputedStyle(floor).paddingBottom) || 0);
		const ratio = Math.min(devicePixelRatio || 1, 2);
		canvas.width = Math.round(width * ratio);
		canvas.height = Math.round(height * ratio);
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
		const random = seeded(1886);

		/* How big things are at a height on screen: 1 at the front, 1 / DEPTH at the wall. */
		const scale = (y: number) => 1 / DEPTH + (1 - 1 / DEPTH) * Math.min(y / front, 1);

		// Polished concrete: lighter further off, where it catches more of the room.
		const base = ctx.createLinearGradient(0, 0, 0, front);
		base.addColorStop(0, '#3b4865');
		base.addColorStop(0.35, '#2b3651');
		base.addColorStop(1, '#1b2338');
		ctx.fillStyle = base;
		ctx.fillRect(0, 0, width, height);

		// Clouding: trowelled concrete is never one even tone. Big soft patches,
		// flattened by the angle.
		for (let i = 0; i < 34; i++) {
			const y = random() * front;
			const s = scale(y);
			const x = random() * width;
			const r = (70 + random() * 180) * s;
			const tone = random() < 0.5 ? '160 175 205' : '6 10 22';
			const alpha = 0.05 + random() * 0.06;
			ctx.save();
			ctx.translate(x, y);
			ctx.scale(1, TILT * s);
			const patch = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
			patch.addColorStop(0, `rgb(${tone} / ${alpha})`);
			patch.addColorStop(1, `rgb(${tone} / 0)`);
			ctx.fillStyle = patch;
			ctx.fillRect(-r, -r, r * 2, r * 2);
			ctx.restore();
		}

		// Fine aggregate, ground flush: tiny specks, smaller and closer together
		// further off.
		for (let y = 0; y < height; y++) {
			const s = scale(y);
			const expected = (SPECKS * width) / 100 / s;
			const count = Math.floor(expected) + (random() < expected % 1 ? 1 : 0);
			for (let i = 0; i < count; i++) {
				const size = (0.7 + random() * 1.3) * s;
				const light = random() < 0.55;
				const alpha = (0.12 + random() * 0.22) * (0.5 + 0.5 * Math.min(y / front, 1));
				ctx.fillStyle = light ? `rgb(205 214 232 / ${alpha})` : `rgb(4 7 15 / ${alpha})`;
				ctx.fillRect(random() * width, y + random(), size, Math.max(0.5, size * TILT * s));
			}
		}

		// The gloss: the wall's mirrored in it, the more so the shallower the
		// angle, so the floor runs into the wall's own colour at the back.
		const wall = ctx.createLinearGradient(0, 0, 0, front);
		wall.addColorStop(0, 'rgb(9 26 72 / 0.7)');
		wall.addColorStop(0.15, 'rgb(9 26 72 / 0.3)');
		wall.addColorStop(0.4, 'rgb(9 26 72 / 0.05)');
		wall.addColorStop(0.6, 'rgb(9 26 72 / 0)');
		ctx.fillStyle = wall;
		ctx.fillRect(0, 0, width, height);

		// The skirting's lit top edge, mirrored a little way out from the wall.
		const glint = Math.min(front * 0.1, 18);
		ctx.fillStyle = 'rgb(170 190 230 / 0.07)';
		ctx.fillRect(0, glint, width, 1);

		// A soft shadow along the foot of the skirting, where less light gets in.
		const cove = ctx.createLinearGradient(0, 0, 0, 12);
		cove.addColorStop(0, 'rgb(2 6 16 / 0.55)');
		cove.addColorStop(1, 'rgb(2 6 16 / 0)');
		ctx.fillStyle = cove;
		ctx.fillRect(0, 0, width, 12);

		// The work lights are up by the wall: less of their light reaches the front.
		const falloff = ctx.createLinearGradient(0, 0, 0, front);
		falloff.addColorStop(0, 'rgb(4 7 13 / 0.05)');
		falloff.addColorStop(0.4, 'rgb(4 7 13 / 0.28)');
		falloff.addColorStop(1, 'rgb(4 7 13 / 0.7)');
		ctx.fillStyle = falloff;
		ctx.fillRect(0, 0, width, height);

		/*
		 * The work lights, mirrored: they hang well above the floor, so their
		 * reflections show up well in front of the wall, not at its foot. Long,
		 * soft streaks, rippled a little by the polish.
		 */
		const panels = panelLayout(width, innerHeight, over && extent(over), twin && extent(twin));
		const centre = front * 0.62;
		const reach = front * 0.7;
		ctx.globalCompositeOperation = 'lighter';
		for (const x of panels.xs) {
			const across = panels.width * 0.22;
			const streak = ctx.createRadialGradient(x, centre, 0, x, centre, reach);
			streak.addColorStop(0, 'rgb(200 215 245 / 0.3)');
			streak.addColorStop(0.45, 'rgb(190 205 240 / 0.1)');
			streak.addColorStop(1, 'rgb(190 205 240 / 0)');
			ctx.save();
			ctx.translate(x, 0);
			ctx.scale(across / reach, 1);
			ctx.translate(-x, 0);
			ctx.fillStyle = streak;
			ctx.fillRect(x - reach, 0, reach * 2, height);
			ctx.restore();

			// Glints off the polish where the streak's brightest.
			for (let i = 0; i < 90; i++) {
				const gy = front * (0.2 + 0.8 * random() ** 0.8);
				const s = scale(gy);
				const gx = x + (random() + random() + random() - 1.5) * across * 0.8;
				const strength = Math.max(0, 1 - Math.abs(gy - centre) / reach);
				ctx.fillStyle = `rgb(235 242 255 / ${0.12 * strength})`;
				ctx.beginPath();
				ctx.ellipse(gx, gy, (1 + random() * 3) * s * 2, (1 + random()) * s * TILT * s + 0.3, 0, 0, Math.PI * 2);
				ctx.fill();
			}
		}
		ctx.globalCompositeOperation = 'source-over';

		// A little darker out to the sides.
		const sides = ctx.createLinearGradient(0, 0, width, 0);
		sides.addColorStop(0, 'rgb(0 0 0 / 0.3)');
		sides.addColorStop(0.2, 'rgb(0 0 0 / 0)');
		sides.addColorStop(0.8, 'rgb(0 0 0 / 0)');
		sides.addColorStop(1, 'rgb(0 0 0 / 0.3)');
		ctx.fillStyle = sides;
		ctx.fillRect(0, 0, width, height);
	}

	function extent(element: HTMLElement) {
		const { left, right } = element.getBoundingClientRect();
		return { left, right };
	}

	/** Whether the credit's link fits on the same line as the credit, with the bar between them. */
	let linkInline = $state(true);

	/**
	 * Keeps track of whether the link (just after the bar) still fits on the
	 * credit's line, or has wrapped onto one of its own. The bar's only hidden
	 * when it has, never taken out: the room that'd make could let the link
	 * back up, and the two would flip back and forth.
	 */
	function trackWrap(bar: HTMLElement) {
		const link = bar.nextElementSibling!;
		const observer = new ResizeObserver(() => {
			linkInline = link.getBoundingClientRect().top < bar.getBoundingClientRect().bottom;
		});
		observer.observe(bar.parentElement!);
		return () => observer.disconnect();
	}

	onMount(() => {
		let frame = 0;
		const redraw = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(draw);
		};
		const observer = new ResizeObserver(redraw);
		if (canvas) observer.observe(canvas);
		window.addEventListener('resize', redraw);
		// The web font can shift the menu shelf (and so the lights) as it arrives.
		document.fonts?.ready.then(redraw);
		return () => {
			cancelAnimationFrame(frame);
			observer.disconnect();
			window.removeEventListener('resize', redraw);
		};
	});
</script>

<!-- Its colour along the front edge, under full light: for Safari's toolbar (see PendantLight.svelte). -->
<div class="floor" bind:this={floor} data-surface="#0b0f1a">
	<canvas bind:this={canvas} aria-hidden="true"></canvas>
	<div class="small-print">
		<p>&copy; {year} {site.name} &nbsp;·&nbsp; <a href="/privacy">Privacy policy</a></p>
		<p>
			<!-- Held to the credit's last word, so it can't start the link's line instead. -->
			{site.credit}<span aria-hidden="true" style:visibility={linkInline ? null : 'hidden'} {@attach trackWrap}>&nbsp;|</span>
			<a href="https://{site.creditLink}">{site.creditLink}</a>
		</p>
	</div>
</div>

<style>
	/*
	 * How deep the floor is (taller if the small print needs it, on phones).
	 * Where the page runs on under a phone's home indicator (in some apps'
	 * built-in browsers, say), or under the buttons docked at the foot of the
	 * window (`--dock`, see app.css), there's that much more floor below it,
	 * so the small print stays clear of them without crowding the skirting.
	 */
	.floor {
		position: relative;
		display: flex;
		align-items: flex-end;
		min-height: clamp(4rem, 12vh, 7.5rem);
		padding-bottom: max(env(safe-area-inset-bottom, 0px), var(--dock, 0px));
		/* Until it's drawn. */
		background: linear-gradient(#2b3651, #141a2a);
	}

	/*
	 * Laid over the floor, so it's sized by the floor and never the other way
	 * round. (In the flow, its width and height in pixels would set its shape:
	 * drawn wide and short on a phone, then widened, it'd grow to match.)
	 */
	canvas {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
	}

	/*
	 * Along the front edge, in from the sides like everything else, and never
	 * right up against the skirting (on narrow phones, where it wraps).
	 */
	.small-print {
		position: relative;
		flex: 1;
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.3rem 2rem;
		padding: clamp(1rem, 3vh, 1.6rem) var(--edge);
		color: #8d9ab2;
		font: 500 0.78rem / 1.5 var(--font-body);
		letter-spacing: 0.01em;
		text-shadow: 0 1px 2px rgb(0 0 0 / 0.7);
	}

	p {
		margin: 0;
	}

	a {
		border-radius: 2px;
		color: #dbe2ee;
		text-decoration: none;
		transition: color 0.2s;
	}

	a:focus-visible {
		outline: 2px solid #29a8ef;
		outline-offset: 3px;
	}

	@media (hover: hover) {
		a:hover {
			color: #fff;
		}
	}
</style>
