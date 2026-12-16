/*
 * What's really in the photos sent with a quote request. The name and type
 * each one comes with are only what the sender says: anything can be called
 * Invoice.pdf.exe and labelled image/jpeg, and mail apps open attachments by
 * their names. So each is taken for what its first few bytes show it to be,
 * only kinds of photo are let through (not SVGs, which can hold scripts), and
 * each is named afresh: photo-1.jpg, photo-2.png.
 *
 * The form only ever sends fresh JPEG copies (see #lib/quote/photos), without
 * the location and the like that phones save in photos. Nothing here checks
 * that: anything sent straight to the endpoint is passed on as it came.
 */

/** A photo, checked over, as it's attached to the email. */
export interface Photo {
	filename: string;
	type: string;
	content: Uint8Array;
}

interface Kind {
	type: string;
	extension: string;
	/** Whether a file's bytes are this kind's. */
	is: (bytes: Uint8Array) => boolean;
}

/** What iPhones (and some Androids) save photos as, HEIC, says it is in its first bytes. */
const HEIC_BRANDS = new Set(['heic', 'heix', 'heim', 'heis', 'hevc', 'hevx', 'hevm', 'hevs']);

const KINDS: Kind[] = [
	{ type: 'image/jpeg', extension: 'jpg', is: (bytes) => startsWith(bytes, [0xff, 0xd8, 0xff]) },
	{
		type: 'image/png',
		extension: 'png',
		is: (bytes) => startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
	},
	{
		type: 'image/webp',
		extension: 'webp',
		is: (bytes) => text(bytes, 0, 4) === 'RIFF' && text(bytes, 8, 12) === 'WEBP'
	},
	{ type: 'image/heic', extension: 'heic', is: (bytes) => brands(bytes).some((brand) => HEIC_BRANDS.has(brand)) }
];

/** The photo, checked over and named for the email; or nothing, if it isn't one. */
export async function readPhoto(file: File, number: number): Promise<Photo | undefined> {
	const content = new Uint8Array(await file.arrayBuffer());
	const kind = KINDS.find((kind) => kind.is(content));
	return kind && { filename: `photo-${number}.${kind.extension}`, type: kind.type, content };
}

function startsWith(bytes: Uint8Array, start: number[]): boolean {
	return start.every((byte, i) => bytes[i] === byte);
}

/** Bytes `from` to `to`, as plain ASCII letters. */
function text(bytes: Uint8Array, from: number, to: number): string {
	return String.fromCharCode(...bytes.subarray(from, to));
}

/**
 * The kinds of file an ISO media file (HEIC, among others) says it is: its
 * main brand, and the others it's compatible with. They're listed in the
 * box it starts with: its size, `ftyp`, the main brand, a version, and the
 * rest, four letters each.
 */
function brands(bytes: Uint8Array): string[] {
	if (bytes.length < 16 || text(bytes, 4, 8) !== 'ftyp') return [];
	const size = Math.min(new DataView(bytes.buffer, bytes.byteOffset).getUint32(0), bytes.length, 256);
	const found = [text(bytes, 8, 12)];
	for (let at = 16; at + 4 <= size; at += 4) found.push(text(bytes, at, at + 4));
	return found;
}
