/*
 * The email a quote request becomes: everything the customer filled in, laid
 * out to read at a glance on a phone, with their photos attached. Replying
 * to it goes straight to the customer, if they gave an email address.
 */
import site from '#content/site.ts';
import { telLink } from '#lib/format.ts';
import type { QuoteFields } from '#lib/quote/rules.ts';
import { escapeHtml } from './html';
import { QUOTE_FROM, QUOTE_TO, type Email } from './mail';
import type { Photo } from './photos';

interface Row {
	label: string;
	value: string;
	/** Where it links to, if it's something to tap: the phone number, say. */
	href?: string;
}

export function quoteEmail(fields: QuoteFields, photos: Photo[], reference: string): Email {
	const rows: Row[] = [
		{ label: 'Name', value: fields.name },
		{ label: 'Phone', value: fields.phone, href: telLink(fields.phone) },
		fields.email
			? { label: 'Email', value: fields.email, href: mailtoLink(fields.email) }
			: { label: 'Email', value: 'Not given' },
		{ label: 'Suburb', value: fields.suburb }
	];
	const intro = `A quote request from the ${site.name} website.`;
	const photoLine =
		photos.length === 0
			? 'No photos.'
			: photos.length === 1
				? '1 photo attached.'
				: `${photos.length} photos attached.`;

	const text = [
		intro,
		'',
		...rows.map(({ label, value }) => `${label}: ${value}`),
		'',
		'The job:',
		fields.job,
		'',
		photoLine
	].join('\n');

	const cell = 'padding:6px 16px 6px 0;vertical-align:top';
	const html = `<div style="font:15px/1.5 system-ui,sans-serif;color:#10131a">
<p style="margin:0 0 16px">${escapeHtml(intro)}</p>
<table style="border-collapse:collapse;margin:0 0 16px">
${rows
	.map(({ label, value, href }) => {
		const shown = href
			? `<a href="${escapeHtml(href)}">${escapeHtml(value)}</a>`
			: escapeHtml(value);
		return `<tr><th style="${cell};text-align:left;color:#5b6474;font-weight:600">${label}</th><td style="${cell}">${shown}</td></tr>`;
	})
	.join('\n')}
</table>
<p style="margin:0 0 4px;color:#5b6474;font-weight:600">The job</p>
<p style="margin:0 0 16px;white-space:pre-wrap">${escapeHtml(fields.job)}</p>
<p style="margin:0;color:#5b6474">${photoLine}</p>
</div>`;

	return {
		from: QUOTE_FROM,
		to: QUOTE_TO,
		replyTo: fields.email || undefined,
		subject: `Quote request ${reference}`,
		text,
		html,
		// Named and typed by what they are, never by what the sender said (see photos.ts).
		attachments: photos.map(({ filename, type, content }) => ({ filename, contentType: type, content }))
	};
}

/**
 * A link that starts an email to an address (one that's passed EMAIL, in
 * #lib/quote/rules). Anything in it that a mail app could read as more than
 * the address (a ? starting a subject or a copy to someone else, say) is
 * encoded, so it can't.
 */
function mailtoLink(email: string): string {
	const at = email.lastIndexOf('@');
	return `mailto:${encodeURIComponent(email.slice(0, at))}@${encodeURIComponent(email.slice(at + 1))}`;
}
