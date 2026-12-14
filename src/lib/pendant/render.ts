import type { Pendant } from './physics';

/**
 * Bulb proportions, in multiples of the glass radius, measured down the bulb's
 * axis from the top of the socket. Shared with the physics so the collision
 * shapes match what's drawn.
 */
export const BULB = {
	gripHalfWidth: 0.2,
	gripBottom: 0.34,
	socketTop: 0.3,
	socketBottom: 1.45,
	socketHalfWidth: 0.5,
	screwBottom: 1.85,
	screwHalfWidth: 0.4,
	neckHalfWidth: 0.34,
	glassCentre: 4.3,
	filamentTop: 3.75,
	filamentBottom: 4.45
} as const;

export interface LightState {
	/** Centre of the glass, CSS px. */
	x: number;
	y: number;
	/** Light output, 0..1. */
	luminance: number;
	/** Filament temperature, 0..1. */
	temperature: number;
	/** Light colour, 0..1 per channel. */
	color: readonly number[];
	/** Light bouncing around the room, 0..1. */
	ambient: number;
}

export interface LightModel {
	/** How far in front of the wall the bulb hangs, px. Larger = broader pool of light. */
	distance: number;
	exposure: number;
}

/**
 * Irradiance on the wall at lateral distance `d` from a point light hanging
 * `h` in front of it (inverse square × cosine), normalised to 1 directly in
 * front of the bulb.
 */
export function irradiance(d: number, h: number) {
	const q = d / h;
	return (1 + q * q) ** -1.5;
}

/** Tone-map linear light into 0..1. */
export function expose(e: number, exposure: number) {
	return 1 - Math.exp(-e * exposure);
}

/** Direct light from the bulb falling on the wall at (x, y), 0..1. */
export function wallLight(light: LightState, model: LightModel, x: number, y: number) {
	const d = Math.hypot(x - light.x, y - light.y);
	return expose(irradiance(d, model.distance) * light.luminance, model.exposure);
}

const STOPS = 28;

/**
 * Paint the illumination falling on the wall. The canvas is multiplied over
 * the page, so white = fully lit and black = no light at all. `daylight`
 * (0..1) is the overhead work lights, which light everything evenly.
 */
export function drawLightMap(
	ctx: CanvasRenderingContext2D,
	width: number,
	height: number,
	scale: number,
	light: LightState,
	model: LightModel,
	panels: PanelLayout,
	daylight = 0
) {
	ctx.setTransform(scale, 0, 0, scale, 0, 0);
	ctx.globalCompositeOperation = 'source-over';
	const a = light.ambient;
	ctx.fillStyle = rgba(a * 0.9, a, a * 1.3);
	ctx.fillRect(0, 0, width, height);
	if (light.luminance >= 0.001) drawBulbLight(ctx, width, height, light, model);
	if (daylight > 0) drawOverheadLight(ctx, width, height, panels, daylight);
}

/** A torch's slightly warm white. */
const TORCH = [1, 0.96, 0.86] as const;
/** Its beam: how strong it is (alpha) out from the middle, as a fraction of its radius. */
const BEAM: readonly (readonly [number, number])[] = [
	[0, 0.9],
	[0.35, 0.8],
	[0.6, 0.35],
	[0.78, 0.12],
	[1, 0]
];
/** And its fainter spill around it: even out to `from`, fading to nothing at `to` (fractions of the radius). */
const SPILL = { from: 0.5, to: 2.2, alpha: 0.08 };

/**
 * A torch's beam on the wall, at (x, y), CSS px, `radius` across: a bright
 * spot with a soft edge, inside a fainter spill. Added over the light map
 * that `drawLightMap` has just drawn (in its scale), `strength` (0..1) of it.
 */
