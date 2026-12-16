/*
 * The site on Cloudflare Workers: see "Hosting" in README.md. The build reads
 * this, and what it makes is what gets deployed; `npm run dev` and
 * `npm run preview` run the site with it.
 *
 * There's nothing here about what's deployed: the build (with
 * adapter-cloudflare: see vite.config.ts) puts the quote endpoint's code, and
 * beside it the page and its files, which are served as they are, without
 * running any code, in .cloudflare/output.
 */
import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
	worker: {
		// The Worker's name, as it is in Cloudflare's dashboard.
		name: 'bodenelectrical',
		// Which version of Cloudflare's runtime the quote endpoint is written for.
		// Moving it on is safe whenever there's a reason to, but check the site after.
		compatibilityDate: '2026-12-01',
		// Keeps what the quote endpoint logs (a request that didn't send, say), to
		// read in the dashboard.
		observability: { enabled: true },
		env: {
			// How often each sender can post the quote form (see
			// src/lib/server/rate-limit.ts): `limit` times a `period` (10 or 60
			// seconds). The namespace is any number, as long as nothing else on the
			// Cloudflare account uses it; Cloudflare needs nothing else set up for it.
			QUOTE_LIMIT: bindings.rateLimit({
				namespace: '1001',
				simple: { limit: 5, period: 60 }
			})
		}
	}
});
