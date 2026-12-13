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
	daylight = 0
) {
	ctx.setTransform(scale, 0, 0, scale, 0, 0);
	ctx.globalCompositeOperation = 'source-over';
	const a = light.ambient;
	ctx.fillStyle = rgba(a * 0.9, a, a * 1.3);
	ctx.fillRect(0, 0, width, height);
	if (light.luminance >= 0.001) drawBulbLight(ctx, width, height, light, model);
	if (daylight > 0) drawOverheadLight(ctx, width, height, daylight);
}

/** Cool white of fluorescent tubes, against the bulb's warm light. */
const TUBE = [0.93, 0.97, 1] as const;
/** Overhead light reaching the wall at the top and bottom of the screen. */
const OVERHEAD_TOP = 1;
const OVERHEAD_BOTTOM = 0.72;
/** Glow on the wall right under each fixture, as added brightness. */
const OVERHEAD_POOL = 0.17;
const POOL_COLOR = [0.72, 0.84, 1] as const;
/** Roughly how far apart the fixtures hang, px. */
const FIXTURE_SPACING = 640;

/**
 * Work lights in a row above the top of the screen, falling off down the
 * wall. Blended in over the bulb's light by `level`. The glow right under
 * each fixture is in `drawOverheadGlow`, since a multiplied light map can
 * only darken.
 */
function drawOverheadLight(
	ctx: CanvasRenderingContext2D,
	width: number,
	height: number,
	level: number
) {
	const [tr, tg, tb] = TUBE;
	const fall = ctx.createLinearGradient(0, 0, 0, height);
	for (const s of [0, 0.25, 0.5, 0.75, 1]) {
		// Eases off quickly near the lights, then levels out lower down.
		const v = OVERHEAD_BOTTOM + (OVERHEAD_TOP - OVERHEAD_BOTTOM) * (1 - s) ** 1.6;
		fall.addColorStop(s, rgba(tr * v, tg * v, tb * v));
	}
	ctx.globalAlpha = level;
	ctx.fillStyle = fall;
	ctx.fillRect(0, 0, width, height);
	ctx.globalAlpha = 1;
}

/** Where the work lights hang: a row just above the top of the screen. */
export function overheadFixtures(width: number, height: number) {
	const count = Math.max(2, Math.round(width / FIXTURE_SPACING));
	return Array.from({ length: count }, (_, i) => ({
		x: ((i + 0.5) / count) * width,
		y: -height * 0.12
	}));
}

/** Brightened wall in a soft pool under each work light, just above the screen. */
function drawOverheadGlow(ctx: CanvasRenderingContext2D, width: number, height: number, level: number) {
	if (level <= 0) return;
	const [pr, pg, pb] = POOL_COLOR;
	const reach = height * 0.72;
	ctx.globalCompositeOperation = 'lighter';
	for (const { x: fx, y: fy } of overheadFixtures(width, height)) {
		const pool = ctx.createRadialGradient(fx, fy, 0, fx, fy, reach);
		pool.addColorStop(0, rgba(pr, pg, pb, OVERHEAD_POOL * level));
		pool.addColorStop(0.3, rgba(pr, pg, pb, OVERHEAD_POOL * 0.5 * level));
		pool.addColorStop(0.65, rgba(pr, pg, pb, OVERHEAD_POOL * 0.12 * level));
		pool.addColorStop(1, rgba(pr, pg, pb, 0));
		ctx.fillStyle = pool;
		ctx.fillRect(fx - reach, 0, reach * 2, reach + fy);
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

/**
 * Draw the cord and bulb (faded by `opacity`), plus the work lights' glow
 * (`daylight`, 0..1). Unlike the wall, these sit on top of the light map.
 */
export function drawFixture(
	ctx: CanvasRenderingContext2D,
	pendant: Pendant,
	light: LightState,
	model: LightModel,
	dpr: number,
	daylight = 0,
	opacity = 1
) {
	const L = pendant.layout;
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.globalCompositeOperation = 'source-over';
	ctx.clearRect(0, 0, L.width, L.height);

	drawOverheadGlow(ctx, L.width, L.height, daylight);
	if (opacity <= 0) return;
	ctx.globalAlpha = opacity;

	drawCord(ctx, pendant, light, model);
	drawHalo(ctx, light, L.bulbRadius);
	drawBulb(ctx, pendant, light, model, dpr);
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

function smoothstep(a: number, b: number, v: number) {
	const t = Math.min(Math.max((v - a) / (b - a), 0), 1);
	return t * t * (3 - 2 * t);
}