export function drawTorch(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	radius: number,
	strength: number
) {
	if (strength <= 0) return;
	const [r, g, b] = TORCH;
	ctx.globalCompositeOperation = 'lighter';
	const beam = ctx.createRadialGradient(x, y, 0, x, y, radius);
	for (const [at, alpha] of BEAM) beam.addColorStop(at, rgba(r, g, b, alpha * strength));
	ctx.fillStyle = beam;
	ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
	const spill = radius * SPILL.to;
	const halo = ctx.createRadialGradient(x, y, radius * SPILL.from, x, y, spill);
	halo.addColorStop(0, rgba(r, g, b, SPILL.alpha * strength));
	halo.addColorStop(1, rgba(r, g, b, 0));
	ctx.fillStyle = halo;
	ctx.fillRect(x - spill, y - spill, spill * 2, spill * 2);
	ctx.globalCompositeOperation = 'source-over';
}

/**
 * The light map in the dark, with the torch at full strength (as
 * `drawLightMap` then `drawTorch` draw it, with no other light), as a CSS
 * background: the ambient light, with the torch at (x, y), CSS px. The beam
 * and spill both change in straight lines between their stops, so a stop at
 * each of those, added up, matches the canvas exactly.
 */
export function torchBackground(x: number, y: number, radius: number, ambient: number) {
	const base = [ambient * 0.9, ambient, ambient * 1.3];
	const beam = (t: number) => {
		for (let i = 1; i < BEAM.length; i++) {
			const [t0, a0] = BEAM[i - 1];
			const [t1, a1] = BEAM[i];
			if (t <= t1) return a0 + ((t - t0) / (t1 - t0)) * (a1 - a0);
		}
		return 0;
	};
	const spill = (t: number) =>
		t <= SPILL.from ? SPILL.alpha : t >= SPILL.to ? 0 : (SPILL.alpha * (SPILL.to - t)) / (SPILL.to - SPILL.from);
	const at = [...new Set([...BEAM.map(([t]) => t), SPILL.from, SPILL.to])].sort((a, b) => a - b);
	const colour = (t: number) => {
		const added = beam(t) + spill(t);
		return `rgb(${base.map((c, i) => to255(c + TORCH[i] * added)).join(' ')})`;
	};
	const stops = at.map((t) => `${colour(t)} ${(t * radius).toFixed(1)}px`);
	return `radial-gradient(circle ${(SPILL.to * radius).toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px, ${stops.join(', ')}) ${colour(SPILL.to)}`;
}

/** Cool white of fluorescent tubes, against the bulb's warm light. */
const TUBE = [0.93, 0.97, 1] as const;
/**
 * Overhead light reaching the wall: above the panels (only what bounces back
 * off the room), at its brightest a little below them, and at the bottom of
 * the screen.
 */
const OVERHEAD_ABOVE = 0.8;
const OVERHEAD_PEAK = 1;
const OVERHEAD_BOTTOM = 0.72;
/** How far below the panels the wall is brightest, as a fraction of the screen height. */
const OVERHEAD_PEAK_BELOW = 0.12;
/** Glow on the wall right under each fixture, as added brightness. */
const OVERHEAD_POOL = 0.17;
const POOL_COLOR = [0.72, 0.84, 1] as const;

/**
 * The work lights (suspended panels near the top). They shine downward,
 * so the wall above them only gets light bounced back off the room; below,
 * it's brightest a little way down and falls off towards the floor. Blended
 * in over the bulb's light by `level`. The glow right under each panel is in
 * `drawOverheadGlow`, since a multiplied light map can only darken.
 */
function drawOverheadLight(
	ctx: CanvasRenderingContext2D,
	width: number,
	height: number,
	panels: PanelLayout,
	level: number
) {
	const [tr, tg, tb] = TUBE;
	const fall = ctx.createLinearGradient(0, 0, 0, height);
	const source = Math.min((panels.top + panels.thickness) / height, 0.5);
	const peak = source + OVERHEAD_PEAK_BELOW;
	const stop = (s: number, v: number) => fall.addColorStop(s, rgba(tr * v, tg * v, tb * v));
	stop(0, OVERHEAD_ABOVE);
	stop(source, OVERHEAD_ABOVE + (OVERHEAD_PEAK - OVERHEAD_ABOVE) * 0.35);
	for (const t of [0, 0.25, 0.5, 0.75, 1]) {
		// Eases off quickly near the lights, then levels out lower down.
		const v = OVERHEAD_BOTTOM + (OVERHEAD_PEAK - OVERHEAD_BOTTOM) * (1 - t) ** 1.6;
		stop(peak + (1 - peak) * t, v);
	}
	ctx.globalAlpha = level;
	ctx.fillStyle = fall;
	ctx.fillRect(0, 0, width, height);
	ctx.globalAlpha = 1;
}

