/**
 * A bank of fluorescent work lights. Unlike a filament they don't glow up:
 * the tubes strike with a few hard, stuttering flashes, then hold steady.
 * `tubes` is how bright the tubes themselves are, 0..1, stutter and all; it
 * lights the panels and the glow right around them. `level` is how much of
 * the room they light, 0..1: the tubes' light, smoothed, so the room only
 * pulses faintly as they strike, then comes up gently.
 */

type Keyframes = ReadonlyArray<readonly [at: number, level: number]>;

/** Seconds after `switchOn()`, leaving a beat of darkness first. */
const STRIKE: Keyframes = [
	[0.4, 0.9],
	[0.46, 0],
	[0.6, 0.4],
	[0.64, 0],
	[0.86, 1],
	[0.93, 0.15],
	[0.99, 0.95],
	[1.04, 0.35],
	[1.09, 1]
];

const GENTLE: Keyframes = [[0.2, 1]];

/** Tubes snap on almost instantly; the gentle version fades. */
const RESPONSE_TIME = 0.012;
const GENTLE_RESPONSE_TIME = 0.25;
/** How slowly the room follows the tubes, s: long enough to soak up the flashes. */
const ROOM_RESPONSE_TIME = 0.3;

export class OverheadLights {
	tubes = 0;
	level = 0;
	private target = 0;
	private time = 0;
	private queue: [number, number][] = [];
	private gentle: boolean;

	/** `gentle` swaps the stutter for a smooth fade, for reduced-motion users. */
	constructor(options: { gentle?: boolean } = {}) {
		this.gentle = options.gentle ?? false;
	}

	private get switchedOn() {
		return this.queue.length > 0 || this.target > 0;
	}

	/** True once the lights are fully on and steady. */
	get settled() {
		return this.switchedOn && !this.queue.length && this.tubes === 1 && this.level === 1;
	}

	/** True once they've been switched off and gone out, the room with them. */
	get out() {
		return !this.switchedOn && this.tubes === 0 && this.level === 0;
	}

	/**
	 * Strike them (again, after `switchOff()`, stutter and all); or,
	 * `instantly`, have them already on and steady.
	 */
	switchOn(instantly = false) {
		if (this.switchedOn) return;
		if (instantly) {
			this.target = this.tubes = this.level = 1;
			return;
		}
		for (const [at, level] of this.gentle ? GENTLE : STRIKE) {
			this.queue.push([this.time + at, level]);
		}
	}

	/** Cut the power: the tubes go out at once (even mid-strike), and the room goes dark after them. */
	switchOff() {
		this.queue = [];
		this.target = 0;
	}

	update(dt: number) {
		this.time += dt;
		while (this.queue.length && this.queue[0][0] <= this.time) {
			this.target = this.queue.shift()![1];
		}
		const tau = this.gentle ? GENTLE_RESPONSE_TIME : RESPONSE_TIME;
		this.tubes += (this.target - this.tubes) * (1 - Math.exp(-dt / tau));
		if (this.target === 1 && this.tubes > 0.999) this.tubes = 1;
		// Already a gentle fade, the gentle version lights the room as it goes.
		if (this.gentle) this.level = this.tubes;
		else this.level += (this.tubes - this.level) * (1 - Math.exp(-dt / ROOM_RESPONSE_TIME));
		// Close enough not to see the last step, so the scene can stop animating.
		if (this.tubes === 1 && this.level > 0.995) this.level = 1;
		if (this.target === 0 && this.tubes < 0.001) this.tubes = 0;
		if (this.tubes === 0 && this.level < 0.005) this.level = 0;
	}
}
