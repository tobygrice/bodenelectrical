/*
 * Photos straight off a phone are 3 to 8 MB each: too big to send several
 * at once (see MAX_PHOTO_BYTES). So the browser shrinks each one first, to a
 * JPEG that's still plenty to see the job by.
 */

/** The longest side (px) a photo's shrunk to. */
const LONGEST_SIDE = 1600;
/** JPEG quality, 0 to 1. */
const QUALITY = 0.82;

/**
 * A smaller copy of a photo, as a JPEG. Throws if the browser can't open it
 * (an iPhone's HEIC photo, say, in a browser other than Safari).
 */
export async function shrink(file: File): Promise<File> {
	// Turned the right way up, by the camera's own record of how it was held.
	const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
	const scale = Math.min(1, LONGEST_SIDE / Math.max(bitmap.width, bitmap.height));
	const width = Math.max(1, Math.round(bitmap.width * scale));
	const height = Math.max(1, Math.round(bitmap.height * scale));

	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('No canvas to shrink the photo on.');
	// JPEGs can't be see-through: anything that was (a PNG, say) goes white, not black.
	ctx.fillStyle = '#fff';
	ctx.fillRect(0, 0, width, height);
	ctx.drawImage(bitmap, 0, 0, width, height);
	bitmap.close();

	const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', QUALITY));
	if (!blob) throw new Error("The photo couldn't be shrunk.");
	const name = file.name.replace(/\.[^.]*$/, '') || 'photo';
	return new File([blob], `${name}.jpg`, { type: 'image/jpeg', lastModified: file.lastModified });
}
