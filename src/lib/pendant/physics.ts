/**
 * Pendant-light physics: a flexible cord hanging from a ceiling anchor with a
 * rigid socket and glass bulb on the end, solved with position-based dynamics
 * (Verlet integration plus constraint projection).
 *
 * Units are CSS pixels and seconds. Gravity is scaled by `pxPerMetre`, so the
 * pendulum swings with a believable period whatever the screen size.
 */
import { clamp, smoothstep } from './maths';

export interface PendantLayout {
	/** Ceiling attachment point. */
	anchorX: number;
	anchorY: number;
	/** Cord length from the anchor to the top of the socket. */
	cordLength: number;
	/** Distance from the top of the socket to the centre of the glass. */
	bulbOffset: number;
	/** Radius of the round part of the glass. */
	bulbRadius: number;
	/** Half-width of the socket, for pointer collisions. */
	socketRadius: number;
	/** Viewport size; the bulb bounces off its edges. */
	width: number;
	height: number;
}

const SEGMENTS = 14;
const STEP = 1 / 480;
const MAX_FRAME = 1 / 20;
const ITERATIONS = 6;

const GRAVITY = 9.81;
/** Real-world length the cord represents, which sets the pixel scale. */
const CORD_METRES = 0.9;
const MAX_SPEED = 14; // m/s

const CORD_MASS = 1;
const SOCKET_MASS = 10;
const GLASS_MASS = 8;

/** Air drag, per second. The cord damps its own wiggles faster. */
const CORD_DRAG = 0.8;
const BULB_DRAG = 0.12;

const BEND_STIFFNESS = 0.05;
/** Keeps the bulb roughly in line with the end of the cord. */
const ALIGN_STIFFNESS = 0.3;
const GRAB_STIFFNESS = 0.3;

const CORD_RADIUS = 2.5;
const POINTER_RADIUS = 9;
/**
 * The pointer only makes contact when it's moving: below the first speed (m/s)
 * it hovers, so you can reach the bulb to grab it without knocking it away;
 * by the second it's fully solid and bats things around.
 */
const POINTER_HOVER_SPEED = 0.25;
const POINTER_SOLID_SPEED = 1;
const POINTER_RESTITUTION = 0.45;
const WALL_RESTITUTION = 0.4;

/** When the cord is yanked into the ceiling: its acceleration (m/s²) and top speed (m/s). */
const RETRACT_ACCEL = 80;
const RETRACT_SPEED = 9;
/** The yank kicks the bulb as it tears free, in m/s: a hop for each end, plus a sideways jolt. */
const TEAR_HOP_SOCKET = 1.6;
const TEAR_HOP_GLASS = 0.9;
const TEAR_SIDEWAYS = 0.5;

export class Pendant {
	readonly count = SEGMENTS + 2;
	/** Index of the last cord particle, which is the top of the socket. */
	readonly socket = SEGMENTS;
	/** Index of the particle at the centre of the glass. */
	readonly glass = SEGMENTS + 1;

	readonly x: Float64Array;
	readonly y: Float64Array;
	private px: Float64Array;
	private py: Float64Array;
	private invMass: Float64Array;
	private drag: Float64Array;

	layout: PendantLayout;
	private pxPerMetre = 1;
	private gravity = 0;
	private segLength = 0;
	private accumulator = 0;

	private pointerX = 0;
	private pointerY = 0;
	private lastPointerX = 0;
	private lastPointerY = 0;
	private hasPointer = false;

	private grabbing = false;
	private grabDX = 0;
	private grabDY = 0;

	/** Hardest knock (m/s) since the last `takeImpact()`. */
	private impact = 0;

	private detached = false;
	private retractTime = 0;
	/** Latched once the bulb and cord have left the screen, so resizing can't bring them back. */
	private left = false;

