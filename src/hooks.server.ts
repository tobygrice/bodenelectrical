/*
 * Security headers for everything the Worker answers itself: the quote
 * endpoint, and pages that aren't found. The page and its files are served
 * without it, with the same headers from _headers (keep the two the same).
 */
import type { Handle } from '@sveltejs/kit';

const HEADERS: Record<string, string> = {
	// No other site can show these in a frame. (Pages SvelteKit renders get
	// the rest of their policy from `csp`, in vite.config.ts; the quote
	// endpoint's page sets its own.)
	'x-frame-options': 'DENY',
	'x-content-type-options': 'nosniff',
	'referrer-policy': 'strict-origin-when-cross-origin',
	'strict-transport-security': 'max-age=31536000'
};

export const handle: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);
	for (const [name, value] of Object.entries(HEADERS)) {
		if (!response.headers.has(name)) response.headers.set(name, value);
	}
	return response;
};
