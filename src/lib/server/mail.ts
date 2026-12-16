/*
 * Sending email: the one place the site talks to an email service.
 *
 * NOT CONNECTED YET. Until it is, `sendEmail` sends nothing and says so: in
 * development the form says it was only a preview (and the server logs a
 * reference and how many photos, but nobody's details); on the live site it
 * tells the customer to call instead.
 *
 * To connect it:
 * 1. Sign up with an email service that has an HTTP API (Resend or Postmark,
 *    say) and add bodenelectrical.com.au to it. It'll give DNS records (SPF
 *    and DKIM) to add to the domain, so mail from www@ isn't marked as spam.
 * 2. Put its API key in the site's environment variables, as EMAIL_API_KEY:
 *    in a .env file for development, and for the live site on the Cloudflare
 *    Worker (its Settings > Variables and Secrets). Make it type Secret: each
 *    deploy wipes plain-text variables that aren't in wrangler.jsonc, and it
 *    mustn't go in there, or anywhere else in the code.
 * 3. Fill in `sendEmail` below: read the key with
 *    `import { env } from '$env/dynamic/private'` (`env.EMAIL_API_KEY`), and
 *    post the email to the service's API, base64-encoding the attachments.
 *    Pass `replyTo` and the attachments' names and types as they are: they've
 *    been checked (see $lib/quote/rules and photos.ts).
 * 4. Set up Turnstile too (see turnstile.ts), if it isn't already: the live
 *    site won't send without it.
 */

import site from '$content/site';

/** Where quote requests go: the business's email address (see src/content/site.ts). */
export const QUOTE_TO = site.email;

/**
 * Who they come from: an address on the domain the email service is set up
 * for (see step 1). Replying goes to the customer instead (see `replyTo`).
 */
export const QUOTE_FROM = `${site.name} website <www@${site.website}>`;

export interface Attachment {
	filename: string;
	contentType: string;
	content: Uint8Array;
}

export interface Email {
	from: string;
	to: string;
	/** Where replies go, if not back to `from`. */
	replyTo?: string;
	subject: string;
	text: string;
	html: string;
	attachments: Attachment[];
}

export type SendResult =
	| { sent: true }
	| { sent: false; reason: 'not-connected' }
	/** `detail` goes in the log, so just the service's status or error code: its messages can quote the email back. */
	| { sent: false; reason: 'failed'; detail: string };

/** Sends an email. See the steps at the top of this file. */
export async function sendEmail(email: Email): Promise<SendResult> {
	void email;
	return { sent: false, reason: 'not-connected' };
}