	constructor(layout: PendantLayout, angle = 0) {
		const n = this.count;
		this.x = new Float64Array(n);
		this.y = new Float64Array(n);
		this.px = new Float64Array(n);
		this.py = new Float64Array(n);
		this.invMass = new Float64Array(n);
		this.drag = new Float64Array(n);

		for (let i = 1; i < n; i++) {
			const mass = i === this.socket ? SOCKET_MASS : i === this.glass ? GLASS_MASS : CORD_MASS;
			this.invMass[i] = 1 / mass;
			this.drag[i] = i >= this.socket ? BULB_DRAG : CORD_DRAG;
		}

		this.layout = layout;
		this.applyScale();
		this.reset(angle);
	}

	/** Hang the pendant in a straight line at `angle` radians from vertical, at rest. */
	private reset(angle = 0) {
		const { anchorX, anchorY, bulbOffset } = this.layout;
		const sin = Math.sin(angle);
		const cos = Math.cos(angle);
		for (let i = 0; i < this.count; i++) {
			const d = Math.min(i, SEGMENTS) * this.segLength + (i === this.glass ? bulbOffset : 0);
			this.x[i] = this.px[i] = anchorX + sin * d;
			this.y[i] = this.py[i] = anchorY + cos * d;
		}
		this.accumulator = 0;
	}

	/**
	 * Adapt to a resized viewport without jolting the bulb. `gentle` hangs it
	 * straight there, rather than let it settle, for reduced-motion users.
	 */
	setLayout(next: PendantLayout, gentle = false) {
		const prev = this.layout;
		const dx = next.anchorX - prev.anchorX;
		const dy = next.anchorY - prev.anchorY;
		for (let i = 0; i < this.count; i++) {
			this.x[i] += dx;
			this.px[i] += dx;
			this.y[i] += dy;
			this.py[i] += dy;
		}
		this.layout = next;
		this.applyScale();
		// Small length changes (e.g. a mobile URL bar) settle naturally as the
		// constraints re-solve; big ones would fling the bulb, so start afresh.
		// Not once it's torn off, though: that would hang it back up.
		const big = Math.abs(next.cordLength / prev.cordLength - 1) > 0.2;
		if (!this.detached && (big || (gentle && !this.grabbing))) this.reset(0);
	}

	movePointer(x: number, y: number) {
		if (!this.hasPointer) {
			this.lastPointerX = x;
			this.lastPointerY = y;
		}
		this.pointerX = x;
		this.pointerY = y;
		this.hasPointer = true;
	}

	clearPointer() {
		this.hasPointer = false;
		this.grabbing = false;
	}

	/** Whether a point is over the bulb or socket. */
	hitTest(x: number, y: number, slop = 6) {
		if (this.detached) return false;
		const { bulbRadius, socketRadius } = this.layout;
		const g = this.glass;
		const s = this.socket;
		if (Math.hypot(x - this.x[g], y - this.y[g]) < bulbRadius + slop) return true;
		const [, d] = closestOnSegment(x, y, this.x[s], this.y[s], this.x[g], this.y[g]);
		return d < socketRadius + slop;
	}

	get isGrabbing() {
		return this.grabbing;
	}

	startGrab(x: number, y: number) {
		this.movePointer(x, y);
		this.grabbing = true;
		this.grabDX = this.x[this.glass] - x;
		this.grabDY = this.y[this.glass] - y;
	}

	endGrab() {
		this.grabbing = false;
		// Don't sweep the (now free) bulb with the pointer's last movement.
		this.lastPointerX = this.pointerX;
		this.lastPointerY = this.pointerY;
	}

	/** Index of the last particle still part of the cord. */
	get cordEnd() {
		return this.detached ? this.socket - 1 : this.socket;
	}

	/**
	 * Yank the cord up into the ceiling, tearing the bulb off its end. The bulb
	 * then falls freely and nothing responds to the pointer any more.
	 */
	detach() {
		if (this.detached) return;
		this.detached = true;
		this.grabbing = false;
		this.hasPointer = false;

		// Verlet velocity is (x - px), so shifting px adds velocity.
		const kick = this.pxPerMetre * STEP;
		const side = (Math.random() * 2 - 1) * TEAR_SIDEWAYS * kick;
		this.py[this.socket] += TEAR_HOP_SOCKET * kick;
		this.py[this.glass] += TEAR_HOP_GLASS * kick;
		this.px[this.socket] -= side;
		this.px[this.glass] += side * 0.4;
	}

