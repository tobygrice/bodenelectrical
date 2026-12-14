/** Small sums shared by the light's physics, its simulation and its drawing. */

export function clamp(v: number, min: number, max: number): number {
	return Math.min(Math.max(v, min), max);
}

/** Eases from 0 at `a` to 1 at `b`, smoothly at both ends. */
export function smoothstep(a: number, b: number, v: number): number {
	const t = clamp((v - a) / (b - a), 0, 1);
	return t * t * (3 - 2 * t);
}
