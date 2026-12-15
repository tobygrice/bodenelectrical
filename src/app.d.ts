// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		interface PageState {
			/** The project taken down off the shelf to look at, by its folder's name. */
			project?: string;
			/** Whether the job sheet's taken down off the wall, to pick a project from. */
			jobs?: boolean;
		}
		interface Platform {
			/** What the Worker's given by Cloudflare: its bindings, from wrangler.jsonc. */
			env?: {
				/** How often each sender can post the quote form: see $lib/server/rate-limit. */
				QUOTE_LIMIT?: {
					limit(options: { key: string }): Promise<{ success: boolean }>;
				};
			};
		}
	}
}

export {};