	/** True once both the bulb and the cord have left the screen; stays true from then on. */
	get gone() {
		if (this.left) return true;
		if (!this.detached) return false;
		const { height, bulbRadius } = this.layout;
		const bulbTop = Math.min(this.y[this.socket], this.y[this.glass] - bulbRadius) - 4;
		if (bulbTop < height) return false;
		for (let i = 0; i < this.socket; i++) if (this.y[i] > -8) return false;
		return (this.left = true);
	}

	/** Fastest particle speed, px/s. */
	get speed() {
		let max = 0;
		for (let i = 1; i < this.count; i++) {
			const v = (this.x[i] - this.px[i]) ** 2 + (this.y[i] - this.py[i]) ** 2;
			if (v > max) max = v;
		}
		return Math.sqrt(max) / STEP;
	}

	/** Hardest knock (m/s) since the last call. */
	takeImpact() {
		const impact = this.impact;
		this.impact = 0;
		return impact;
	}

	update(dt: number) {
		this.accumulator += Math.min(dt, MAX_FRAME);
		const steps = Math.floor(this.accumulator / STEP);
		if (steps === 0) return;
		this.accumulator -= steps * STEP;

		// Sweep the pointer across the frame's sub-steps so fast flicks still connect.
		const ax = this.lastPointerX;
		const ay = this.lastPointerY;
		const bx = this.pointerX;
		const by = this.pointerY;
		for (let k = 0; k < steps; k++) {
			const t0 = k / steps;
			const t1 = (k + 1) / steps;
			this.step(ax + (bx - ax) * t0, ay + (by - ay) * t0, ax + (bx - ax) * t1, ay + (by - ay) * t1);
		}
		this.lastPointerX = bx;
		this.lastPointerY = by;
	}

	private applyScale() {
		this.segLength = this.layout.cordLength / SEGMENTS;
		this.pxPerMetre = this.layout.cordLength / CORD_METRES;
		this.gravity = GRAVITY * this.pxPerMetre;
	}

	private step(qx0: number, qy0: number, qx1: number, qy1: number) {
		if (this.detached) {
			this.stepDetached();
			return;
		}

		this.integrate();

		if (this.grabbing) this.pullToward(qx1 + this.grabDX, qy1 + this.grabDY);
		else if (this.hasPointer) this.sweepPointer(qx0, qy0, qx1, qy1);

		const seg = this.segLength;
		const { bulbOffset } = this.layout;
		for (let it = 0; it < ITERATIONS; it++) {
			for (let i = 0; i < SEGMENTS; i++) this.distance(i, i + 1, seg, 1);
			this.distance(this.socket, this.glass, bulbOffset, 1);
			for (let i = 1; i < SEGMENTS; i++) this.distance(i - 1, i + 1, 2 * seg, BEND_STIFFNESS);
			this.distance(this.socket - 1, this.glass, seg + bulbOffset, ALIGN_STIFFNESS);
		}

		this.tether();
		this.bounds();
	}

	/** The cord whips up after its anchor; the bulb tumbles down on its own. */
	private stepDetached() {
		const { x, y, px, py } = this;
		this.retractTime += STEP;
		const rise = Math.min(RETRACT_SPEED, RETRACT_ACCEL * this.retractTime) * this.pxPerMetre * STEP;
		px[0] = x[0];
		py[0] = y[0];
		y[0] -= rise;

		this.integrate();

		const seg = this.segLength;
		const end = this.socket - 1;
		for (let it = 0; it < ITERATIONS; it++) {
			for (let i = 0; i < end; i++) this.distance(i, i + 1, seg, 1);
			for (let i = 1; i < end; i++) this.distance(i - 1, i + 1, 2 * seg, BEND_STIFFNESS);
			this.distance(this.socket, this.glass, this.layout.bulbOffset, 1);
		}
	}

