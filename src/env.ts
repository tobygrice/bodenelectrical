/*
 * The settings the site's given from outside the code: secrets, so far. They
 * come from a .env file in development, and from the Cloudflare Worker on the
 * live site (its Settings > Variables and Secrets). Anything new has to be
 * listed here before the code can read it, from $app/env/private.
 */
import { defineEnvVars } from '@sveltejs/kit/env';

/** Can be left unset. Without this, the Worker won't start until it's set, and nor will a build. */
const optional = (value: string | undefined) => value;

export const variables = defineEnvVars({
	TURNSTILE_SECRET_KEY: {
		description: 'The secret key of the quote form\'s Turnstile widget: see src/lib/server/turnstile.ts',
		schema: optional
	}
});
