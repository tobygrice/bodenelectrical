<!--
	The light in the room: the bulb on its cord (grab it and swing it about),
	then the work lights it gives way to; the light they cast on the page, and
	the shadows; and the torch, when the safety switch trips them out. The
	sums behind it all are in src/lib/pendant.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { onScreenTimeout, prefersReducedMotion } from '#lib/motion.ts';
	import { Filament } from '#lib/pendant/filament.ts';
	import { mains } from '#lib/pendant/mains.svelte.ts';
	import { clamp } from '#lib/pendant/maths.ts';
	import { OverheadLights } from '#lib/pendant/overhead.ts';
	import { PanelLights } from '#lib/pendant/panels.ts';
	import { Pendant, type PendantLayout } from '#lib/pendant/physics.ts';
	import {
		BULB,
		drawFixture,
		drawLightMap,
		drawTorch,
		torchBackground,
		overheadFixtures,
		panelLayout,
		wallLight,
		type LightModel,
		type LightState,
		type PanelPose
	} from '#lib/pendant/render.ts';

	/*
	 * The canvases are fixed to the window, over the whole page: the bulb
	 * hangs from its top while the page waits, and the work lights stay up
	 * there as it scrolls, lighting whatever's beneath them.
	 */
	interface Props {
		/**
		 * Element the bulb is aimed at. It's kept well inside the pool of light and
		 * receives `--shadow-x/y/blur/alpha` custom properties for the shadow cast
		 * by the bulb, then by the work lights.
		 *
		 * If it's under the bulb, the bulb hangs clear above it; unless there's
		 * room for the bulb in the gap below it, before the next thing under the
		 * cord (as on phones), in which case it hangs there, its cord running
		 * down past the target.
		 */
		target?: HTMLElement;
		/**
		 * Other things standing off the wall that should cast shadows the same way.
		 * If they're under the bulb, it hangs clear above them. One with a
		 * `data-lift` stands that many times further off the wall, so its
		 * shadow falls longer and softer.
		 */
		casters?: HTMLElement[];
		/**
		 * Something hanging from the ceiling on rods at its ends (the shelf). The
		 * work lights keep clear of the rods: if it's off to the right, one hangs
		 * centred over it and its twin over the target, if that's off to the
		 * left (or else mirrored); if it spans the middle, a single one hangs
		 * centred within it. The pool of light reaches
		 * it too, and if it's under the bulb, the bulb hangs clear above it.
		 */
		hangOver?: HTMLElement;
		/** Start with the work lights already on and the bulb gone, as if `lightsOn()` ran long ago. */
		lit?: boolean;
		/** Told `true` once it's all drawn; or `false`, if it can't be (there's no canvas, or no animation frames come). */
		onready: (ready: boolean) => void;
	}

	let { target, casters = [], hangOver, lit = false, onready }: Props = $props();

	let start: (() => Promise<void>) | undefined;
	let held: (() => boolean) | undefined;
	let power: ((live: boolean) => void) | undefined;

	/**
	 * Yank the cord into the ceiling, tearing the bulb off to fall; then drop
	 * the panel work lights out of the ceiling, and strike them to light the
	 * page evenly. The light they give the room (0..1) is published as
	 * `--daylight` on the root element; once they're steady, everything stops.
	 * Resolves as the tubes first strike.
	 */
	export function lightsOn(): Promise<void> {
		return start?.() ?? Promise.resolve();
	}

	/** Whether someone's holding the bulb. */
	export function isHeld() {
		return held?.() ?? false;
	}

	let lightCanvas: HTMLCanvasElement;
	let fixtureCanvas: HTMLCanvasElement;
	/** The dark, with the torch on the safety switch, on the page itself (see handOver). */
	let darkRoom: HTMLElement;
	/* Safari's bars take their colours from these (see .bar-tint). */
	let barTop = $state<HTMLElement>();
	let barBottom = $state<HTMLElement>();

	/** The light map is a smooth gradient, so it can be rendered at reduced resolution. */
	const LIGHT_SCALE = 0.5;
	/** Knocks harder than this (m/s) make the filament flicker. */
	const JOLT_THRESHOLD = 2.5;
	/** How far the target sign stands off the wall, as a fraction of the bulb radius. */
	const TARGET_DEPTH = 0.4;
	/** The work lights' shadow: how dark it gets, and its softness relative to the sign's depth. */
	const OVERHEAD_SHADOW_ALPHA = 0.55;
	const OVERHEAD_SHADOW_SOFTNESS = 0.8;
	/** Seconds from the bulb being torn off to the panels letting go: the bulb's on its way out by then. */
	const DROP_DELAY = 0.35;
	/** The least room (px) the bulb needs either side to hang in a gap. */
	const BULB_ROOM = 12;
	/** The shortest the cord gets (px). */
	const MIN_CORD = 90;
	/** How long (ms) to wait for the first animation frame before giving up on them. */
	const FRAME_PATIENCE = 4000;

	type BulbCursor = '' | 'grab' | 'grabbing';

	interface Box {
		left: number;
		top: number;
		right: number;
		bottom: number;
	}

	onMount(() => {
		const lightCtx = lightCanvas.getContext('2d', { alpha: false });
		const fixtureCtx = fixtureCanvas.getContext('2d');
		if (!lightCtx || !fixtureCtx) {
			onready(false);
			return;
		}

		const startLit = lit;
		const reducedMotion = prefersReducedMotion();
		const filament = new Filament({ gentle: reducedMotion });
		const overhead = new OverheadLights({ gentle: reducedMotion });
		// Simulated for the most panels a layout has; a single panel uses the first.
		const panels = new PanelLights(2, { gentle: reducedMotion });

		/** Where the room's top left corner is on screen: everything's measured from there. */
		let origin = { x: 0, y: 0 };
		let width = 0;
		let height = 0;
		function locate() {
			const room = lightCanvas.getBoundingClientRect();
			origin = { x: room.left, y: room.top };
			width = room.width || window.innerWidth;
			height = room.height || window.innerHeight;
		}
		/** An element's box, in the room. */
		function boxOf(el: HTMLElement): Box {
			const b = el.getBoundingClientRect();
			return {
				left: b.left - origin.x,
				top: b.top - origin.y,
				right: b.right - origin.x,
				bottom: b.bottom - origin.y
			};
		}
		locate();

		const pose = {
			layout: panelLayout(width, height),
			offsets: [0, 0],
			opacity: 0
		} satisfies PanelPose;
		/** Whether the lights-on sequence has started. */
		let begun = false;
		/** Whether the bulb's been taken down without being seen to go (when starting lit). */
		let removed = false;
		/** Whether the work lights have struck yet, and who's waiting for them to. */
		let struck = false;
		let waiting: (() => void)[] = [];
		/** Countdown to dropping the panels, once the bulb's been torn off. */
		let dropIn: number | null = null;
		const model: LightModel = { distance: 600, exposure: 4.5 };
		const light: LightState = {
			x: 0,
			y: 0,
			luminance: 0,
			temperature: 0,
			color: filament.color,
			ambient: 0
		};
		/** Everything casting a shadow: the target, then the casters (each `lift` times as far off the wall). */
		let shadowed: { el: HTMLElement; x: number; y: number; lift: number; shadow: string }[] = [];
		let depth = 8;
		let measuredTarget: HTMLElement | undefined;
		let measuredCasters: HTMLElement[] | undefined;
		let measuredHangOver: HTMLElement | undefined;

		/*
		 * The light at the top and bottom edges of the window (0..255 per
		 * channel), read off the light map, for tinting Safari's bars to match
		 * (see .bar-tint). Starts as the dark, unlit room.
		 */
		const edgeLight = { top: [10, 11, 15], bottom: [10, 11, 15] };
		const wall = hexColour(getComputedStyle(document.documentElement).getPropertyValue('--wall')) ?? [7, 26, 72];
		const tints = { top: '', bottom: '' };
		/** Whether the room's light has changed since the edges were last read. */
		let edgesStale = true;
		let sampledAt = -Infinity;
		const grainLayer = document.querySelector<HTMLElement>('.grain');
		/** How much the film grain shows (it fades as the lights come up). */
		let grain = 0;

		/**
		 * Read the light map's edges, if the light's changed: a few times a
		 * second while it's changing, or `now`. Reading a canvas back stalls
		 * the drawing (badly, on iPhones), so never just for the torch moving,
		 * which happens every frame of a scroll.
		 */
		function sampleEdges(now = false) {
			if (!edgesStale) return;
			const t = performance.now();
			if (!now && t - sampledAt < 100) return;
			sampledAt = t;
			const w = lightCanvas.width;
			const h = lightCanvas.height;
			if (!w || !h) return;
			edgesStale = false;
			const x = Math.floor(w / 2);
			edgeLight.top = Array.from(lightCtx!.getImageData(x, 0, 1, 1).data.subarray(0, 3));
			edgeLight.bottom = Array.from(lightCtx!.getImageData(x, h - 1, 1, 1).data.subarray(0, 3));
			grain = grainLayer ? GRAIN.cover * Number(getComputedStyle(grainLayer).opacity) : 0;
			tintBars();
		}

		/**
		 * Each bar takes the colour of what's at that edge of the window (the
		 * wall, or the floor), as lit there, under the page's film grain.
		 */
		function tintBars() {
			for (const edge of ['top', 'bottom'] as const) {
				const y = origin.y + (edge === 'top' ? 1 : height - 1);
				const base = surfaceAt(y) ?? wall;
				const lit = base.map((c, i) => {
					const shade = (c * edgeLight[edge][i]) / 255;
					return Math.round(shade + grain * (GRAIN.tone - shade));
				});
				const value = `rgb(${lit.join(' ')})`;
				if (value === tints[edge]) continue;
				tints[edge] = value;
				const bar = edge === 'top' ? barTop : barBottom;
				if (bar) bar.style.backgroundColor = value;
			}
		}

		/** The colour, under full light, of anything at this height on screen that isn't the wall (marked `data-surface`). */
		function surfaceAt(y: number) {
			for (const el of document.querySelectorAll<HTMLElement>('[data-surface]')) {
				const box = el.getBoundingClientRect();
				if (box.top <= y && box.bottom > y) return hexColour(el.dataset.surface ?? '');
			}
			return null;
		}

		let rawDpr = window.devicePixelRatio || 1;
		let dpr = Math.min(rawDpr, 2);
		const pendant = new Pendant(layoutFor(width, height), reducedMotion ? 0 : 0.1);

		let dirty = true;
		let drawnLuminance = -1;
		let drawnDaylight = -1;
		let drawnTubes = -1;

		function layoutFor(w: number, h: number): PendantLayout {
			const r = clamp(Math.min(w, h) * 0.026, 14, 32);
			const bulbOffset = BULB.glassCentre * r;
			/** From the end of the cord to the bottom of the glass. */
			const bulbLength = bulbOffset + r;
			let cordLength = clamp(h * 0.4, MIN_CORD, 560);
			const clearance = clamp(h * 0.04, 20, 48);
			const others = [hangOver, ...casters]
				.flatMap((el) => (el ? [boxOf(el)] : []))
				.filter((box) => underCord(box, w));
			const aim = target && boxOf(target);
			if (aim && underCord(aim, w)) {
				const next = Math.min(...others.filter((b) => b.top >= aim.bottom).map((b) => b.top));
				if (Number.isFinite(next) && next - aim.bottom >= bulbLength + 2 * BULB_ROOM) {
					// Centred in the gap below it (on phones, between the logo and the button).
					cordLength = (aim.bottom + next - bulbLength) / 2;
				} else {
					// Clear above it (on desktop, the logo).
					cordLength = Math.min(cordLength, aim.top - clearance - bulbLength);
				}
			} else {
				for (const box of others) cordLength = Math.min(cordLength, box.top - clearance - bulbLength);
			}
			// On a short single-column screen the gap between logo and shelf
			// can be smaller than the bulb. Hang it alongside the logo instead.
			const beside = aim && underCord(aim, w) && cordLength < MIN_CORD;
			return {
				anchorX: beside ? aim.left / 2 : w / 2,
				anchorY: 0,
				cordLength: Math.max(MIN_CORD, cordLength),
				bulbRadius: r,
				bulbOffset,
				socketRadius: BULB.socketHalfWidth * r,
				width: w,
				height: h
			};
		}

		function resize() {
			locate();
			rawDpr = window.devicePixelRatio || 1;
			dpr = Math.min(rawDpr, 2);
			fixtureCanvas.width = Math.round(width * dpr);
			fixtureCanvas.height = Math.round(height * dpr);
			lightCanvas.width = Math.ceil(width * LIGHT_SCALE);
			lightCanvas.height = Math.ceil(height * LIGHT_SCALE);
			pendant.setLayout(layoutFor(width, height));
			measure();
			// Resizing wipes the canvases, so repaint straight away rather than flash.
			dirty = true;
			edgesStale = true;
			render();
			if (handedOver) placeDarkRoom();
			// The bulb has to settle where it hangs now, if it had gone still (see frame()).
			if (!begun) wake();
			// Read the edges once it's all come to rest (see frame()), or now, if it has.
			if (!running) sampleEdges(true);
		}

		/** Whether a box is right under the cord. */
		function underCord(box: Box, w: number) {
			return box.left < w / 2 && box.right > w / 2;
		}

		/** Size the pool of light so the target and the shelf sit comfortably inside it. */
		function measure() {
			locate();
			const L = pendant.layout;
			const restX = L.anchorX;
			const restY = L.anchorY + L.cordLength + L.bulbOffset;
			measuredTarget = target;
			measuredCasters = casters;
			measuredHangOver = hangOver;
			const extent = (el?: HTMLElement) => {
				if (!el) return undefined;
				const { left, right } = boxOf(el);
				return { left, right };
			};
			pose.layout = panelLayout(width, height, extent(hangOver), extent(target));
			shadowed = [target, ...casters].flatMap((el) => {
				if (!el) return [];
				const box = boxOf(el);
				return [
					{
						el,
						x: (box.left + box.right) / 2,
						y: (box.top + box.bottom) / 2,
						lift: Number(el.dataset.lift) || 1,
						shadow: ''
					}
				];
			});
			const inPool = [target, hangOver].flatMap((el) => {
				if (!el) return [];
				const box = boxOf(el);
				return [Math.hypot((box.left + box.right) / 2 - restX, (box.top + box.bottom) / 2 - restY)];
			});
			const reach = inPool.length > 0 ? Math.max(...inPool) : Math.hypot(width, height) * 0.4;
			model.distance = clamp(reach, 160, 1600);
			depth = clamp(L.bulbRadius * TARGET_DEPTH, 5, 12);
		}

		function render() {
			const luminance = filament.luminance;
			// The room's light, and the tubes' own (which flicker as they strike).
			const daylight = overhead.level;
			const tubes = overhead.tubes;
			const moving = pendant.isGrabbing || pendant.speed > 0.2 || panels.moving;
			// With the lights out, a torch in hand: brighter as the room gets darker.
			const aim = torchOn && !handedOver ? torchAim() : null;
			const torch = aim ? 1 - daylight : 0;
			const changed =
				Math.abs(luminance - drawnLuminance) > 1e-4 ||
				Math.abs(daylight - drawnDaylight) > 1e-3 ||
				Math.abs(tubes - drawnTubes) > 1e-3;
			if (!dirty && !moving && !changed) return;
			dirty = false;
			drawnLuminance = luminance;
			drawnDaylight = daylight;
			drawnTubes = tubes;

			light.x = pendant.x[pendant.glass];
			light.y = pendant.y[pendant.glass];
			light.luminance = luminance;
			light.temperature = filament.temperature;
			light.ambient = 0.045 + 0.03 * luminance;

			drawLightMap(lightCtx!, width, height, LIGHT_SCALE, light, model, pose.layout, daylight);
			if (aim && torch > 0) drawTorch(lightCtx!, aim.x, aim.y, torchRadius(), torch);
			castShadow(daylight);

			// The fixture is drawn over the light map, so light it by hand.
			light.ambient += daylight * 0.95;
			// Without the fall (reduced motion), the bulb simply fades into the lit room.
			// Once it's fallen out of sight it's gone for good, however the window changes.
			const opacity = removed ? 0 : reducedMotion ? 1 - daylight : pendant.gone ? 0 : 1;
			pose.offsets[0] = panels.offset(0);
			pose.offsets[1] = panels.offset(1);
			pose.opacity = panels.opacity;
			drawFixture(fixtureCtx!, pendant, light, model, dpr, pose, tubes, opacity);

			root.style.setProperty('--daylight', daylight.toFixed(3));
			if (changed) edgesStale = true;
			sampleEdges();
		}

		/**
		 * The target (and any casters) stand slightly off the wall, so they throw
		 * a shadow: from the bulb, and from the work lights once they're on. The
		 * work lights hang above the screen and are big and diffuse, so their
		 * shadow falls mostly downward and is softer.
		 */
		function castShadow(daylight: number) {
			if (shadowed.length === 0) return;
			const fixtures = overheadFixtures(pose.layout);

			for (const sign of shadowed) {
				const off = depth * sign.lift;
				const k = off / model.distance;
				const ko = off / height;
				const direct = wallLight(light, model, sign.x, sign.y);
				const bulb = {
					x: (sign.x - light.x) * k,
					y: (sign.y - light.y) * k,
					blur: 1.5 + off * 0.5,
					alpha: (0.75 * direct) / (direct + light.ambient)
				};

				const fixture = fixtures.reduce((a, b) =>
					Math.abs(b.x - sign.x) < Math.abs(a.x - sign.x) ? b : a
				);
				const overhead = {
					x: (sign.x - fixture.x) * ko,
					y: (sign.y - fixture.y) * ko,
					blur: 3 + off * OVERHEAD_SHADOW_SOFTNESS,
					alpha: OVERHEAD_SHADOW_ALPHA * daylight
				};

				// Blend the two by strength; together they're darker than either.
				const total = bulb.alpha + overhead.alpha;
				const mix = (key: 'x' | 'y' | 'blur') =>
					total > 0 ? (bulb[key] * bulb.alpha + overhead[key] * overhead.alpha) / total : bulb[key];
				const next = [
					mix('x').toFixed(1),
					mix('y').toFixed(1),
					mix('blur').toFixed(1),
					(1 - (1 - bulb.alpha) * (1 - overhead.alpha)).toFixed(2)
				];
				const key = next.join();
				if (key === sign.shadow) continue;
				sign.shadow = key;
				const style = sign.el.style;
				style.setProperty('--shadow-x', `${next[0]}px`);
				style.setProperty('--shadow-y', `${next[1]}px`);
				style.setProperty('--shadow-blur', `${next[2]}px`);
				style.setProperty('--shadow-alpha', next[3]);
			}
		}

		let last = performance.now();
		const stopWaiting = onScreenTimeout(() => onready(false), FRAME_PATIENCE);
		let raf = requestAnimationFrame((now) => {
			stopWaiting();
			frame(now);
		});
		/** Whether the scene's animating: it stops once everything's still. */
		let running = true;

		/** Start animating again, if it had stopped. */
		function wake() {
			if (running) return;
			running = true;
			last = performance.now();
			raf = requestAnimationFrame(frame);
		}

		function frame(now: number) {
			raf = requestAnimationFrame(frame);
			const dt = Math.min((now - last) / 1000, 0.1);
			last = now;

			if ((window.devicePixelRatio || 1) !== rawDpr) resize();
			if (target !== measuredTarget || hangOver !== measuredHangOver) {
				// These can move the bulb's cord and the work lights, not just the shadows.
				resize();
			} else if (casters !== measuredCasters) {
				measure();
				dirty = true;
			}

			if (dropIn !== null) {
				dropIn -= dt;
				if (dropIn <= 0) {
					dropIn = null;
					dropPanels();
				}
			}
			panels.update(dt);
			pendant.update(dt);
			filament.update(dt);
			overhead.update(dt);
			if (!struck && overhead.tubes >= 0.5) strike();
			const knock = pendant.takeImpact();
			if (knock > JOLT_THRESHOLD) filament.jolt((knock - JOLT_THRESHOLD) / 6);

			// Back on and steady: the torch goes away.
			if (torchOn && !tripped && overhead.settled) {
				torchOn = false;
				dirty = true;
			}

			// Faded out with the room lit (reduced motion), the bulb's gone for good,
			// so it can't come back if the lights go out.
			if (reducedMotion && overhead.settled) removed = true;

			render();

			// With reduced motion the bulb doesn't flicker, so once it's warm and hanging still, there's nothing to draw.
			const still = !pendant.isGrabbing && pendant.speed < 0.2;
			if (reducedMotion && !begun && still && filament.temperature > 0.9999) {
				cancelAnimationFrame(raf);
				running = false;
			}

			// Lights on (or out again), panels still and the bulb gone: from here it's a static page.
			const steady = overhead.settled || (tripped && overhead.out);
			if (steady && panels.settled && (pendant.gone || reducedMotion || removed)) {
				cancelAnimationFrame(raf);
				running = false;
				// Out, on a touch screen: the page takes over the dark, torch and all.
				if (tripped && overhead.out && touch) handOver();
				// Where the light's come to rest, exactly.
				sampleEdges(true);
			}
		}

		function strike() {
			struck = true;
			for (const resolve of waiting) resolve();
			waiting = [];
			// Tripped while they were still coming on (which `power` ignores): out they go.
			if (!mains.live) power?.(false);
		}

		start = () => {
			const struckNow = struck
				? Promise.resolve()
				: new Promise<void>((resolve) => waiting.push(resolve));
			if (begun) return struckNow;
			begun = true;
			wake();
			// Hands off the bulb: it's going.
			if (pendant.isGrabbing) pendant.endGrab();
			pendant.clearPointer();
			setCursor('');
			// Out with the old bulb...
			if (!reducedMotion) pendant.detach();
			filament.cut();
			dropIn = reducedMotion ? 0 : DROP_DELAY;
			return struckNow;
		};
		held = () => pendant.isGrabbing;

		/** Whether the safety switch has cut the work lights. */
		let tripped = false;
		/**
		 * Whether there's a torch following the pointer: from when the lights
		 * trip until they're back on and steady.
		 */
		let torchOn = false;
		/** Where the mouse is, in the room, if it's over the window. */
		let pointer: { x: number; y: number } | null = null;
		/**
		 * Whether there's no mouse (a touch screen, going by the last touch, or
		 * by the screen if there hasn't been one): then the torch can't follow
		 * the pointer, so it stays on the safety switch.
		 */
		let touch = matchMedia('(hover: none)').matches;

		function torchRadius() {
			return clamp(Math.min(width, height) * 0.2, 110, 240);
		}

		/** Where the torch is shining, in the room: on the mouse, or the safety switch. */
		function torchAim() {
			if (!touch) return pointer;
			if (!mains.breaker) return null;
			const box = boxOf(mains.breaker);
			return { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
		}

		/** Redraw the torch where it's aimed now, if it's out. */
		function reaimTorch() {
			if (!torchOn) return;
			dirty = true;
			wake();
		}

		/*
		 * On a touch screen the torch stays on the safety switch, which scrolls
		 * with the page. Redrawn on the light map, which is fixed to the window,
		 * it can only catch up a frame or more after each bit of scrolling (on
		 * iPhones, well after), so it jumps about. So once the lights are out
		 * and everything's still, the dark's handed over to a layer on the page
		 * itself (.dark-room): the same light (see torchBackground), but
		 * scrolling with everything else, as smoothly as the page does. The
		 * light map takes it back when the lights come on again (or a mouse
		 * turns up, for the torch to follow).
		 */
		let handedOver = false;
		let darkRoomLight = '';

		function handOver() {
			if (handedOver || !mains.breaker) return;
			handedOver = true;
			placeDarkRoom();
			lightCanvas.style.visibility = 'hidden';
			// Hidden, the light map's still read for Safari's bars (see sampleEdges): without the torch.
			dirty = true;
			edgesStale = true;
			render();
		}

		function takeBack() {
			if (!handedOver) return;
			handedOver = false;
			// The torch back on the light map before it's shown, so there's no gap.
			dirty = true;
			render();
			lightCanvas.style.visibility = '';
			darkRoom.style.display = 'none';
			wake();
		}

		/** The torch on the switch, in the page; and the dark as tall as the page. */
		function placeDarkRoom() {
			if (!mains.breaker) return;
			const box = mains.breaker.getBoundingClientRect();
			const x = (box.left + box.right) / 2 + scrollX;
			const y = (box.top + box.bottom) / 2 + scrollY;
			const background = torchBackground(x, y, torchRadius(), light.ambient);
			if (background !== darkRoomLight) {
				darkRoomLight = background;
				darkRoom.style.background = background;
			}
			// Measured without it, so it can't make the page any taller than it is.
			darkRoom.style.display = 'none';
			darkRoom.style.height = `${document.documentElement.scrollHeight}px`;
			darkRoom.style.display = 'block';
		}

		/** The pointer's moved (or gone): a mouse's torch follows it. */
		function aimTorch(e: PointerEvent | null, at: { x: number; y: number } | null) {
			const wasTouch = touch;
			if (e) touch = e.pointerType === 'touch';
			if (!touch) takeBack();
			if (touch) {
				if (wasTouch !== touch) reaimTorch();
				return;
			}
			pointer = at;
			reaimTorch();
		}
		/**
		 * The safety switch trips: the work lights go out, leaving the room as
		 * dark as it was before they came on (without the bulb). Reset, they
		 * strike again. Only once they've first struck.
		 */
		power = (live) => {
			if (!struck || tripped === !live) return;
			tripped = !live;
			if (!live) torchOn = true;
			if (live) takeBack();
			if (live) overhead.switchOn();
			else overhead.switchOff();
			wake();
		};

		/**
		 * ...and in with the new lights, from just out of sight above the screen.
		 * They're switched on as they drop, so the first flashes of the strike
		 * catch them settling on their cables.
		 */
		function dropPanels() {
			const P = pose.layout;
			panels.drop(P.top + P.thickness + 4);
			overhead.switchOn();
		}

		/**
		 * The system's hands: open over the bulb, to say it can be grabbed, and
		 * closed while it's held. The bulb's in front of everything, so its
		 * cursor wins over links and buttons beneath (see the styles).
		 */
		let cursorNow: BulbCursor = '';
		function setCursor(cursor: BulbCursor) {
			if (cursor === cursorNow) return;
			cursorNow = cursor;
			const html = document.documentElement;
			html.style.cursor = cursor;
			html.classList.toggle('bulb-cursor', cursor !== '');
		}

		// Letting go of the bulb over a link or button mustn't click it.
		let swallowClick = false;
		let swallowTimer: ReturnType<typeof setTimeout> | undefined;
		function onClick(e: MouseEvent) {
			if (!swallowClick) return;
			swallowClick = false;
			e.preventDefault();
			e.stopPropagation();
		}

		// The pointer only touches the bulb while it's held: hovering does nothing
		// but show the open hand.
		function onPointerMove(e: PointerEvent) {
			const x = e.clientX - origin.x;
			const y = e.clientY - origin.y;
			aimTorch(e, { x, y });
			if (begun) return;
			if (pendant.isGrabbing) {
				pendant.movePointer(x, y);
			} else if (e.pointerType === 'mouse') {
				setCursor(pendant.hitTest(x, y) ? 'grab' : '');
			}
		}

		function onPointerDown(e: PointerEvent) {
			swallowClick = false;
			const x = e.clientX - origin.x;
			const y = e.clientY - origin.y;
			aimTorch(e, { x, y });
			if (begun || (e.pointerType === 'mouse' && e.button !== 0)) return;
			// Fingers are imprecise, so be generous with touch.
			const slop = e.pointerType === 'mouse' ? 6 : 18;
			if (!pendant.hitTest(x, y, slop)) return;
			e.preventDefault();
			pendant.startGrab(x, y);
			wake();
			setCursor('grabbing');
		}

		function onPointerUp(e: PointerEvent) {
			if (pendant.isGrabbing) {
				pendant.endGrab();
				swallowClick = true;
				clearTimeout(swallowTimer);
				swallowTimer = setTimeout(() => (swallowClick = false), 500);
			}
			// Let go of the bulb entirely, so the pointer stops affecting it.
			pendant.clearPointer();
			const over =
				!begun &&
				e.pointerType === 'mouse' &&
				pendant.hitTest(e.clientX - origin.x, e.clientY - origin.y);
			setCursor(over ? 'grab' : '');
		}

		function onPointerGone(e: Event) {
			pendant.clearPointer();
			setCursor('');
			// A mouse leaving the window takes its torch with it.
			if (!(e instanceof PointerEvent && e.pointerType === 'touch')) aimTorch(null, null);
		}

		/** The lights hang still while the page scrolls beneath them, so the shadows shift. */
		let reshading = false;
		let retinting = false;
		function onScroll() {
			// The floor might have come up to the bottom of the window, or gone
			// (checked once a frame, not on every scroll event).
			if (!retinting) {
				retinting = true;
				requestAnimationFrame(() => {
					retinting = false;
					tintBars();
				});
			}
			// The safety switch moves with the page, and a torch on it with it
			// (unless the page has the dark: then it's there already).
			if (touch && !handedOver) reaimTorch();
			if (reshading || !begun) return;
			reshading = true;
			requestAnimationFrame(() => {
				reshading = false;
				for (const sign of shadowed) {
					const box = boxOf(sign.el);
					sign.x = (box.left + box.right) / 2;
					sign.y = (box.top + box.bottom) / 2;
				}
				castShadow(overhead.level);
			});
		}

		const root = document.documentElement;
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', resize);
		window.addEventListener('pointermove', onPointerMove, { passive: true });
		window.addEventListener('pointerdown', onPointerDown);
		window.addEventListener('pointerup', onPointerUp);
		window.addEventListener('pointercancel', onPointerGone);
		window.addEventListener('click', onClick, true);
		window.addEventListener('blur', onPointerGone);
		root.addEventListener('pointerleave', onPointerGone);

		if (startLit) {
			// Already on, and the bulb's long gone.
			begun = removed = true;
			panels.place();
			overhead.switchOn(true);
			strike();
		} else {
			filament.switchOn();
		}
		resize();
		onready(true);
		// The web font can nudge the layout as it arrives, so measure again once it has.
		let destroyed = false;
		document.fonts?.ready.then(() => {
			if (!destroyed) resize();
		});

		return () => {
			stopWaiting();
			cancelAnimationFrame(raf);
			window.removeEventListener('resize', resize);
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('pointermove', onPointerMove);
			window.removeEventListener('pointerdown', onPointerDown);
			window.removeEventListener('pointerup', onPointerUp);
			window.removeEventListener('pointercancel', onPointerGone);
			window.removeEventListener('click', onClick, true);
			window.removeEventListener('blur', onPointerGone);
			clearTimeout(swallowTimer);
			root.removeEventListener('pointerleave', onPointerGone);
			root.style.removeProperty('--daylight');
			setCursor('');
			start = undefined;
			held = undefined;
			power = undefined;
			strike();
			destroyed = true;
		};
	});

	// After onMount (declared above), so `power` is there to call.
	$effect(() => {
		power?.(mains.live);
	});

	/**
	 * The film grain over the page (.grain, in +page.svelte), on average: it
	 * covers about half of each pixel, in a light grey. Measured off the noise.
	 */
	const GRAIN = { cover: 0.5, tone: 187 };

	/** `#rrggbb` as [r, g, b], 0..255. */
	function hexColour(hex: string) {
		const match = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex.trim());
		return match ? [1, 2, 3].map((i) => parseInt(match[i], 16)) : null;
	}