	/** Verlet step with air drag and gravity for every free particle. */
	private integrate() {
		const { x, y, px, py, drag, count: n } = this;
		const dt = STEP;
		const fall = this.gravity * dt * dt;
		const vmax = MAX_SPEED * this.pxPerMetre * dt;

		for (let i = 1; i < n; i++) {
			const keep = 1 - drag[i] * dt;
			let vx = (x[i] - px[i]) * keep;
			let vy = (y[i] - py[i]) * keep;
			const v = Math.hypot(vx, vy);
			if (v > vmax) {
				vx *= vmax / v;
				vy *= vmax / v;
			}
			px[i] = x[i];
			py[i] = y[i];
			x[i] += vx;
			y[i] += vy + fall;
		}
	}

	private distance(i: number, j: number, rest: number, stiffness: number) {
		const { x, y, invMass: w } = this;
		const wsum = w[i] + w[j];
		if (wsum === 0) return;
		const dx = x[j] - x[i];
		const dy = y[j] - y[i];
		const d = Math.hypot(dx, dy);
		if (d < 1e-9) return;
		const s = ((d - rest) / (d * wsum)) * stiffness;
		x[i] += dx * s * w[i];
		y[i] += dy * s * w[i];
		x[j] -= dx * s * w[j];
		y[j] -= dy * s * w[j];
	}

	/** Long-range attachments: nothing may sit further from the anchor than the cord allows. */
	private tether() {
		const { x, y } = this;
		const ax = x[0];
		const ay = y[0];
		for (let i = 1; i < this.count; i++) {
			const max =
				Math.min(i, SEGMENTS) * this.segLength + (i === this.glass ? this.layout.bulbOffset : 0);
			const dx = x[i] - ax;
			const dy = y[i] - ay;
			const d = Math.hypot(dx, dy);
			if (d > max) {
				x[i] = ax + (dx / d) * max;
				y[i] = ay + (dy / d) * max;
			}
		}
	}

	/** Bounce off the viewport edges; the cord can't go through the ceiling. */
	private bounds() {
		const { x, y, px, py } = this;
		const { width, height, anchorY, bulbRadius, socketRadius } = this.layout;
		for (let i = 1; i < this.count; i++) {
			const r = i === this.glass ? bulbRadius : i === this.socket ? socketRadius : CORD_RADIUS;
			const bulb = i >= this.socket;
			const e = bulb ? WALL_RESTITUTION : 0;

			if (x[i] < r || x[i] > width - r) {
				const v = x[i] - px[i];
				x[i] = x[i] < r ? r : width - r;
				px[i] = x[i] + v * e;
				if (bulb) this.noteImpact(Math.abs(v));
			}
			const top = anchorY + (i === this.glass ? r : 0);
			if (y[i] < top || y[i] > height - r) {
				const v = y[i] - py[i];
				y[i] = y[i] < top ? top : height - r;
				py[i] = y[i] + v * e;
				if (bulb) this.noteImpact(Math.abs(v));
			}
		}
	}

	private pullToward(tx: number, ty: number) {
		const { anchorX, anchorY, cordLength, bulbOffset, bulbRadius: r, width, height } = this.layout;
		// Keep the target within reach of the cord and on screen.
		const reach = cordLength + bulbOffset;
		const dx = tx - anchorX;
		const dy = ty - anchorY;
		const d = Math.hypot(dx, dy);
		if (d > reach) {
			tx = anchorX + (dx / d) * reach;
			ty = anchorY + (dy / d) * reach;
		}
		tx = clamp(tx, r, width - r);
		ty = clamp(ty, anchorY + r, height - r);

		const g = this.glass;
		this.x[g] += (tx - this.x[g]) * GRAB_STIFFNESS;
		this.y[g] += (ty - this.y[g]) * GRAB_STIFFNESS;
	}

