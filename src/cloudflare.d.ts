/*
 * What the Worker's given by Cloudflare: its bindings, from
 * cloudflare.config.ts. Only what the site uses. (Cloudflare can write these
 * out itself, but along with types for its whole runtime, which get mixed up
 * with the browser's.)
 */
declare module 'cloudflare:workers' {
	export const env: {
		/** How often each sender can post the quote form: see #lib/server/rate-limit. */
		QUOTE_LIMIT?: {
			limit(options: { key: string }): Promise<{ success: boolean }>;
		};
	};
}
