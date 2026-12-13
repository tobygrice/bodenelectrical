/**
 * A bank of off-screen fluorescent work lights. Unlike a filament they don't
 * glow up: they strike with a few hard, stuttering flashes, then hold steady.
 * `level` is how much of the room they light, 0..1.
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

export class OverheadLights {
	level = 0;
	private target = 0;
	private time = 0;
	private queue: [number, number][] = [];
	private gentle: boolean;

	/** `gentle` swaps the stutter for a smooth fade, for reduced-motion users. */
	constructor(options: { gentle?: boolean } = {}) {
		this.gentle = options.gentle ?? false;
	}

	get switchedOn() {
		return this.queue.length > 0 || this.target > 0;
	}

	/** True once the lights are fully on and steady. */
	get settled() {
		return this.switchedOn && !this.queue.length && this.level > 0.999;
	}

	/** Strike them; or, `instantly`, have them already on and steady. */
	switchOn(instantly = false) {
		if (this.switchedOn) return;
		if (instantly) {
			this.target = this.level = 1;
			return;
		}
		for (const [at, level] of this.gentle ? GENTLE : STRIKE) {
			this.queue.push([this.time + at, level]);
		}
	}

	update(dt: number) {
		this.time += dt;
		while (this.queue.length && this.queue[0][0] <= this.time) {
			this.target = this.queue.shift()![1];
		}
		const tau = this.gentle ? GENTLE_RESPONSE_TIME : RESPONSE_TIME;
		this.level += (this.target - this.level) * (1 - Math.exp(-dt / tau));
		if (this.target === 1 && this.level > 0.999) this.level = 1;
	}
}