	private sweepPointer(x0: number, y0: number, x1: number, y1: number) {
		const vx = x1 - x0;
		const vy = y1 - y0;
		const len = Math.hypot(vx, vy);
		const speed = len / STEP / this.pxPerMetre;
		const solidity = smoothstep(POINTER_HOVER_SPEED, POINTER_SOLID_SPEED, speed);
		if (solidity <= 0) return;

		const samples = Math.min(12, Math.max(1, Math.ceil(len / 6)));
		for (let s = 1; s <= samples; s++) {
			const f = s / samples;
			this.pushFrom(x0 + vx * f, y0 + vy * f, vx, vy, solidity);
		}
	}

	/**
	 * Treat the pointer as an immovable disc moving at (vx, vy) px/step.
	 * `solidity` (0..1) scales how hard it pushes.
	 */
	private pushFrom(qx: number, qy: number, vx: number, vy: number, solidity: number) {
		const { x, y, px, py, invMass: w } = this;
		const { bulbRadius, socketRadius } = this.layout;

		const g = this.glass;
		{
			const R = bulbRadius + POINTER_RADIUS;
			const dx = x[g] - qx;
			const dy = y[g] - qy;
			const d2 = dx * dx + dy * dy;
			if (d2 < R * R) {
				const d = Math.sqrt(d2);
				const nx = d > 1e-6 ? dx / d : 0;
				const ny = d > 1e-6 ? dy / d : 1;
				const approach = (vx - (x[g] - px[g])) * nx + (vy - (y[g] - py[g])) * ny;
				x[g] += nx * (R - d) * solidity;
				y[g] += ny * (R - d) * solidity;
				if (approach > 0) {
					px[g] -= nx * approach * POINTER_RESTITUTION * solidity;
					py[g] -= ny * approach * POINTER_RESTITUTION * solidity;
					this.noteImpact(approach * solidity);
				}
			}
		}

		// The cord and socket are capsules around each segment.
		for (let i = 0; i < g; i++) {
			const j = i + 1;
			const R = (i === this.socket ? socketRadius : CORD_RADIUS) + POINTER_RADIUS;
			const [t, d, cx, cy] = closestOnSegment(qx, qy, x[i], y[i], x[j], y[j]);
			if (d >= R) continue;

			let nx: number;
			let ny: number;
			if (d > 1e-6) {
				nx = (cx - qx) / d;
				ny = (cy - qy) / d;
			} else {
				// Dead centre: push sideways, in the direction the pointer is moving.
				const ex = x[j] - x[i];
				const ey = y[j] - y[i];
				const len = Math.hypot(ex, ey) || 1;
				const sign = -ey * vx + ex * vy < 0 ? -1 : 1;
				nx = (-ey / len) * sign;
				ny = (ex / len) * sign;
			}

			const wi = w[i] * (1 - t);
			const wj = w[j] * t;
			const denom = wi * (1 - t) + wj * t;
			if (denom <= 0) continue;
			const lambda = ((R - d) * solidity) / denom;
			x[i] += nx * lambda * wi;
			y[i] += ny * lambda * wi;
			x[j] += nx * lambda * wj;
			y[j] += ny * lambda * wj;
		}
	}

	private noteImpact(pxPerStep: number) {
		const speed = pxPerStep / STEP / this.pxPerMetre;
		if (speed > this.impact) this.impact = speed;
	}
}

/** Closest point on segment a→b to p, as [t along the segment, distance, x, y]. */
function closestOnSegment(
	px: number,
	py: number,
	ax: number,
	ay: number,
	bx: number,
	by: number
): [number, number, number, number] {
	const ex = bx - ax;
	const ey = by - ay;
	const len2 = ex * ex + ey * ey;
	const t = len2 > 0 ? clamp(((px - ax) * ex + (py - ay) * ey) / len2, 0, 1) : 0;
	const cx = ax + ex * t;
	const cy = ay + ey * t;
	return [t, Math.hypot(cx - px, cy - py), cx, cy];
}
