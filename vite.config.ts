import adapter from '@sveltejs/adapter-auto';
import { enhancedImages } from '@sveltejs/enhanced-img';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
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

			// The styles go in the page itself, rather than in files it has to wait
			// for before it can show anything. (It's all one page, so nothing's lost
			// by not caching them apart.)
			inlineStyleThreshold: Infinity,

			// adapter-auto only supports some environments, see https://svelte.dev/docs/kit/adapter-auto for a list.
			// If your environment is not supported, or you settled on a specific environment, switch out the adapter.
			// See https://svelte.dev/docs/kit/adapters for more information about adapters.
			adapter: adapter()
		})
	]
});
