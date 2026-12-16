/** Whether whoever's looking has asked for less movement on screen. Browser only. */
export function prefersReducedMotion(): boolean {
	return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Calls `late` once the page has been on screen for `ms` without a break, for
 * when animation frames that should have come by then haven't. Browsers hold
 * them back while a tab's in the background (opened to look at later, say), so
 * time spent there doesn't count. Returns a function that calls it off.
 * Browser only.
 */
export function onScreenTimeout(late: () => void, ms: number): () => void {
	let timer: ReturnType<typeof setTimeout> | undefined;
	function restart() {
		clearTimeout(timer);
		if (!document.hidden) timer = setTimeout(finish, ms);
	}
	function stop() {
		clearTimeout(timer);
		document.removeEventListener('visibilitychange', restart);
	}
	function finish() {
		stop();
		late();
	}
	document.addEventListener('visibilitychange', restart);
	restart();
	return stop;
}
