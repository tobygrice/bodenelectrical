/*
 * Where the quote form sends its requests: checks them over, and emails them
 * on (see src/lib/server). The page itself is built ahead of time, but this
 * runs on every request, in the site's Cloudflare Worker.
 *
 * The form sends with JavaScript and gets JSON back. Without JavaScript, the
 * browser posts the form itself, and gets a plain page back. (One saying to
 * turn JavaScript on, or call: it can't send without Turnstile's check that
 * it's from a person, which needs it. See $lib/server/turnstile.)
 */
import { json } from '@sveltejs/kit';
import { dev } from '$app/environment';
import quote from '$content/quote';
import site from '$content/site';
import {
	checkFields,
	checkPhotos,
	MAX_PHOTO_BYTES,
	MIN_FILL_TIME,
	PHOTOS_TOO_BIG,
	readFields,
	TURNSTILE_FIELD
} from '$lib/quote/rules';
import { escapeHtml } from '$lib/server/html';
import { sendEmail, type Email } from '$lib/server/mail';
import { readPhoto, type Photo } from '$lib/server/photos';
import { quoteEmail } from '$lib/server/quote-email';
import { checkLimit } from '$lib/server/rate-limit';
import { verifyPerson } from '$lib/server/turnstile';
import type { RequestHandler } from './$types';

/** The same words the form shows (see src/content/quote.ts). */
const SENT = `${quote.thanksHeading}. ${quote.thanks} ${site.phone}.`;
const NOT_SENT = `${quote.failed} ${site.phone}.`;

const TOO_MANY = `That's a lot of requests at once. Please wait a minute and try again, or call us on ${site.phone}.`;
const NEEDS_SCRIPT = `${quote.needsScript} ${site.phone}.`;
const NOT_A_PERSON = `We couldn't check that this came from a person. Please try again, or call us on ${site.phone}.`;

/**
 * The most a request can be, in bytes: the photos, and room to spare for
 * everything else. It has to be read into memory to be checked, so anything
 * bigger is turned away before it is.
 */
const MAX_REQUEST_BYTES = MAX_PHOTO_BYTES + 1024 * 1024;

export const POST: RequestHandler = async ({ request, url, platform, getClientAddress }) => {
	const wantsJson = request.headers.get('accept')?.includes('application/json') ?? false;
	const reply = (ok: boolean, status: number, message: string) =>
		wantsJson ? json({ ok, message }, { status }) : page(ok, status, message);

	const ip = getClientAddress();
	const limit = await checkLimit(platform, ip);
	if (limit === 'too-many') return reply(false, 429, TOO_MANY);
	if (limit === 'not-set-up') {
		console.error('[quote] Not sent: no QUOTE_LIMIT rate limit (see wrangler.jsonc)');
		return reply(false, 503, NOT_SENT);
	}

	const data = await readForm(request);
	if (data === 'too-big') return reply(false, 413, PHOTOS_TOO_BIG);
	if (!data) return reply(false, 400, `That didn't come through properly. Please try again.`);

	/*
	 * Bots fill in the box people can't see, or fill everything in at once.
	 * Thank them and send nothing, so they don't learn to do better. These
	 * only catch the laziest: a script can leave both alone, so Turnstile
	 * checks everything that gets past them. (Without JavaScript there's no
	 * time to go by, nor a Turnstile token, so those are turned away there.)
	 */
	const elapsed = Number(data.get('elapsed'));
	if (String(data.get('website') ?? '') || (data.has('elapsed') && !(elapsed >= MIN_FILL_TIME))) {
		return reply(true, 200, SENT);
	}

	const fields = readFields(data);
	const problems = Object.values(checkFields(fields));
	if (problems.length > 0) return reply(false, 400, problems.join(' '));

	const files = data.getAll('photos').filter((entry): entry is File => entry instanceof File && entry.size > 0);
	const photoProblem = checkPhotos(files);
	if (photoProblem) return reply(false, 413, photoProblem);
	const photos = (await Promise.all(files.map((file, i) => readPhoto(file, i + 1)))).filter(
		(photo): photo is Photo => photo !== undefined
	);
	if (photos.length < files.length) return reply(false, 415, `Only photos can be sent: JPG, PNG, WebP or HEIC.`);

	const verdict = await verifyPerson(String(data.get(TURNSTILE_FIELD) ?? ''), url.hostname, ip);
	if (!verdict.person) {
		if (verdict.reason === 'not-checked') {
			console.error('[quote] Not sent: Turnstile not checked:', verdict.detail);
			return reply(false, 503, NOT_SENT);
		}
		if (verdict.reason === 'no-token' && data.has('elapsed')) {
			// The form's script ran, but Turnstile didn't. Now and then, it was blocked
			// for that customer; every time, SITE_KEY isn't set (see $lib/quote/turnstile).
			console.warn('[quote] Not sent: no Turnstile token, from the form with its script running');
		}
		return reply(false, 403, verdict.reason === 'no-token' ? NEEDS_SCRIPT : NOT_A_PERSON);
	}

	const email = quoteEmail(fields, photos);
	const result = await sendEmail(email);
	if (result.sent) return reply(true, 200, SENT);

	if (result.reason === 'not-connected' && dev) {
		// Nothing to send it with yet: show what would have gone, and carry on.
		console.info(preview(email));
		return reply(true, 200, SENT);
	}

	console.error('[quote] Not sent:', result.reason === 'failed' ? result.detail : result.reason);
	return reply(false, 503, NOT_SENT);
};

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

/** The email, as it would have been sent, for the terminal. */
function preview(email: Email): string {
	return [
		"\n[quote] Email isn't connected yet (see src/lib/server/mail.ts). This would have been sent:",
		`From: ${email.from}`,
		`To: ${email.to}`,
		`Reply-To: ${email.replyTo ?? '(none)'}`,
		`Subject: ${email.subject}`,
		'',
		email.text,
		...email.attachments.map((a) => `  + ${a.filename}, ${a.contentType} (${Math.round(a.content.length / 1024)} KB)`),
		''
	].join('\n');
}

/** A plain page to land on, for browsers without JavaScript. */
function page(ok: boolean, status: number, message: string): Response {
	const name = escapeHtml(site.name);
	const html = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${ok ? 'Thanks' : 'Not sent'} | ${name}</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#071a48;color:#eef2f8;font:17px/1.6 system-ui,sans-serif">
<main style="max-width:30rem;padding:2rem">
<p>${escapeHtml(message)}</p>
<p><a href="/" style="color:#29a8ef">Back to ${name}</a></p>
</main>
</body>
</html>`;
	return new Response(html, {
		status,
		headers: {
			'content-type': 'text/html; charset=utf-8',
			// Nothing on it runs, or loads anything: it's words, a link and their styles.
			'content-security-policy': `default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`
		}
	});
}
