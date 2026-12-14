/** Whether whoever's looking has asked for less movement on screen. Browser only. */
export function prefersReducedMotion(): boolean {
	return matchMedia('(prefers-reduced-motion: reduce)').matches;
}