export interface PanelLayout {
	/** Centre of each panel, px. */
	xs: readonly number[];
	width: number;
	thickness: number;
	/** Top of each panel at rest, px. */
	top: number;
}

/**
 * The work lights: slim LED panels, hung just below the top of the screen.
 * Usually two, mirrored about its centre. `over` is the extent (px) of
 * something hanging from the ceiling on rods 2.5% in from its ends, which
 * the panels keep clear of. If it's off to the right, the right-hand panel
 * is centred above it, and the left-hand one above `twin` (the logo), if
 * that's off to the left; otherwise it's mirrored. If it spans the middle
 * (the phone layout), there's room for just one, centred within it.
 */
export function panelLayout(
	width: number,
	height: number,
	over?: { left: number; right: number },
	twin?: { left: number; right: number }
): PanelLayout {
	let panel = clamp(width * 0.25, 130, 520);
	let xs = [width * 0.25, width * 0.75];
	if (over) {
		const inset = (over.right - over.left) * 0.025 + 12;
		const lo = over.left + inset;
		const hi = over.right - inset;
		if (over.left > width / 2) {
			const centre = (over.left + over.right) / 2;
			const left = twin && twin.right < width / 2 ? (twin.left + twin.right) / 2 : width - centre;
			xs = [left, centre];
			panel = Math.min(panel, hi - lo);
		} else {
			xs = [width / 2];
			panel = Math.min(clamp(width * 0.5, 140, 420), hi - lo);
		}
		panel = Math.max(panel, 40);
	}
	return {
		xs,
		width: panel,
		thickness: clamp(width * 0.0055, 6, 11),
		top: clamp(height * 0.04, 18, 46)
	};
}

/** Where the light comes from: the underside of each panel. */
export function overheadFixtures(P: PanelLayout) {
	return P.xs.map((x) => ({ x, y: P.top + P.thickness }));
}

/** Brightened wall in a soft pool under each work light, just above the screen. */
function drawOverheadGlow(ctx: CanvasRenderingContext2D, P: PanelLayout, height: number, level: number) {
	if (level <= 0) return;
	const [pr, pg, pb] = POOL_COLOR;
	const reach = height * 0.72;
	ctx.globalCompositeOperation = 'lighter';
	for (const { x: fx, y: fy } of overheadFixtures(P)) {
		// A cone, not a circle: the gradient runs from the panel out to a circle
		// hanging below it, whose top only just clears the panel. So the pool
		// dies away within a few px above the light, and spreads wide below it.
		const cy = fy + reach * 0.5;
		const r = reach * 0.55;
		const pool = ctx.createRadialGradient(fx, fy, 0, fx, cy, r);
		pool.addColorStop(0, rgba(pr, pg, pb, OVERHEAD_POOL * level));
		pool.addColorStop(0.3, rgba(pr, pg, pb, OVERHEAD_POOL * 0.5 * level));
		pool.addColorStop(0.65, rgba(pr, pg, pb, OVERHEAD_POOL * 0.12 * level));
		pool.addColorStop(1, rgba(pr, pg, pb, 0));
		ctx.fillStyle = pool;
		ctx.fillRect(fx - r, cy - r, r * 2, r * 2);
	}
	ctx.globalCompositeOperation = 'source-over';
}

