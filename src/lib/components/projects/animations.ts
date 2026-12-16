/*
 * What the dialogs' take-downs and put-backs share (see Viewer.svelte and
 * JobList.svelte): either can be overtaken by the other, partway through.
 */
import { onDestroy } from 'svelte';

/** A dialog's animations. Call it as the component's set up: they stop when it goes. */
export function dialogAnimations() {
	let running: Animation[] = [];
	let turn = 0;

	/** Runs one, settling once it's finished or stopped. */
	function animate(element: Element | undefined, keyframes: Keyframe[], options: KeyframeAnimationOptions) {
		if (!element) return Promise.resolve();
		const animation = element.animate(keyframes, options);
		running.push(animation);
		return animation.finished.catch(() => {});
	}

	/** Stops them all, letting go of whatever they'd set. */
	function stop() {
		for (const animation of running) animation.cancel();
		running = [];
	}

	/** Starts a take-down or put-back, and returns whether it's still the latest, for it to check after each wait. */
	function begin() {
		const mine = ++turn;
		return () => mine === turn;
	}

	onDestroy(() => {
		turn++;
		stop();
	});

	return { animate, begin, stop };
}
