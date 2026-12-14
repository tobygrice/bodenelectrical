<!--
	The foot of the page: a glossy epoxy workshop floor, flecked with chips,
	seen in perspective from the room. The racking stands on it, and the
	business's details are printed across the front of it (from
	src/content/site.ts).

	The floor's drawn on a canvas, flake by flake, so they shrink away towards
	the wall. Its gloss picks up the wall and the work lights overhead (lined
	up with them: see panelLayout in pendant/render.ts); the racking draws its
	own reflection (Racking.svelte).
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import site from '$content/site';
	import { panelLayout } from '$lib/pendant/render';

	interface Props {
		/** The menu shelf, which the work lights are arranged around. */
		over?: HTMLElement;
	}

	let { over }: Props = $props();
	let canvas = $state<HTMLCanvasElement>();

	// When the site was built: it's rebuilt with every change.
	const year = new Date().getFullYear();

	/**
	 * How many times smaller the chips are where the floor meets the wall than
	 * at its front edge. Bigger makes the floor look deeper.
	 */
	const DEPTH = 3;
	/**
	 * How squashed the nearest chips look, top to bottom (1 is looking straight
	 * down at them). They flatten further towards the wall.
	 */
	const TILT = 0.55;
	/** How much of the floor the chips cover. */
	const COVER = 0.4;
	/** Chip sizes (radius, px) nearest the viewer. */
	const CHIP_MIN = 1.6;
	const CHIP_MAX = 4;
	/** Chip colours, and how often each comes up. */
	const CHIPS: [string, number][] = [
		['#1d1e22', 0.24],
		['#dfe2e6', 0.18],
		['#b0b5bc', 0.2],
		['#62666d', 0.2],
		['#3a3d43', 0.18]
	];

	/** A repeatable random sequence, so the floor's the same every time. */
	function seeded(seed: number) {
		return () => {
			seed = (seed + 0x6d2b79f5) | 0;
			let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
			t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
			return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
		};
	}

	function pick(random: () => number) {
		let r = random();
		for (const [colour, share] of CHIPS) {
			if ((r -= share) < 0) return colour;
		}
		return CHIPS[0][0];
	}

	function draw() {
		if (!canvas) return;
		const width = canvas.clientWidth;
		const height = canvas.clientHeight;
		if (!width || !height) return;
		const ratio = Math.min(devicePixelRatio || 1, 2);
		canvas.width = Math.round(width * ratio);
		canvas.height = Math.round(height * ratio);
		const ctx = canvas.getContext('2d')!;
		ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
		const random = seeded(1886);

		/* How big things are at a height on screen: 1 at the front, 1 / DEPTH at the wall. */
		const scale = (y: number) => 1 / DEPTH + (1 - 1 / DEPTH) * Math.min(y / height, 1);

		// The resin: lighter where it's further off, catching more of the room.
		const base = ctx.createLinearGradient(0, 0, 0, height);
		base.addColorStop(0, '#9da3ab');
		base.addColorStop(0.4, '#878d95');
		base.addColorStop(1, '#757a81');
		ctx.fillStyle = base;
		ctx.fillRect(0, 0, width, height);

		// The chips, row by row: smaller, flatter and closer together further off.
		// (Ones too thin to see whole are drawn a pixel high, and fewer of them.)
		const meanRadius = (CHIP_MIN + CHIP_MAX) / 2.6;
		for (let y = 0; y < height + CHIP_MAX; y++) {
			const s = scale(y);
			const flat = TILT * s;
			const area = Math.max(0.75 * Math.PI * (meanRadius * s) ** 2 * flat, 2 * meanRadius * s);
			const expected = (COVER * width) / area;
			const count = Math.floor(expected) + (random() < expected % 1 ? 1 : 0);
			// Softer further off, where the gloss is at its strongest.
			ctx.globalAlpha = 0.5 + 0.4 * Math.min(y / height, 1);
			for (let i = 0; i < count; i++) {
				const x = random() * width;
				const cy = y + random();
				const r = (CHIP_MIN + (CHIP_MAX - CHIP_MIN) * random() ** 1.8) * s;
				ctx.fillStyle = pick(random);
				if (r * flat < 0.5) {
					ctx.fillRect(x, y, r * 2, 1);
					continue;
				}
				// A broken flake: a few corners, each a bit further in or out.
				const corners = 4 + Math.floor(random() * 3);
				const turn = random() * Math.PI * 2;
				ctx.beginPath();
				for (let c = 0; c < corners; c++) {
					const a = turn + (c / corners) * Math.PI * 2 + (random() - 0.5) * 0.8;
					const reach = r * (0.55 + random() * 0.45);
					ctx.lineTo(x + Math.cos(a) * reach, cy + Math.sin(a) * reach * flat);
				}
				ctx.fill();
			}
		}
		ctx.globalAlpha = 1;

		// The gloss: the wall's mirrored in it, the more so the shallower the
		// angle, so the floor runs into the wall's own colour at the back.
		const wall = ctx.createLinearGradient(0, 0, 0, height);
		wall.addColorStop(0, 'rgb(9 24 66 / 0.72)');
		wall.addColorStop(0.18, 'rgb(9 24 66 / 0.32)');
		wall.addColorStop(0.45, 'rgb(9 24 66 / 0.06)');
		wall.addColorStop(0.7, 'rgb(9 24 66 / 0)');
		ctx.fillStyle = wall;
		ctx.fillRect(0, 0, width, height);

		// A soft shadow along the foot of the wall, where less light gets in.
		const cove = ctx.createLinearGradient(0, 0, 0, 14);
		cove.addColorStop(0, 'rgb(2 6 16 / 0.45)');
		cove.addColorStop(1, 'rgb(2 6 16 / 0)');
		ctx.fillStyle = cove;
		ctx.fillRect(0, 0, width, 14);

		// The work lights are up by the wall: less of their light reaches the front.
		const falloff = ctx.createLinearGradient(0, 0, 0, height);
		falloff.addColorStop(0, 'rgb(4 7 13 / 0.1)');
		falloff.addColorStop(0.35, 'rgb(4 7 13 / 0.32)');
		falloff.addColorStop(1, 'rgb(4 7 13 / 0.78)');
		ctx.fillStyle = falloff;
		ctx.fillRect(0, 0, width, height);

		/*
		 * The work lights, mirrored: they hang well above the floor, so their
		 * reflections show up well in front of the wall, not at its foot. Faint,
		 * soft streaks, rippled by the resin.
		 */
		const panels = panelLayout(width, innerHeight, over && extent(over));
		const centre = height * 0.78;
		const reach = height * 0.75;
		ctx.globalCompositeOperation = 'lighter';
		for (const x of panels.xs) {
			const across = panels.width * 0.2;
			const streak = ctx.createRadialGradient(x, centre, 0, x, centre, reach);
			streak.addColorStop(0, 'rgb(200 215 245 / 0.26)');
			streak.addColorStop(0.45, 'rgb(190 205 240 / 0.1)');
			streak.addColorStop(1, 'rgb(190 205 240 / 0)');
			ctx.save();
			ctx.translate(x, 0);
			ctx.scale(across / reach, 1);
			ctx.translate(-x, 0);
			ctx.fillStyle = streak;
			ctx.fillRect(x - reach, 0, reach * 2, height);
			ctx.restore();

			// Glints off the orange peel where the streak's brightest.
			for (let i = 0; i < 140; i++) {
				const gy = height * (0.3 + 0.7 * random() ** 0.8);
				const s = scale(gy);
				const gx = x + (random() + random() + random() - 1.5) * across * 0.8;
				const strength = 1 - Math.abs(gy - centre) / reach;
				ctx.fillStyle = `rgb(235 242 255 / ${0.14 * strength})`;
				ctx.beginPath();
				ctx.ellipse(gx, gy, (1 + random() * 3.5) * s * 2, (1 + random()) * s * TILT * s + 0.3, 0, 0, Math.PI * 2);
				ctx.fill();
			}
		}
		ctx.globalCompositeOperation = 'source-over';

		// A little darker out to the sides.
		const corners = ctx.createLinearGradient(0, 0, width, 0);
		corners.addColorStop(0, 'rgb(0 0 0 / 0.3)');
		corners.addColorStop(0.2, 'rgb(0 0 0 / 0)');
		corners.addColorStop(0.8, 'rgb(0 0 0 / 0)');
		corners.addColorStop(1, 'rgb(0 0 0 / 0.3)');
		ctx.fillStyle = corners;
		ctx.fillRect(0, 0, width, height);
	}

	function extent(element: HTMLElement) {
		const { left, right } = element.getBoundingClientRect();
		return { left, right };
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

<footer>
	<canvas bind:this={canvas} aria-hidden="true"></canvas>
	<div class="details">
		<div class="line">
			<p>
				<span class="row">
					<span>&copy; {year} {site.name}</span>
					<a href="mailto:{site.email}">{site.email}</a>
				</span>
				<span>Licence {site.licence}</span>
			</p>
			<p class="credit">
				<span>{site.credit}</span>
				<a href="https://{site.creditLink}" rel="noopener">{site.creditLink}</a>
			</p>
		</div>
	</div>
</footer>

<style>
	/*
	 * The floor, with the details laid over its front edge. The footer's not
	 * positioned, so the racking standing on it, and its reflection, draw over
	 * the floor; the details are, so they draw over the reflection.
	 */
	footer {
		display: grid;
		min-height: var(--floor-height);
		/* Until it's drawn. */
		background: linear-gradient(#5f646b, #2a2c30);
	}

	canvas,
	.details {
		grid-area: 1 / 1;
	}

	canvas {
		display: block;
		width: 100%;
		height: 100%;
		/* Sized by the footer, not by how many pixels it's drawn with. */
		contain: size;
	}

	/* Clear of the back of the floor, where the racking stands. */
	.details {
		position: relative;
		display: flex;
		align-items: end;
		padding: calc(0.45 * var(--floor-height)) var(--edge) clamp(0.9rem, 2vh, 1.3rem);
		/*
		 * Starting in line with the racking above, which is centred in the room
		 * left of the menu shelf (see Section.svelte), and running out to the
		 * right-hand side of the page.
		 */
		padding-left: calc(
			var(--edge) +
				max(0px, (100% - 2 * var(--edge) - var(--shelf-width) - clamp(1.5rem, 4vw, 4rem) - 72rem) / 2)
		);
		color: #b6bfcd;
		font: 500 0.78rem / 1.5 var(--font-display);
		font-stretch: 110%;
		letter-spacing: 0.04em;
		text-shadow: 0 1px 3px rgb(0 0 0 / 0.8);
	}

	.line {
		display: flex;
		flex: 1;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: end;
		gap: 0.6rem 2rem;
	}

	/* Each a couple of lines: the business on the left, the credit on the right. */
	p {
		display: flex;
		flex-direction: column;
		align-items: start;
		gap: 0.2rem;
		margin: 0;
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem 1.6rem;
	}

	.credit {
		align-items: end;
		text-align: right;
	}

	a {
		border-radius: 2px;
		color: #e2e8f2;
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

	/*
	 * Phones held upright: the floor stops just above the menu shelf, fixed
	 * along the bottom of the window, with wall behind the shelf (the same
	 * colour as its backdrop: see Landing.svelte).
	 */
	@media (max-width: 40rem) and (orientation: portrait) {
		footer {
			padding-bottom: calc(var(--shelf-height) + var(--edge) + 1.5rem);
			background: var(--wall);
		}

		.row {
			flex-direction: column;
		}

		.credit {
			align-items: start;
			text-align: left;
		}
	}
</style>
