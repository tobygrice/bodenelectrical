/*
 * Checking a quote request was sent by a person, not a script, with
 * Cloudflare Turnstile. The form gets a token from Turnstile in the browser
 * (see $lib/quote/turnstile), usually without the customer seeing a thing,
 * and sends it along; this asks Cloudflare whether it's real. Each token can
 * only be used once, and only for a few minutes.
 *
 * NOT SET UP YET on the live site. In development it uses Cloudflare's test
 * keys, which always pass, so the form can be tried out. On the live site,
 * until it's set up, the form tells customers it didn't send, and to call.
 *
 * To set it up:
 * 1. In Cloudflare's dashboard, under Turnstile, add a widget: Managed mode,
 *    with the site's addresses as its hostnames (bodenelectrical.com.au, and
 *    the workers.dev one, to try it there).
 * 2. Put its site key in SITE_KEY, in src/lib/quote/turnstile.ts. That one's
 *    not secret: it's in the page for anyone to see.
 * 3. Put its secret key on the Cloudflare Worker as TURNSTILE_SECRET_KEY
 *    (its Settings > Variables and Secrets), type Secret, like the email
 *    service's key (see mail.ts). Never in the code.
 */
import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { TURNSTILE_ACTION } from '$lib/quote/rules';

/** Cloudflare's test secret, for development: passes any token at all, so never on the live site. */
const TEST_SECRET = '1x0000000000000000000000000000000AA';

/** Turnstile's tokens are never longer than this. */
const MAX_TOKEN_LENGTH = 2048;

export type Verdict =
	| { person: true }
	/** No token, or one that's no good: from a script, or (if there's none) a browser without JavaScript. */
	| { person: false; reason: 'no-token' | 'rejected' }
	/** Couldn't be checked: Turnstile isn't set up, or Cloudflare didn't answer. */
	| { person: false; reason: 'not-checked'; detail: string };

interface Outcome {
	success: boolean;
	hostname?: string;
	action?: string;
	'error-codes'?: string[];
}

/**
 * Whether `token` came from a person passing the check, on the page at
 * `hostname`, for someone at the IP address `ip`.
 */
export async function verifyPerson(token: string, hostname: string, ip: string): Promise<Verdict> {
	if (!token) return { person: false, reason: 'no-token' };
	if (token.length > MAX_TOKEN_LENGTH) return { person: false, reason: 'rejected' };

	// In development the form always uses the test site key, whose tokens only the test secret takes.
	const secret = dev ? TEST_SECRET : env.TURNSTILE_SECRET_KEY;
	if (!secret) return { person: false, reason: 'not-checked', detail: 'TURNSTILE_SECRET_KEY is not set' };
	if (!dev && secret === TEST_SECRET) {
		return { person: false, reason: 'not-checked', detail: 'TURNSTILE_SECRET_KEY is the test secret, which passes anyone' };
	}

	let outcome: Outcome;
	try {
		const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
			method: 'POST',
			body: new URLSearchParams({ secret, response: token, remoteip: ip }),
			signal: AbortSignal.timeout(10_000)
		});
		if (!response.ok) throw new Error(`siteverify answered ${response.status}`);
		outcome = await response.json();
	} catch (error) {
		return { person: false, reason: 'not-checked', detail: String(error) };
	}

	if (!outcome.success) {
		const codes = outcome['error-codes'] ?? [];
		// Something wrong at this end, or Cloudflare's, rather than with the token.
		if (codes.some((code) => NOT_THE_TOKEN.has(code))) {
			return { person: false, reason: 'not-checked', detail: codes.join(', ') };
		}
		return { person: false, reason: 'rejected' };
	}

	// For this form, on this site. (The test keys' answers say neither.)
	if (!dev && (outcome.action !== TURNSTILE_ACTION || outcome.hostname !== hostname)) {
		return { person: false, reason: 'rejected' };
	}
	return { person: true };
}

/** What siteverify says when the trouble isn't the token. */
const NOT_THE_TOKEN = new Set(['missing-input-secret', 'invalid-input-secret', 'internal-error']);
