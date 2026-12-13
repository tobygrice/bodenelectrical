<script lang="ts">
	import { onMount } from 'svelte';
	import grabCursorImage from '$lib/assets/cursor-grab.svg';
	import hoverCursorImage from '$lib/assets/cursor-hover.svg';
	import { Filament } from '$lib/pendant/filament';
	import { OverheadLights } from '$lib/pendant/overhead';
	import { PanelLights } from '$lib/pendant/panels';
	import { Pendant, type PendantLayout } from '$lib/pendant/physics';
	import {
		BULB,
		drawFixture,
		drawLightMap,
		overheadFixtures,
		panelLayout,
		wallLight,
		type LightModel,
		type LightState,
		type PanelPose
	} from '$lib/pendant/render';

	interface Props {
		/**
		 * Element the bulb is aimed at. It's kept well inside the pool of light and
		 * receives `--shadow-x/y/blur/alpha` custom properties for the shadow cast
		 * by the bulb, then by the work lights. If it's under the bulb, the cord is
		 * kept short enough for the bulb to hang clear above it.
		 */
		target?: HTMLElement;
		/** Other things standing off the wall that should cast shadows the same way. */
		casters?: HTMLElement[];
		/**
		 * Something hanging from the ceiling on rods at its ends (the shelf). The
		 * work lights keep clear of the rods: if it's off to the right, one hangs
		 * centred over it and its twin is mirrored on the left; if it spans the
		 * middle, a single one hangs centred within it. The pool of light reaches
		 * it too.
		 *
		 * If it's under the bulb, the cord is kept short enough for the bulb to
		 * hang clear above it. If the target is above it under the bulb as well
		 * (as on phones), the bulb hangs in the gap between them, its cord running
		 * down past the target.
		 */
		hangOver?: HTMLElement;
	}

	let { target, casters = [], hangOver }: Props = $props();

	let start: (() => void) | undefined;

	/**
	 * Yank the cord into the ceiling, tearing the bulb off to fall; then drop
	 * the panel work lights out of the ceiling, and strike them to light the
	 * page evenly. Their brightness (0..1) is published as `--daylight` on the
	 * root element; once they're steady, everything stops.
	 */
	export function lightsOn() {
		start?.();
	}

	let lightCanvas: HTMLCanvasElement;
	let fixtureCanvas: HTMLCanvasElement;

	/** The light map is a smooth gradient, so it can be rendered at reduced resolution. */
	const LIGHT_SCALE = 0.5;
	/** Lightning-bolt pointer shown over the bulb, hotspot at its sharp point; the system hand is the fallback. */
	const HOVER_CURSOR = `url("${hoverCursorImage}") 10 3, grab`;
	/** The same bolt, smaller, while the bulb is held. */
	const GRAB_CURSOR = `url("${grabCursorImage}") 10 3, grabbing`;
	/** Knocks harder than this (m/s) make the filament flicker. */
	const JOLT_THRESHOLD = 2.5;
	/** How far the target sign stands off the wall, as a fraction of the bulb radius. */
	const TARGET_DEPTH = 0.4;
	/** The work lights' shadow: how dark it gets, and its softness relative to the sign's depth. */
	const OVERHEAD_SHADOW_ALPHA = 0.55;
	const OVERHEAD_SHADOW_SOFTNESS = 0.8;
	/** Seconds from the bulb being torn off to the panels letting go: the bulb's on its way out by then. */
	const DROP_DELAY = 0.35;

	onMount(() => {
		const lightCtx = lightCanvas.getContext('2d', { alpha: false });
		const fixtureCtx = fixtureCanvas.getContext('2d');
		if (!lightCtx || !fixtureCtx) return;

		const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const filament = new Filament({ gentle: reducedMotion });
		const overhead = new OverheadLights({ gentle: reducedMotion });
		// Simulated for the most panels a layout has; a single panel uses the first.
		const panels = new PanelLights(2, { gentle: reducedMotion });
		const pose = {
			layout: panelLayout(window.innerWidth, window.innerHeight),
			offsets: [0, 0],
			opacity: 0
		} satisfies PanelPose;
		/** Whether the lights-on sequence has started. */
		let begun = false;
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
		/** Everything casting a shadow: the target, then the casters. */
		let shadowed: { el: HTMLElement; x: number; y: number; shadow: string }[] = [];
		let depth = 8;
		let measuredTarget: HTMLElement | undefined;
		let measuredCasters: HTMLElement[] | undefined;
		let measuredHangOver: HTMLElement | undefined;

		let width = window.innerWidth;
		let height = window.innerHeight;
		let rawDpr = window.devicePixelRatio || 1;
		let dpr = Math.min(rawDpr, 2);
		const pendant = new Pendant(layoutFor(width, height), reducedMotion ? 0 : 0.1);

		let dirty = true;
		let drawnLuminance = -1;
		let drawnDaylight = -1;

		function layoutFor(w: number, h: number): PendantLayout {
			const r = clamp(Math.min(w, h) * 0.026, 14, 32);
			const bulbOffset = BULB.glassCentre * r;
			/** From the end of the cord to the bottom of the glass. */
			const bulbLength = bulbOffset + r;
			let cordLength = clamp(h * 0.4, 90, 560);
			const shelf = hangOver?.getBoundingClientRect();
			const logo = target?.getBoundingClientRect();
			const below = [shelf, logo].filter((box): box is DOMRect => !!box && underCord(box, w));
			if (shelf && logo && below.length === 2 && logo.bottom < shelf.top) {
				// Centred in the gap between the target and the shelf (on phones, the logo and menu).
				cordLength = (logo.bottom + shelf.top - bulbLength) / 2;
			} else {
				// Clear above whatever's under it (on desktop, the logo).
				const clearance = clamp(h * 0.04, 20, 48);
				for (const box of below) cordLength = Math.min(cordLength, box.top - clearance - bulbLength);
			}
			cordLength = Math.max(90, cordLength);
			return {
				anchorX: w / 2,
				anchorY: 0,
				cordLength,
				bulbRadius: r,
				bulbOffset,
				socketRadius: BULB.socketHalfWidth * r,
				width: w,
				height: h
			};
		}

		function resize() {
			width = window.innerWidth;
			height = window.innerHeight;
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
			render();
		}

		/** Whether a box is right under the cord, as things are on phones. */
		function underCord(box: DOMRect, w: number) {
			return box.left < w / 2 && box.right > w / 2;
		}

		/** Size the pool of light so the target and the shelf sit comfortably inside it. */
		function measure() {
			const L = pendant.layout;
			const restX = L.anchorX;
			const restY = L.anchorY + L.cordLength + L.bulbOffset;
			measuredTarget = target;
			measuredCasters = casters;
			measuredHangOver = hangOver;
			let over: { left: number; right: number } | undefined;
			if (hangOver) {
				const box = hangOver.getBoundingClientRect();
				over = { left: box.left, right: box.right };
			}
			pose.layout = panelLayout(width, height, over);
			shadowed = [target, ...casters].flatMap((el) => {
				if (!el) return [];
				const box = el.getBoundingClientRect();
				return [{ el, x: box.left + box.width / 2, y: box.top + box.height / 2, shadow: '' }];
			});
			const lit = [target, hangOver].flatMap((el) => {
				if (!el) return [];
				const box = el.getBoundingClientRect();
				return [Math.hypot(box.left + box.width / 2 - restX, box.top + box.height / 2 - restY)];
			});
			const reach = lit.length > 0 ? Math.max(...lit) : Math.hypot(width, height) * 0.4;
			model.distance = clamp(reach, 160, 1600);
			depth = clamp(L.bulbRadius * TARGET_DEPTH, 5, 12);
		}

		function render() {
			const luminance = filament.luminance;
			const daylight = overhead.level;
			const moving = pendant.isGrabbing || pendant.speed > 0.2 || panels.moving;
			const changed =
				Math.abs(luminance - drawnLuminance) > 1e-4 || Math.abs(daylight - drawnDaylight) > 1e-3;
			if (!dirty && !moving && !changed) return;
			dirty = false;
			drawnLuminance = luminance;
			drawnDaylight = daylight;

			light.x = pendant.x[pendant.glass];
			light.y = pendant.y[pendant.glass];
			light.luminance = luminance;
			light.temperature = filament.temperature;
			light.ambient = 0.045 + 0.03 * luminance;

			drawLightMap(lightCtx!, width, height, LIGHT_SCALE, light, model, pose.layout, daylight);
			castShadow(daylight);

			// The fixture is drawn over the light map, so light it by hand.
			light.ambient += daylight * 0.95;
			// Without the fall (reduced motion), the bulb simply fades into the lit room.
			// Once it's fallen out of sight it's gone for good, however the window changes.
			const opacity = reducedMotion ? 1 - daylight : pendant.gone ? 0 : 1;
			pose.offsets[0] = panels.offset(0);
			pose.offsets[1] = panels.offset(1);
			pose.opacity = panels.opacity;
			drawFixture(fixtureCtx!, pendant, light, model, dpr, pose, daylight, opacity);

			root.style.setProperty('--daylight', daylight.toFixed(3));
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
			const k = depth / model.distance;
			const ko = depth / height;

			for (const sign of shadowed) {
				const direct = wallLight(light, model, sign.x, sign.y);
				const bulb = {
					x: (sign.x - light.x) * k,
					y: (sign.y - light.y) * k,
					blur: 1.5 + depth * 0.5,
					alpha: (0.75 * direct) / (direct + light.ambient)
				};

				const fixture = fixtures.reduce((a, b) =>
					Math.abs(b.x - sign.x) < Math.abs(a.x - sign.x) ? b : a
				);
				const overhead = {
					x: (sign.x - fixture.x) * ko,
					y: (sign.y - fixture.y) * ko,
					blur: 3 + depth * OVERHEAD_SHADOW_SOFTNESS,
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
		let raf = requestAnimationFrame(frame);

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
			const knock = pendant.takeImpact();
			if (knock > JOLT_THRESHOLD) filament.jolt((knock - JOLT_THRESHOLD) / 6);

			render();

			// Lights on, panels still and the bulb gone: from here it's a static page.
			if (overhead.settled && panels.settled && (pendant.gone || reducedMotion)) {
				cancelAnimationFrame(raf);
			}
		}

		start = () => {
			if (begun) return;
			begun = true;
			// Hands off the bulb: it's going.
			if (pendant.isGrabbing) pendant.endGrab();
			pendant.clearPointer();
			setCursor('');
			// Out with the old bulb...
			if (!reducedMotion) pendant.detach();
			filament.cut();
			dropIn = reducedMotion ? 0 : DROP_DELAY;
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

		// Tracked separately because browsers normalise url() values when stored.
		let cursorNow = '';
		function setCursor(cursor: string) {
			if (cursor === cursorNow) return;
			cursorNow = cursor;
			document.body.style.cursor = cursor;
			// The bulb is in front of everything, so its cursor wins over links and buttons beneath.
			document.body.classList.toggle('over-bulb', cursor !== '');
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
		// but show the grab cursor.
		function onPointerMove(e: PointerEvent) {
			if (begun) return;
			if (pendant.isGrabbing) {
				pendant.movePointer(e.clientX, e.clientY);
			} else if (e.pointerType === 'mouse') {
				setCursor(pendant.hitTest(e.clientX, e.clientY) ? HOVER_CURSOR : '');
			}
		}

		function onPointerDown(e: PointerEvent) {
			swallowClick = false;
			if (begun || (e.pointerType === 'mouse' && e.button !== 0)) return;
			// Fingers are imprecise, so be generous with touch.
			const slop = e.pointerType === 'mouse' ? 6 : 18;
			if (!pendant.hitTest(e.clientX, e.clientY, slop)) return;
			e.preventDefault();
			pendant.startGrab(e.clientX, e.clientY);
			setCursor(GRAB_CURSOR);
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
			if (e.pointerType === 'mouse') {
				setCursor(pendant.hitTest(e.clientX, e.clientY) ? HOVER_CURSOR : '');
			}
		}

		function onPointerGone() {
			pendant.clearPointer();
			setCursor('');
		}

		const root = document.documentElement;
		window.addEventListener('resize', resize);
		window.addEventListener('pointermove', onPointerMove, { passive: true });
		window.addEventListener('pointerdown', onPointerDown);
		window.addEventListener('pointerup', onPointerUp);
		window.addEventListener('pointercancel', onPointerGone);
		window.addEventListener('click', onClick, true);
		window.addEventListener('blur', onPointerGone);
		root.addEventListener('pointerleave', onPointerGone);

		resize();
		filament.switchOn();
		// The web font can nudge the layout as it arrives, so measure again once it has.
		let destroyed = false;
		document.fonts?.ready.then(() => {
			if (!destroyed) resize();
		});

		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener('resize', resize);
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
			destroyed = true;
		};
	});

	function clamp(v: number, min: number, max: number) {
		return Math.min(Math.max(v, min), max);
	}
</script>

<canvas class="light-map" bind:this={lightCanvas} aria-hidden="true"></canvas>
<canvas class="fixture" bind:this={fixtureCanvas} aria-hidden="true"></canvas>

<style>
	.fixture {
		z-index: 2;
	}

	:global(body.over-bulb *) {
		cursor: inherit !important;
	}

	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}

	/* The light map covers the page (and anything lit by the bulb); the fixture sits on top. */
	.light-map {
		z-index: 1;
		mix-blend-mode: multiply;
		/* Lights off until the script takes over, so the page never flashes lit. */
		background: rgb(10 11 15);
	}
</style>
