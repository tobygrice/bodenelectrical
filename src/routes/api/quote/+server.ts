/*
 * Where the quote form sends its requests: checks them over, and emails them
 * on (see src/lib/server). The page itself is built ahead of time, but this
 * runs on every request, in the site's Cloudflare Worker.
 *
 * It answers in JSON. The form (see QuoteForm.svelte) has its own words for
 * most of what can go wrong, so the messages here are mainly for working out
 * what did.
 */
import { json } from '@sveltejs/kit';
import { dev } from '$app/environment';
import {
	checkFields,
	checkPhotos,
	MAX_PHOTO_BYTES,
	needsConfirmation,
	PHOTOS_TOO_BIG,
	readFields,
	TURNSTILE_FIELD
} from '$lib/quote/rules';
import { sendEmail } from '$lib/server/mail';
import { readPhoto, type Photo } from '$lib/server/photos';
import { quoteEmail } from '$lib/server/quote-email';
import { checkLimit } from '$lib/server/rate-limit';
import { verifyPerson } from '$lib/server/turnstile';
import type { RequestHandler } from './$types';

/**
 * The most a request can be, in bytes: the photos, and room to spare for
 * everything else. It has to be read into memory to be checked, so anything
 * bigger is turned away before it is.
 */
const MAX_REQUEST_BYTES = MAX_PHOTO_BYTES + 1024 * 1024;

/** When it's not the request that's the trouble: the log says what is. */
const NOT_SENT = `That didn't send. Please try again in a minute.`;

export const POST: RequestHandler = async ({ request, url, platform, getClientAddress }) => {
	const ip = getClientAddress();
	const limit = await checkLimit(platform, ip);
	if (limit === 'too-many') return refuse(429, 'Too many requests at once. Please wait a minute.');
	if (limit === 'not-set-up') {
		console.error('[quote] Not sent: no QUOTE_LIMIT rate limit (see wrangler.jsonc)');
		return refuse(503, NOT_SENT);
	}

	const data = await readForm(request);
	if (data === 'too-big') return refuse(413, PHOTOS_TOO_BIG);
	if (!data) return refuse(400, `That didn't come through properly. Please try again.`);

	if (needsConfirmation(data)) return refuse(409, 'Please check the details and confirm the request.');

	const fields = readFields(data);
	const problems = Object.values(checkFields(fields));
	if (problems.length > 0) return refuse(400, problems.join(' '));

	const files = data.getAll('photos').filter((entry): entry is File => entry instanceof File && entry.size > 0);
	const photoProblem = checkPhotos(files);
	if (photoProblem) return refuse(413, photoProblem);
	const photos = (await Promise.all(files.map((file, i) => readPhoto(file, i + 1)))).filter(
		(photo): photo is Photo => photo !== undefined
	);
	if (photos.length < files.length) return refuse(415, 'Only photos can be sent: JPG, PNG, WebP or HEIC.');

	const verdict = await verifyPerson(String(data.get(TURNSTILE_FIELD) ?? ''), url.hostname, ip);
	if (!verdict.person) {
		if (verdict.reason === 'not-checked') {
			console.error('[quote] Not sent: Turnstile not checked:', verdict.detail);
			return refuse(503, NOT_SENT);
		}
		return refuse(403, `We couldn't check that this came from a person.`);
	}

	// In the email's subject, the log and the answer, to match them up without saying whose it is.
	const reference = crypto.randomUUID();
	const result = await sendEmail(quoteEmail(fields, photos, reference));
	if (result.sent) return json({ ok: true, reference });

	if (dev && result.reason === 'not-connected') {
		console.info('[quote] Preview only, as email is not connected:', { reference, photos: photos.length });
		return json({ ok: false, preview: true });
	}

	const why = result.reason === 'failed' ? result.detail : result.reason;
	console.error('[quote] Not sent:', why, { reference, photos: photos.length });
	return refuse(503, NOT_SENT);
};

function refuse(status: number, message: string): Response {
	return json({ ok: false, message }, { status });
}

/**
 * The form, as it was sent: or 'too-big', if it's over MAX_REQUEST_BYTES
 * (it's read no further, whatever size it says it is); or nothing, if it
 * isn't a form, or didn't all arrive.
 */
async function readForm(request: Request): Promise<FormData | 'too-big' | undefined> {
	if (Number(request.headers.get('content-length')) > MAX_REQUEST_BYTES) return 'too-big';
	try {
		const chunks: Uint8Array[] = [];
		let size = 0;
		const reader = request.body?.getReader();
		while (reader) {
			const { done, value } = await reader.read();
			if (done) break;
			size += value.byteLength;
			if (size > MAX_REQUEST_BYTES) {
				await reader.cancel().catch(() => {});
				return 'too-big';
			}
			chunks.push(value);
		}
		const body = new Uint8Array(size);
		let at = 0;
		for (const chunk of chunks) {
			body.set(chunk, at);
			at += chunk.byteLength;
		}
		const type = request.headers.get('content-type') ?? '';
		return await new Response(body, { headers: { 'content-type': type } }).formData();
	} catch {
		return undefined;
	}
}