function drawBulbLight(
	ctx: CanvasRenderingContext2D,
	width: number,
	height: number,
	light: LightState,
	model: LightModel
) {
	const { x, y, color } = light;
	const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + 1;
	const g = ctx.createRadialGradient(x, y, 0, x, y, reach);
	for (let k = 0; k < STOPS; k++) {
		// Stops are packed towards the centre, where the light changes fastest;
		// the last factor fades the light to nothing at the far corner.
		const s = (k / (STOPS - 1)) ** 2;
		const e = irradiance(s * reach, model.distance) * light.luminance;
		const v = expose(e, model.exposure) * (1 - s ** 6);
		g.addColorStop(s, rgba(color[0] * v, color[1] * v, color[2] * v));
	}
	ctx.globalCompositeOperation = 'lighter';
	ctx.fillStyle = g;
	ctx.fillRect(0, 0, width, height);
	ctx.globalCompositeOperation = 'source-over';
}

const CORD = [0.075, 0.07, 0.065];
const BAKELITE = [0.035, 0.035, 0.04];
const BAKELITE_SHEEN = [0.24, 0.24, 0.26];
const BRASS_DARK = [0.26, 0.18, 0.07];
const BRASS = [0.62, 0.47, 0.22];
const BRASS_SHEEN = [0.98, 0.82, 0.5];

/** Where the panels hang, each one's offset from its resting height (px), and how visible they are. */
export interface PanelPose {
	layout: PanelLayout;
	offsets: readonly number[];
	opacity: number;
}

/**
 * Draw the cord and bulb (faded by `opacity`), plus the work-light panels
 * and the glow around them, lit by the tubes (`tubes`, 0..1, flicker and
 * all). Unlike the wall, these sit on top of the light map.
 */
export function drawFixture(
	ctx: CanvasRenderingContext2D,
	pendant: Pendant,
	light: LightState,
	model: LightModel,
	dpr: number,
	panels: PanelPose,
	tubes = 0,
	opacity = 1
) {
	const L = pendant.layout;
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.globalCompositeOperation = 'source-over';
	ctx.clearRect(0, 0, L.width, L.height);

	drawOverheadGlow(ctx, panels.layout, L.height, tubes);
	if (panels.opacity > 0) drawPanels(ctx, panels, light, model, tubes);
	if (opacity <= 0) return;
	ctx.globalAlpha = opacity;

	drawCord(ctx, pendant, light, model);
	drawHalo(ctx, light, L.bulbRadius);
	drawBulb(ctx, pendant, light, model, dpr);
	ctx.globalAlpha = 1;
}

const CABLE = [0.55, 0.57, 0.6];
const HOUSING = [0.86, 0.87, 0.89];
const HOUSING_SHADE = [0.5, 0.52, 0.56];
const DIFFUSER = [0.7, 0.72, 0.76];
/** The diffuser's glow when lit: a slightly cool white, like the light it gives. */
const DIFFUSER_LIT = [0.96, 0.98, 1];
const BLOOM = [0.82, 0.9, 1];

/**
 * Slim aluminium LED panels on pairs of steel cables, seen edge-on from
 * slightly below: housing on top, the diffuser along the underside. Lit by
 * the room (and the bulb) until they switch on, then glowing.
 */
