/*
 * The page holds still on the landing, in the dark, until the work lights
 * strike. Any try at moving on turns them on: scrolling, swiping, the keys,
 * the shelf, the cue, tabbing past the landing. Then links further down the
 * page glide there.
 */
import { prefersReducedMotion } from '$lib/motion';

/** Keys that would scroll down the page. (Space too, without Shift.) */
const SCROLL_KEYS = ['ArrowDown', 'PageDown', 'End'];
/** How far (px) a finger has to move up the screen to count as a swipe. */
const SWIPE_DISTANCE = 24;

interface Options {
	/** The landing: tabbing out of it turns the lights on. */
	room: () => HTMLElement | undefined;
	/** Whether the bulb's being swung about, which isn't a swipe. */
	isHeld: () => boolean;
	/** Turns the lights on, resolving once the page can scroll. */
	getToWork: () => Promise<void>;
}

/**
 * Starts listening, and returns a function that stops. Add it after the
 * bulb's own handlers (in the page's onMount, as children mount first), so
 * a click it swallows after a drag arrives here already cancelled.
 */
export function waitForLights({ room, isHeld, getToWork }: Options): () => void {
	const root = document.documentElement;
	const locked = () => root.dataset.lights === 'off';
	const reducedMotion = prefersReducedMotion();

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
		getToWork();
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
		if (isHeld()) {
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
		const landing = room();
		if (locked() && landing && !landing.contains(e.target as Node)) getToWork();
	}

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
}
