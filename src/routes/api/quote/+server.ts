/*
 * Where the quote form sends its requests: checks them over, and emails them
 * on (see src/lib/server). The page itself is built ahead of time, but this
 * runs on every request, in the site's Cloudflare Worker.
 *
 * The form sends with JavaScript and gets JSON back. Without JavaScript, the
 * browser posts the form itself, and gets a plain page back.
 */
import { json } from '@sveltejs/kit';
import { dev } from '$app/environment';
import quote from '$content/quote';
import site from '$content/site';
import { checkFields, checkPhotos, MIN_FILL_TIME, readFields } from '$lib/quote/rules';
import { escapeHtml } from '$lib/server/html';
import { sendEmail, type Email } from '$lib/server/mail';
import { quoteEmail } from '$lib/server/quote-email';
import type { RequestHandler } from './$types';

/** The same words the form shows (see src/content/quote.ts). */
const SENT = `${quote.thanksHeading}. ${quote.thanks} ${site.phone}.`;
const NOT_SENT = `${quote.failed} ${site.phone}.`;

export const POST: RequestHandler = async ({ request }) => {
	const wantsJson = request.headers.get('accept')?.includes('application/json') ?? false;
	const reply = (ok: boolean, status: number, message: string) =>
		wantsJson ? json({ ok, message }, { status }) : page(ok, status, message);

	let data: FormData;
	try {
		data = await request.formData();
	} catch {
		return reply(false, 400, `That didn't come through properly. Please try again.`);
	}

	/*
	 * Bots fill in the box people can't see, or fill everything in at once.
	 * Thank them and send nothing, so they don't learn to do better. (Without
	 * JavaScript there's no time to go by, so only the box counts.)
	 */
	const elapsed = Number(data.get('elapsed'));
	if (String(data.get('website') ?? '') || (data.has('elapsed') && !(elapsed >= MIN_FILL_TIME))) {
		return reply(true, 200, SENT);
	}

	const fields = readFields(data);
	const problems = Object.values(checkFields(fields));
	if (problems.length > 0) return reply(false, 400, problems.join(' '));

	const photos = data.getAll('photos').filter((entry): entry is File => entry instanceof File && entry.size > 0);
	const photoProblem = checkPhotos(photos);
	if (photoProblem) return reply(false, 413, photoProblem);

	const email = await quoteEmail(fields, photos);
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
		...email.attachments.map((a) => `  + ${a.filename} (${Math.round(a.content.length / 1024)} KB)`),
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
	return new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8' } });
}