function drawPanels(
	ctx: CanvasRenderingContext2D,
	pose: PanelPose,
	light: LightState,
	model: LightModel,
	on: number
) {
	const P = pose.layout;
	const W = P.width;
	const T = P.thickness;
	const shell = T * 0.66;
	const lens = T - shell;
	ctx.globalAlpha = pose.opacity;

	P.xs.forEach((cx, i) => {
		const top = P.top + pose.offsets[i];
		if (top + T < 0) return;
		const left = cx - W / 2;
		const v = wallLight(light, model, cx, top);

		// Soft bloom from the lit diffuser, drawn first so the housing sits in
		// front of it. Like the wall pools it's a cone: the diffuser faces
		// down, so the glow spills below and barely rises above.
		if (on > 0.002) {
			const r = T * 6;
			const spread = r * 0.75;
			ctx.save();
			ctx.translate(cx, top + shell + lens / 2);
			ctx.scale((W / 2 + r) / spread, 1);
			const bloom = ctx.createRadialGradient(0, 0, 0, 0, r * 0.7, spread);
			const [br, bg, bb] = BLOOM;
			bloom.addColorStop(0, rgba(br, bg, bb, 0.5 * on));
			bloom.addColorStop(0.2, rgba(br, bg, bb, 0.22 * on));
			bloom.addColorStop(0.5, rgba(br, bg, bb, 0.06 * on));
			bloom.addColorStop(1, rgba(br, bg, bb, 0));
			ctx.globalCompositeOperation = 'lighter';
			ctx.fillStyle = bloom;
			ctx.fillRect(-spread, r * 0.7 - spread, spread * 2, spread * 2);
			ctx.restore();
			ctx.globalCompositeOperation = 'source-over';
		}

		// Suspension cables, running up out of sight.
		ctx.lineWidth = 1;
		ctx.lineCap = 'butt';
		ctx.strokeStyle = shade(CABLE, light, v);
		ctx.beginPath();
		for (const side of [-1, 1]) {
			const x = Math.round(cx + side * W * 0.34) + 0.5;
			ctx.moveTo(x, 0);
			ctx.lineTo(x, top + 1);
		}
		ctx.stroke();

		// Housing: a bright edge where the top catches the light, shading down to the lip.
		const body = ctx.createLinearGradient(0, top, 0, top + shell);
		body.addColorStop(0, shade(HOUSING, light, v));
		body.addColorStop(0.3, shade(HOUSING, light, v * 0.8, 1));
		body.addColorStop(1, shade(HOUSING_SHADE, light, v * 0.6));
		ctx.fillStyle = body;
		ctx.beginPath();
		ctx.roundRect(left, top, W, shell, [T * 0.3, T * 0.3, 0, 0]);
		ctx.fill();

		// Diffuser: pale plastic when off, glowing when on.
		const a = light.ambient;
		const [cr, cg, cb] = light.color;
		const off = [
			DIFFUSER[0] * (a * 0.9 + v * cr),
			DIFFUSER[1] * (a + v * cg),
			DIFFUSER[2] * (a * 1.3 + v * cb)
		];
		const mix = (k: number) => off[k] + (DIFFUSER_LIT[k] - off[k]) * on;
		ctx.fillStyle = rgba(mix(0), mix(1), mix(2));
		ctx.beginPath();
		ctx.roundRect(left + 0.5, top + shell, W - 1, lens, [0, 0, lens / 2, lens / 2]);
		ctx.fill();
	});

	ctx.globalAlpha = 1;
}

function drawCord(ctx: CanvasRenderingContext2D, p: Pendant, light: LightState, model: LightModel) {
	const { x, y } = p;
	const n = p.cordEnd;
	const r = p.layout.bulbRadius;

	ctx.beginPath();
	ctx.moveTo(x[0], y[0]);
	for (let i = 1; i < n; i++) {
		ctx.quadraticCurveTo(x[i], y[i], (x[i] + x[i + 1]) / 2, (y[i] + y[i + 1]) / 2);
	}
	ctx.lineTo(x[n], y[n]);

	const body = ctx.createLinearGradient(x[0], y[0], x[n], y[n]);
	const sheen = ctx.createLinearGradient(x[0], y[0], x[n], y[n]);
	for (const s of [0, 0.3, 0.6, 0.8, 0.92, 1]) {
		const cx = x[0] + (x[n] - x[0]) * s;
		const cy = y[0] + (y[n] - y[0]) * s;
		body.addColorStop(s, shade(CORD, light, wallLight(light, model, cx, cy)));
		// Glint on the fabric close to the bulb.
		const near = irradiance(Math.hypot(cx - light.x, cy - light.y), r * 5) * light.luminance;
		sheen.addColorStop(s, rgba(light.color[0], light.color[1], light.color[2], 0.5 * near));
	}

	const width = Math.max(1.6, r * 0.1);
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	ctx.lineWidth = width;
	ctx.strokeStyle = body;
	ctx.stroke();
	ctx.lineWidth = width * 0.35;
	ctx.strokeStyle = sheen;
	ctx.stroke();
}

