// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		interface PageState {
			/** The project taken down off the racking to look at, by its folder's name. */
			project?: string;
		}
		// interface Platform {}
	}
}

export {};
