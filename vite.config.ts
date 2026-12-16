import { createHash } from 'node:crypto';
import { globSync, readFileSync } from 'node:fs';
import { posix, resolve } from 'node:path';
import adapter from '@sveltejs/adapter-cloudflare';
import { enhancedImages } from '@sveltejs/enhanced-img';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, runnerImport, type Plugin } from 'vite';

/** Cloudflare Turnstile, which the quote form loads (see src/lib/quote/turnstile.ts). */
const TURNSTILE = 'https://challenges.cloudflare.com';

/**
 * The script in src/app.html, by its hash, so the page's policy lets it run
 * (see `csp`). Worked out here, so it can't go stale when the script changes.
 * Browsers hash it with plain line breaks, whatever the file has.
 */
function appScript(): `sha256-${string}` {
	const html = readFileSync(new URL('./src/app.html', import.meta.url), 'utf8').replace(/\r\n?/g, '\n');
	const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
	if (scripts.length !== 1) throw new Error('src/app.html should have exactly one <script>: see appScript in vite.config.ts');
	return `sha256-${createHash('sha256').update(scripts[0][1]).digest('base64')}`;
}

/**
 * Stops the build if there's a photo in a project's folder that its
 * project.ts doesn't list, so one that hasn't been approved can't end up on
 * the site by being left there (everything in the folders goes in the build:
 * see src/lib/projects). It goes first, before any copies of it are made.
 */
function checkProjectPhotos(): Plugin {
	return {
		name: 'check-project-photos',
		apply: 'build',
		async buildStart() {
			const { module } = await runnerImport<typeof import('./src/lib/projects/entries')>(
				resolve('src/lib/projects/entries.ts'),
				{ resolve: { alias: { $lib: resolve('src/lib') } } }
			);
			const listed = new Set(
				Object.entries(module.entries).flatMap(([path, entry]) =>
					// (One with mistakes in it is dealt with in src/lib/projects.)
					(entry?.photos ?? []).map(({ file }) => `${posix.dirname(path)}/${file}`)
				)
			);
			const unlisted = globSync('src/content/projects/[^_]*/*')
				.map((path) => '/' + path.replaceAll('\\', '/'))
				.filter((path) => /\.(jpe?g|png|webp|avif)$/i.test(path) && !listed.has(path));
			if (unlisted.length > 0) {
				this.error(
					`Unlisted project photos. List them in their project.ts, or move them out of src:\n${unlisted.join('\n')}`
				);
			}
		}
	};
}

export default defineConfig({
	// The licences of everything in what browsers are sent, fonts and all, served beside it.
	build: { license: { fileName: 'third-party-notices.txt' } },
	plugins: [
		checkProjectPhotos(),
		// Resizes and compresses photos (the projects') at build time: see src/lib/projects.
		enhancedImages(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// The site's words and projects, kept apart from the code: see src/content/README.md.
			alias: {
				$content: 'src/content'
			},

			// Inline each page's styles so its first render doesn't wait on a stylesheet.
			inlineStyleThreshold: Infinity,

			// Built for Cloudflare Workers: the page and its files, served as they are,
			// and a Worker for the quote endpoint. Its settings are in wrangler.jsonc.
			adapter: adapter(),

			/*
			 * What the page can load and run (its Content-Security-Policy), so that
			 * if anyone ever got something of theirs into it, it couldn't do
			 * anything. SvelteKit adds the hashes of the scripts and styles it
			 * writes into the page, and puts the policy in a <meta> tag (the page is
			 * built ahead of time), or a header on pages the Worker renders.
			 * _headers adds the rest, for the page; src/hooks.server.ts, for the
			 * Worker's.
			 */
			csp: {
				mode: 'auto',
				directives: {
					'default-src': ['self'],
					// Cloudflare's Web Analytics, too, if it's turned on: Cloudflare adds its script.
					'script-src': ['self', appScript(), TURNSTILE, 'https://static.cloudflareinsights.com'],
					// Svelte sets some styles on elements themselves.
					'style-src': ['self', 'unsafe-inline'],
					// The photos picked for the form are shown from blob: addresses.
					'img-src': ['self', 'data:', 'blob:'],
					'font-src': ['self', 'data:'],
					'connect-src': ['self', 'https://cloudflareinsights.com'],
					'frame-src': [TURNSTILE],
					'object-src': ['none'],
					'base-uri': ['self'],
					'form-action': ['self'],
					// (Left out of the <meta> tag, which can't have it: _headers has it.)
					'frame-ancestors': ['none']
				}
			}
		})
	]
});
