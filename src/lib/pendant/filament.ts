/**
 * Incandescent filament model. Electrical power follows scripted keyframes
 * (the switch-on flicker, an occasional loose-connection twitch, knocks), and
 * the filament's temperature lags behind it. Light output and colour follow
 * the temperature, so a brief flicker glows orange instead of snapping on.
 */

type Burst = ReadonlyArray<readonly [at: number, power: number]>;

/** A struggling connection that catches after a second or so. */
const SWITCH_ON: Burst = [
	[0.55, 1],
	[0.6, 0],
	[0.8, 0.75],
	[0.84, 0],
	[1.06, 1],
	[1.13, 0.2],
	[1.19, 1],
	[1.25, 0.05],
	[1.52, 1],
	[1.58, 0.5],
	[1.63, 1]
];

const GENTLE_ON: Burst = [[0.25, 1]];

const TWITCHES: Burst[] = [
	[
		[0, 0.62],
		[0.05, 1]
	],
	[
		[0, 0.5],
		[0.04, 1],
		[0.13, 0.72],
		[0.17, 1]
	]
];

/** Thermal time constants, seconds. */
const HEAT_TIME = 0.045;
const COOL_TIME = 0.09;
const GENTLE_TIME = 0.45;

/** Light colour of a barely-glowing and a fully-hot filament. */
const EMBER = [1, 0.4, 0.1] as const;
const WARM = [1, 0.89, 0.76] as const;

export class Filament {
	power = 0;
	/** 0 = cold, 1 = running at full power. */
	temperature = 0;
	readonly color: [number, number, number] = [...WARM];

	private time = 0;
	private queue: [number, number][] = [];
	private nextTwitch = Infinity;
	private lastJolt = -Infinity;
	private gentle: boolean;

	/** `gentle` swaps flicker for a smooth fade, for reduced-motion users. */
	constructor(options: { gentle?: boolean } = {}) {
		this.gentle = options.gentle ?? false;
	}

	switchOn() {
		this.queue = [];
		this.schedule(this.gentle ? GENTLE_ON : SWITCH_ON);
		if (!this.gentle) this.nextTwitch = this.time + 6 + twitchInterval();
	}

	/** The bulb took a knock; maybe flicker. `strength` is 0..1. */
	jolt(strength: number) {
		if (this.gentle || this.queue.length || this.power < 1) return;
		if (this.time - this.lastJolt < 0.6) return;
		this.lastJolt = this.time;
		const s = Math.min(Math.max(strength, 0), 1);
		this.schedule([
			[0, 1 - 0.85 * s],
			[0.035, 1],
			[0.07 + 0.04 * s, 1 - 0.6 * s],
			[0.1 + 0.05 * s, 1]
		]);
	}

	update(dt: number) {
		this.time += dt;

		if (this.time >= this.nextTwitch) {
			if (!this.queue.length && this.power === 1) {
				this.schedule(TWITCHES[Math.floor(Math.random() * TWITCHES.length)]);
			}
			this.nextTwitch = this.time + twitchInterval();
		}

		while (this.queue.length && this.queue[0][0] <= this.time) {
			this.power = this.queue.shift()![1];
		}

		const tau = this.gentle
			? GENTLE_TIME
			: this.power > this.temperature
				? HEAT_TIME
				: COOL_TIME;
		this.temperature += (this.power - this.temperature) * (1 - Math.exp(-dt / tau));

		const t = smoothstep(0.2, 0.95, this.temperature);
		for (let c = 0; c < 3; c++) this.color[c] = EMBER[c] + (WARM[c] - EMBER[c]) * t;
	}

	/** Visible light output, 0..1, which rises steeply with temperature. */
	get luminance() {
		return this.temperature ** 2.2;
	}

	/** True once nothing about the light is still changing. */
	get settled() {
		return !this.queue.length && Math.abs(this.power - this.temperature) < 1e-4;
	}

	private schedule(burst: Burst) {
		for (const [at, power] of burst) this.queue.push([this.time + at, power]);
		this.queue.sort((a, b) => a[0] - b[0]);
	}
}

function twitchInterval() {
	return 12 + Math.random() * 20;
}

function smoothstep(a: number, b: number, v: number) {
	const t = Math.min(Math.max((v - a) / (b - a), 0), 1);
	return t * t * (3 - 2 * t);
}
