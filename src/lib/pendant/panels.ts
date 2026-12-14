/**
 * Suspended LED panel lights that drop a short way out of the ceiling on
 * their cables, catch with a little bounce, and settle. Each panel's offset
 * is in CSS px from its resting height: negative is above it.
 */

/** Fall acceleration, px/s². Brisk, so even a short drop reads as a fall. */
const GRAVITY = 3200;
/** The cables are steel, so they catch hard: a short, quick bounce. */
const BOUNCE_PERIOD = 0.13;
const DAMPING_RATIO = 0.4;
/** The second panel lets go a beat after the first. */
const STAGGER = 0.07;
/** Without the drop (reduced motion), they fade in over this long, s. */
const FADE_TIME = 0.4;
const STEP = 1 / 480;

const OMEGA = (2 * Math.PI) / BOUNCE_PERIOD;
const STIFFNESS = OMEGA * OMEGA;
const DAMPING = 2 * DAMPING_RATIO * OMEGA;
/** Where the cables go taut: just above rest, which is where they stretch to under the panel's weight. */
const TAUT_AT = -GRAVITY / STIFFNESS;

export class PanelLights {
	private y: number[];
	private v: number[];
	private wait: number[];
	private time = 0;
	private leftover = 0;
	private gentle: boolean;
	private dropped = false;

	/** `gentle` skips the fall and fades them in, for reduced-motion users. */
	constructor(count: number, options: { gentle?: boolean } = {}) {
		this.gentle = options.gentle ?? false;
		this.y = new Array(count).fill(0);
		this.v = new Array(count).fill(0);
		this.wait = this.y.map((_, i) => i * STAGGER);
	}

	/** Let go, from `fall` px above their resting height (enough to start out of sight). */
	drop(fall: number) {
		if (this.dropped) return;
		this.dropped = true;
		if (!this.gentle) this.y.fill(-fall);
	}

	/** Already hanging at rest, as if they'd dropped long ago. */
	place() {
		this.dropped = true;
		this.y.fill(0);
		this.v.fill(0);
		this.wait.fill(0);
		this.time = FADE_TIME;
	}

	offset(i: number) {
		return this.y[i];
	}

	/** How visible they are, 0..1. */
	get opacity() {
		if (!this.dropped) return 0;
		return this.gentle ? Math.min(this.time / FADE_TIME, 1) : 1;
	}

	/** True once they've dropped and stopped bouncing. */
	get settled() {
		if (!this.dropped) return false;
		if (this.gentle) return this.time >= FADE_TIME;
		return this.y.every((y, i) => Math.abs(y) < 0.05 && Math.abs(this.v[i]) < 2);
	}

	get moving() {
		return this.dropped && !this.settled;
	}

	update(dt: number) {
		if (!this.dropped) return;
		this.time += dt;
		if (this.gentle) return;
		this.leftover += dt;
		while (this.leftover >= STEP) {
			this.leftover -= STEP;
			this.step(STEP);
		}
		// Snap to rest so the scene can stop animating.
		if (this.settled) {
			this.y.fill(0);
			this.v.fill(0);
		}
	}

	private step(h: number) {
		for (let i = 0; i < this.y.length; i++) {
			if (this.wait[i] > 0) {
				this.wait[i] -= h;
				continue;
			}
			const y = this.y[i];
			const v = this.v[i];
			// Falls freely while the cables are slack; once taut, they stretch and damp.
			const a = y > TAUT_AT ? GRAVITY - STIFFNESS * (y - TAUT_AT) - DAMPING * v : GRAVITY;
			// Semi-implicit Euler: stable for this stiffness at this step.
			this.v[i] = v + a * h;
			this.y[i] = y + this.v[i] * h;
		}
	}
}
