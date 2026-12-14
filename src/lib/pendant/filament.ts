/**
 * Incandescent filament model, on a bad connection. Electrical power follows
 * scripted keyframes (a struggle to switch on, then frequent loose-connection
 * twitches, sags where it drains to half and wavers there, regular near
 * blackouts, knocks), and
 * the filament's temperature lags behind it. Light output and colour follow
 * the temperature, so a brief flicker glows orange instead of snapping on.
 */

type Burst = ReadonlyArray<readonly [at: number, power: number]>;

/**
 * A struggling connection that catches after a couple of seconds.
 *
 * Flicker can bring on seizures, so it never flashes more than three times
 * in any one second, by WCAG's measure (2.3.1: a flash is the light dropping
 * and coming back by a tenth of full brightness or more), counting the bulb's
 * own brightness, as it lights the whole screen. So no burst here comes
 * faster than that, and there's a quiet spell after each (QUIET).
 */
const SWITCH_ON: Burst = [
	[0.55, 1],
	[0.62, 0],
	[0.9, 0.75],
	[0.95, 0],
	[1.3, 1],
	[1.4, 0.2],
	[1.5, 1],
	[1.58, 0.05],
	[2.0, 1],
	[2.1, 0.5],
	[2.2, 1]
];

const GENTLE_ON: Burst = [[0.25, 1]];

/** Seconds between twitches, sags and near-blackouts. */
const TWITCH_EVERY = [2, 4] as const;
const SAG_EVERY = [5, 10] as const;
const BLACKOUT_EVERY = [9, 20] as const;
/** Seconds of steady light after any flicker, before the next can start. */
const QUIET = 1;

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
	private nextSag = Infinity;
	private nextBlackout = Infinity;
	private lastJolt = -Infinity;
	/** When the last flicker scheduled ends. */
	private busyUntil = -Infinity;
	private gentle: boolean;

	/** `gentle` swaps flicker for a smooth fade, for reduced-motion users. */
	constructor(options: { gentle?: boolean } = {}) {
		this.gentle = options.gentle ?? false;
	}

	switchOn() {
		this.queue = [];
		this.schedule(this.gentle ? GENTLE_ON : SWITCH_ON);
		if (!this.gentle) {
			this.nextTwitch = this.time + 3 + between(TWITCH_EVERY);
			this.nextSag = this.time + 4 + between(SAG_EVERY);
			this.nextBlackout = this.time + 6 + between([0, 5]);
		}
	}

	/** Power is gone for good; the filament just cools. */
	cut() {
		this.queue = [];
		this.power = 0;
		this.nextTwitch = Infinity;
		this.nextSag = Infinity;
		this.nextBlackout = Infinity;
	}

	/** The bulb took a knock; maybe flicker. `strength` is 0..1. */
	jolt(strength: number) {
		if (this.gentle || this.queue.length || this.power < 1) return;
		if (this.time - this.lastJolt < QUIET || this.time < this.busyUntil + QUIET / 2) return;
		this.lastJolt = this.time;
		const s = Math.min(Math.max(strength, 0), 1);
		this.schedule([
			[0, 1 - 0.7 * s],
			[0.06, 1]
		]);
	}

	update(dt: number) {
		this.time += dt;

		// Flickers only start from steady light, after a quiet spell, so they never pile up.
		const idle = !this.queue.length && this.power === 1 && this.time >= this.busyUntil + QUIET;
		if (this.time >= this.nextBlackout) {
			if (idle) {
				this.schedule(blackout());
				this.nextBlackout = this.time + between(BLACKOUT_EVERY);
				this.nextTwitch = Math.max(this.nextTwitch, this.time + 3);
			} else {
				this.nextBlackout = this.time + 1;
			}
		} else if (this.time >= this.nextSag) {
			if (idle) {
				this.schedule(sag());
				this.nextSag = this.time + between(SAG_EVERY);
				this.nextTwitch = Math.max(this.nextTwitch, this.time + 1.5);
			} else {
				this.nextSag = this.time + 0.5;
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
		for (const [at, power] of burst) {
			this.queue.push([this.time + at, power]);
			this.busyUntil = Math.max(this.busyUntil, this.time + at);
		}
		this.queue.sort((a, b) => a[0] - b[0]);
	}
}

/** A quick dip in power, or two, well apart. */
function twitch(): Burst {
	const burst: [number, number][] = [];
	const dips = Math.random() < 0.6 ? 1 : 2;
	let at = 0;
	for (let i = 0; i < dips; i++) {
		const length = between([0.04, 0.09]);
		burst.push([at, between([0.4, 0.75])], [at + length, 1]);
		at += length + between([0.4, 0.6]);
	}
	return burst;
}

/**
 * The connection nearly fails: the light sputters down to a dull orange glow,
 * hangs there for a moment with a feeble stutter or two, then fights its way back.
 */
function blackout(): Burst {
	const low = between([0.08, 0.18]);
	const hold = between([0.8, 1.6]);
	const burst: [number, number][] = [
		[0, 0.5],
		[0.3, 0.85],
		[0.5, low]
	];
	// Barely glowing, it stutters feebly: too dim to flash.
	let at = 0.5 + between([0.25, 0.4]);
	while (at < 0.5 + hold - 0.2) {
		burst.push([at, low + between([0.04, 0.1])], [at + 0.08, low]);
		at += between([0.3, 0.5]);
	}
	at = 0.5 + hold;
	burst.push([at, 0.7], [at + 0.35, 0.35], [at + 0.7, 1]);
	return burst;
}

/**
 * The power sags: the light drains away to half or so, wavers there for a
 * moment, struggling, then comes back, not quite at the first go.
 */
function sag(): Burst {
	const low = between([0.5, 0.72]);
	const length = between([0.4, 1.1]);
	const burst: [number, number][] = [];
	let at = 0;
	for (let step = 1; step <= 4; step++) {
		burst.push([at, 1 - ((1 - low) * step) / 4]);
		at += 0.06;
	}
	// Wavering, slowly and only a little, so it doesn't flash.
	while (at < length) {
		burst.push([at, low + between([-0.06, 0.06])]);
		at += between([0.2, 0.35]);
	}
	burst.push([at, 0.9], [at + 0.35, low], [at + 0.7, 1]);
	return burst;
}

function between([min, max]: readonly [number, number]) {
	return min + Math.random() * (max - min);
}

function smoothstep(a: number, b: number, v: number) {
	const t = Math.min(Math.max((v - a) / (b - a), 0), 1);
	return t * t * (3 - 2 * t);
}
