/*
 * The email a quote request becomes: everything the customer filled in, laid
 * out to read at a glance on a phone, with their photos attached. Replying
 * to it goes straight to the customer, if they gave an email address.
 */
import site from '$content/site';
import { telLink } from '$lib/format';
import type { QuoteFields } from '$lib/quote/rules';
import { QUOTE_FROM, QUOTE_TO, type Email } from './mail';

export async function quoteEmail(fields: QuoteFields, photos: File[]): Promise<Email> {
	const rows: [string, string][] = [
		['Name', fields.name],
		['Phone', fields.phone],
		['Email', fields.email || 'Not given'],
		['Suburb', fields.suburb]
	];
	const photoLine = photos.length === 1 ? '1 photo attached.' : `${photos.length} photos attached.`;

	const text = [
		`A quote request from the ${site.name} website.`,
		'',
		...rows.map(([label, value]) => `${label}: ${value}`),
		'',
		'The job:',
		fields.job,
		'',
		photos.length ? photoLine : 'No photos.'
	].join('\n');

	const cell = 'padding:6px 16px 6px 0;vertical-align:top';
	const html = `<div style="font:15px/1.5 system-ui,sans-serif;color:#10131a">
<p style="margin:0 0 16px">A quote request from the ${escape(site.name)} website.</p>
<table style="border-collapse:collapse;margin:0 0 16px">
${rows
	.map(([label, value]) => {
		const shown =
			label === 'Phone'
				? `<a href="${escape(telLink(value))}">${escape(value)}</a>`
				: label === 'Email' && fields.email
					? `<a href="mailto:${escape(value)}">${escape(value)}</a>`
					: escape(value);
		return `<tr><th style="${cell};text-align:left;color:#5b6474;font-weight:600">${label}</th><td style="${cell}">${shown}</td></tr>`;
	})
	.join('\n')}
</table>
<p style="margin:0 0 4px;color:#5b6474;font-weight:600">The job</p>
<p style="margin:0 0 16px;white-space:pre-wrap">${escape(fields.job)}</p>
<p style="margin:0;color:#5b6474">${photos.length ? photoLine : 'No photos.'}</p>
</div>`;

	const attachments = await Promise.all(
		photos.map(async (photo, i) => ({
			filename: photo.name || `photo-${i + 1}.jpg`,
			contentType: photo.type || 'image/jpeg',
			content: new Uint8Array(await photo.arrayBuffer())
		}))
	);

	return {
		from: QUOTE_FROM,
		to: QUOTE_TO,
		replyTo: fields.email || undefined,
		subject: `Quote request: ${fields.name}, ${fields.suburb}`,
		text,
		html,
		attachments
	};
}

function escape(text: string): string {
	return text
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}