function drawHalo(ctx: CanvasRenderingContext2D, light: LightState, r: number) {
	const lum = light.luminance;
	if (lum < 0.002) return;
	const [cr, cg, cb] = light.color;
	const R = r * 18;
	const g = ctx.createRadialGradient(light.x, light.y, 0, light.x, light.y, R);
	g.addColorStop(0, rgba(cr, cg, cb, 0.55 * lum));
	g.addColorStop(0.05, rgba(cr, cg, cb, 0.32 * lum));
	g.addColorStop(0.15, rgba(cr, cg * 0.97, cb * 0.92, 0.13 * lum));
	g.addColorStop(0.35, rgba(cr, cg * 0.95, cb * 0.88, 0.045 * lum));
	g.addColorStop(0.65, rgba(cr, cg * 0.95, cb * 0.88, 0.012 * lum));
	g.addColorStop(1, rgba(cr, cg * 0.95, cb * 0.88, 0));
	ctx.globalCompositeOperation = 'lighter';
	ctx.fillStyle = g;
	ctx.fillRect(light.x - R, light.y - R, R * 2, R * 2);
	ctx.globalCompositeOperation = 'source-over';
}

let shapes: { glass: Path2D; filament: Path2D; mount: Path2D; stem: Path2D } | null = null;

/** Bulb shapes in local units: one unit = glass radius, origin at the top of the socket. */
function bulbShapes() {
	if (shapes) return shapes;
	const B = BULB;

	const glass = new Path2D();
	const n = B.screwBottom;
	const k = B.neckHalfWidth;
	const c = B.glassCentre;
	glass.moveTo(-k, n);
	glass.bezierCurveTo(-k, n + 0.55, -1, c - 1, -1, c);
	glass.arc(0, c, 1, Math.PI, 0, true);
	glass.bezierCurveTo(1, c - 1, k, n + 0.55, k, n);
	glass.closePath();

	// Squirrel-cage style zig-zag filament.
	const filament = new Path2D();
	const xs = [-0.42, -0.28, -0.14, 0, 0.14, 0.28, 0.42];
	filament.moveTo(xs[0], B.filamentTop);
	for (let i = 1; i < xs.length; i++) {
		filament.lineTo(xs[i], i % 2 ? B.filamentBottom : B.filamentTop);
	}

	const mount = new Path2D();
	mount.moveTo(-0.1, n);
	mount.lineTo(-0.42, B.filamentTop);
	mount.moveTo(0.1, n);
	mount.lineTo(0.42, B.filamentTop);
	mount.moveTo(0, n + 0.95);
	mount.lineTo(0, B.filamentBottom);

	const stem = new Path2D();
	stem.moveTo(-0.14, n);
	stem.lineTo(-0.05, n + 0.95);
	stem.lineTo(0.05, n + 0.95);
	stem.lineTo(0.14, n);
	stem.closePath();

	return (shapes = { glass, filament, mount, stem });
}