</script>

<canvas class="light-map" bind:this={lightCanvas} aria-hidden="true"></canvas>
<canvas class="fixture" bind:this={fixtureCanvas} aria-hidden="true"></canvas>
<div class="dark-room" bind:this={darkRoom} aria-hidden="true"></div>
<div class="bar-tint top" bind:this={barTop} aria-hidden="true"></div>
<div class="bar-tint bottom" bind:this={barBottom} aria-hidden="true"></div>

<style>
	/* Until it's drawn (or without JavaScript, for good), the page shows as it is, lit: see +page.svelte. */
	:global(html:not([data-lights])) canvas,
	:global(html:not([data-lights])) .bar-tint {
		visibility: hidden;
	}

	.fixture {
		z-index: 2;
	}

	/* Over the bulb, its cursor (set on the root) wins over whatever's beneath. */
	:global(html.bulb-cursor *) {
		cursor: inherit !important;
	}

	canvas {
		position: fixed;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}

	/*
	 * iOS Safari (from 26) shows nothing of the page under its status bar or
	 * its floating toolbar, fixed or not, so the light map can't reach there.
	 * Instead it fills each with the colour of whatever's fixed at the middle
	 * of that edge, on top: these. They paint nothing themselves (it's all
	 * padding, and the background stops short of it), but their colour is the
	 * page's as lit at that edge, kept up to date by the script. Anywhere
	 * else, they're invisible.
	 */
	.bar-tint {
		position: fixed;
		z-index: 5;
		left: 0;
		right: 0;
		height: 0;
		padding-top: 16px;
		background-clip: content-box;
		/* The dark room, as it looks before the script's had a look. */
		background-color: rgb(5 6 9);
		pointer-events: none;
	}

	.top {
		top: 0;
	}

	.bottom {
		bottom: 0;
	}

	/*
	 * The dark, on the page instead (see handOver): over it like the light
	 * map, but from the top of the page down, scrolling with it.
	 */
	.dark-room {
		display: none;
		position: absolute;
		z-index: 1;
		top: 0;
		left: 0;
		width: 100%;
		mix-blend-mode: multiply;
		pointer-events: none;
	}

	/* The light map covers the page (and anything lit by the bulb); the fixture sits on top. */
	.light-map {
		z-index: 1;
		mix-blend-mode: multiply;
		/* The dark, unlit room, for a moment without the light map (as the window changes size, say). */
		background: rgb(10 11 15);
	}
</style>
