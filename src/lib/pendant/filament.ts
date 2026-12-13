/**
 * Incandescent filament model. Electrical power follows scripted keyframes
 * (the switch-on flicker, frequent loose-connection twitches, the odd near
 * blackout, knocks), and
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

/** Seconds between twitches, and between near-blackouts. */
const TWITCH_EVERY = [2.5, 8] as const;
const BLACKOUT_EVERY = [15, 40] as const;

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
	private nextBlackout = Infinity;
	private lastJolt = -Infinity;
	private gentle: boolean;

	/** `gentle` swaps flicker for a smooth fade, for reduced-motion users. */
	constructor(options: { gentle?: boolean } = {}) {
		this.gentle = options.gentle ?? false;
	}

	switchOn() {
		this.queue = [];
		this.schedule(this.gentle ? GENTLE_ON : SWITCH_ON);
		if (!this.gentle) {
			this.nextTwitch = this.time + 2 + between(TWITCH_EVERY);
			this.nextBlackout = this.time + 8 + between([0, 12]);
		}
	}

	/** Power is gone for good; the filament just cools. */
	cut() {
		this.queue = [];
		this.power = 0;
		this.nextTwitch = Infinity;
		this.nextBlackout = Infinity;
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

		// Flickers only start from steady light, so they never pile up.
		const idle = !this.queue.length && this.power === 1;
		if (this.time >= this.nextBlackout) {
			if (idle) {
				this.schedule(blackout());
				this.nextBlackout = this.time + between(BLACKOUT_EVERY);
				this.nextTwitch = Math.max(this.nextTwitch, this.time + 3);
			} else {
				this.nextBlackout = this.time + 1;
			}
		} else if (this.time >= this.nextTwitch) {
			if (idle) this.schedule(twitch());
			this.nextTwitch = this.time + between(TWITCH_EVERY);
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

/** One to three quick dips in power. */
function twitch(): Burst {
	const burst: [number, number][] = [];
	const dips = 1 + Math.floor(Math.random() * 3);
	let at = 0;
	for (let i = 0; i < dips; i++) {
		const length = between([0.03, 0.08]);
		burst.push([at, between([0.35, 0.8])], [at + length, 1]);
		at += length + between([0.04, 0.16]);
	}
	return burst;
}

/**
 * The connection nearly fails: the light sputters down to a dull orange glow,
 * hangs there for a moment with a feeble stutter or two, then fights its way back.
 */
function blackout(): Burst {
	const low = between([0.1, 0.22]);
	const hold = between([0.35, 0.9]);
	const burst: [number, number][] = [
		[0, 0.4],
		[0.05, 1],
		[0.12, 0.25],
		[0.18, 0.8],
		[0.24, low]
	];
	let at = 0.24 + between([0.1, 0.2]);
	while (at < 0.24 + hold - 0.1) {
		burst.push([at, low + between([0.08, 0.25])], [at + 0.04, low]);
		at += between([0.12, 0.3]);
	}
	at = 0.24 + hold;
	burst.push(
		[at, 0.7],
		[at + 0.05, 0.15],
		[at + 0.14, 1],
		[at + 0.2, 0.55],
		[at + 0.25, 1]
	);
	return burst;
}

function between([min, max]: readonly [number, number]) {
	return min + Math.random() * (max - min);
}

function smoothstep(a: number, b: number, v: number) {
	const t = Math.min(Math.max((v - a) / (b - a), 0), 1);
	return t * t * (3 - 2 * t);
}