function drawBulb(
	ctx: CanvasRenderingContext2D,
	p: Pendant,
	light: LightState,
	model: LightModel,
	dpr: number
) {
	const B = BULB;
	const r = p.layout.bulbRadius;
	const sx = p.x[p.socket];
	const sy = p.y[p.socket];
	const gx = p.x[p.glass];
	const gy = p.y[p.glass];
	const lum = light.luminance;
	const [cr, cg, cb] = light.color;
	const v = wallLight(light, model, sx, sy);
	const px = 1 / r;
	const { glass, filament, mount, stem } = bulbShapes();

	ctx.save();
	ctx.translate(sx, sy);
	ctx.rotate(Math.atan2(sx - gx, gy - sy));
	ctx.scale(r, r);

	// Cord grip.
	ctx.fillStyle = shade(BAKELITE, light, v);
	ctx.fillRect(-B.gripHalfWidth, 0, B.gripHalfWidth * 2, B.gripBottom);

	// Socket.
	const sw = B.socketHalfWidth;
	const socket = new Path2D();
	socket.roundRect(-sw, B.socketTop, sw * 2, B.socketBottom - B.socketTop, [0.14, 0.14, 0.04, 0.04]);
	const body = ctx.createLinearGradient(-sw, 0, sw, 0);
	body.addColorStop(0, shade(BAKELITE, light, v));
	body.addColorStop(0.28, shade(BAKELITE_SHEEN, light, v));
	body.addColorStop(0.5, shade(BAKELITE, light, v));
	body.addColorStop(1, shade(BAKELITE, light, v * 0.5));
	ctx.fillStyle = body;
	ctx.fill(socket);

	ctx.save();
	ctx.clip(socket);
	const under = ctx.createLinearGradient(0, B.socketBottom, 0, B.socketTop + 0.4);
	under.addColorStop(0, rgba(cr, cg * 0.85, cb * 0.65, 0.55 * lum));
	under.addColorStop(1, rgba(cr, cg * 0.85, cb * 0.65, 0));
	ctx.globalCompositeOperation = 'lighter';
	ctx.fillStyle = under;
	ctx.fill(socket);
	ctx.restore();

	ctx.strokeStyle = rgba(0, 0, 0, 0.55);
	ctx.lineWidth = px;
	ctx.beginPath();
	for (const ring of [B.socketTop + 0.3, B.socketBottom - 0.16]) {
		ctx.moveTo(-sw, ring);
		ctx.lineTo(sw, ring);
	}
	ctx.stroke();

	// Brass screw base, lit hard by the filament just below it.
	const bw = B.screwHalfWidth;
	const vb = Math.min(1.5, v * 0.5 + lum * 0.9);
	const brass = ctx.createLinearGradient(-bw, 0, bw, 0);
	brass.addColorStop(0, shade(BRASS_DARK, light, vb));
	brass.addColorStop(0.32, shade(BRASS_SHEEN, light, vb));
	brass.addColorStop(0.6, shade(BRASS, light, vb));
	brass.addColorStop(1, shade(BRASS_DARK, light, vb * 0.7));
	ctx.fillStyle = brass;
	ctx.fillRect(-bw, B.socketBottom, bw * 2, B.screwBottom - B.socketBottom);
	ctx.strokeStyle = rgba(0, 0, 0, 0.45);
	ctx.beginPath();
	for (let k = 0; k < 3; k++) {
		const ty = B.socketBottom + 0.07 + k * 0.11;
		ctx.moveTo(-bw, ty);
		ctx.lineTo(bw, ty + 0.06);
	}
	ctx.stroke();

	// Clear glass, with the stem and lead wires visible inside.
	ctx.fillStyle = rgba(0.78, 0.84, 0.92, 0.035 + 0.05 * v);
	ctx.fill(glass);
	ctx.fillStyle = rgba(0.85, 0.88, 0.95, 0.06 + 0.1 * v);
	ctx.fill(stem);
	ctx.strokeStyle = rgba(0.7, 0.7, 0.75, 0.2 + 0.35 * v);
	ctx.lineWidth = Math.max(0.6, r * 0.025) * px;
	ctx.stroke(mount);

	// Glass lit from within.
	ctx.globalCompositeOperation = 'lighter';
	if (lum > 0.002) {
		const fy = (B.filamentTop + B.filamentBottom) / 2;
		const fill = ctx.createRadialGradient(0, fy, 0, 0, fy, 1.7);
		fill.addColorStop(0, rgba(cr, cg, cb, 0.32 * lum));
		fill.addColorStop(0.6, rgba(cr, cg * 0.95, cb * 0.85, 0.16 * lum));
		fill.addColorStop(1, rgba(cr, cg * 0.9, cb * 0.8, 0.08 * lum));
		ctx.fillStyle = fill;
		ctx.fill(glass);

		const core = ctx.createRadialGradient(0, fy, 0, 0, fy, 0.95);
		core.addColorStop(0, rgba(1, 0.96, 0.88, 0.55 * lum));
		core.addColorStop(0.35, rgba(cr, cg, cb, 0.25 * lum));
		core.addColorStop(1, rgba(cr, cg, cb, 0));
		ctx.fillStyle = core;
		ctx.fill(glass);
	}

	// Filament: dull metal when cold, then red through to yellow-white as it heats.
	const T = light.temperature;
	const glow = smoothstep(0.06, 0.5, T);
	ctx.globalCompositeOperation = 'source-over';
	ctx.lineJoin = 'round';
	ctx.lineWidth = Math.max(0.9, r * 0.045) * px;
	ctx.strokeStyle = rgba(0.36, 0.3, 0.25, 0.75 * (1 - glow) + 0.05);
	ctx.stroke(filament);

	if (glow > 0) {
		const hot = smoothstep(0.3, 1, T);
		ctx.globalCompositeOperation = 'lighter';
		ctx.shadowColor = rgba(cr, cg * 0.8, cb * 0.5, glow);
		ctx.shadowBlur = (4 + 8 * lum) * dpr;
		ctx.strokeStyle = rgba(1, 0.45 + 0.5 * hot, 0.15 + 0.7 * hot, glow);
		ctx.stroke(filament);
		ctx.shadowBlur = 0;
		ctx.shadowColor = 'transparent';
		ctx.strokeStyle = rgba(1, 0.6 + 0.4 * hot, 0.3 + 0.65 * hot, glow);
		ctx.stroke(filament);
		ctx.globalCompositeOperation = 'source-over';
	}

	// Rim and reflections.
	ctx.strokeStyle = rgba(
		0.75 + (cr - 0.75) * lum,
		0.82 + (cg - 0.82) * lum,
		0.92 + (cb - 0.92) * lum,
		0.1 + 0.4 * lum
	);
	ctx.lineWidth = px;
	ctx.stroke(glass);

	// In a brightly lit room, clear glass reads by its darker edge.
	const day = smoothstep(0.3, 1, light.ambient);
	if (day > 0) {
		ctx.strokeStyle = rgba(0.12, 0.14, 0.18, 0.5 * day);
		ctx.lineWidth = px * 1.2;
		ctx.stroke(glass);
	}

	ctx.lineCap = 'round';
	ctx.strokeStyle = rgba(1, 1, 1, 0.1 + 0.3 * lum);
	ctx.lineWidth = 0.08;
	ctx.beginPath();
	ctx.arc(0, B.glassCentre, 0.76, Math.PI * 1.06, Math.PI * 1.34);
	ctx.stroke();
	ctx.strokeStyle = rgba(1, 1, 1, 0.05 + 0.15 * lum);
	ctx.lineWidth = 0.05;
	ctx.beginPath();
	ctx.arc(0, B.glassCentre, 0.8, Math.PI * 0.12, Math.PI * 0.3);
	ctx.stroke();

	ctx.restore();
}

/** Colour of a surface with the given albedo, lit by ambient plus `v` of the bulb's direct light. */
function shade(albedo: readonly number[], light: LightState, v: number, alpha = 1) {
	const a = light.ambient;
	const [cr, cg, cb] = light.color;
	return rgba(
		albedo[0] * (a * 0.9 + v * cr),
		albedo[1] * (a + v * cg),
		albedo[2] * (a * 1.3 + v * cb),
		alpha
	);
}

function rgba(r: number, g: number, b: number, a = 1) {
	return `rgba(${to255(r)},${to255(g)},${to255(b)},${Math.min(Math.max(a, 0), 1).toFixed(3)})`;
}

function to255(v: number) {
	return Math.round(Math.min(Math.max(v, 0), 1) * 255);
}

function clamp(v: number, min: number, max: number) {
	return Math.min(Math.max(v, min), max);
}

function smoothstep(a: number, b: number, v: number) {
	const t = Math.min(Math.max((v - a) / (b - a), 0), 1);
	return t * t * (3 - 2 * t);
}
