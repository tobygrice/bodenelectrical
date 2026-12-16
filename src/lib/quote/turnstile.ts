/*
 * Cloudflare Turnstile, in the quote form: it checks whoever's filling it in
 * is a person, usually without them seeing a thing, and now and then asks
 * them to tick a box. Its answer, a token, goes with the request, and the
 * server checks it's real (see $lib/server/turnstile, which has the steps
 * to set it up). It's only loaded once someone starts on the form.
 */
import { dev } from '$app/environment';
import { TURNSTILE_ACTION } from './rules';

/**
 * The site key of the Turnstile widget made for the site in Cloudflare's
 * dashboard. It isn't secret: it's in the page for anyone to see.
 */
const SITE_KEY = '';

/** Cloudflare's test site key, for development: always passes, unseen. */
const TEST_SITE_KEY = '1x00000000000000000000BB';

const sitekey = dev ? TEST_SITE_KEY : SITE_KEY;

/** Whether the check's set up. Until SITE_KEY's filled in, the live site's form can't send (and says to call instead). */
export const verificationAvailable = sitekey !== '';

/**
 * How long (ms) to wait for the check's script to load, and then for its
 * answer: if it takes this long, it's stuck without saying so (something's
 * blocking it, say). It's longer if it's waiting on the person.
 */
const PATIENCE = 20_000;
const INTERACTIVE_PATIENCE = 90_000;

interface Turnstile {
	render(container: HTMLElement, options: Record<string, unknown>): string | undefined;
	remove(widget: string): void;
}

declare global {
	interface Window {
		turnstile?: Turnstile;
	}
}

export interface PersonCheck {
	/**
	 * The check's answer, once it has one: wait for it before sending. It can
	 * only be used once. Nothing, if the check can't be done (it's blocked,
	 * say), takes too long, or is removed first.
	 */
	token(): Promise<string | undefined>;
	/** Takes it off the page. For another go, start another. */
	remove(): void;
}

let script: Promise<Turnstile> | undefined;

/** Loads Turnstile's script, once (or again, if it didn't load). */
function load(): Promise<Turnstile> {
	script ??= new Promise<Turnstile>((resolve, reject) => {
		const element = document.createElement('script');
		element.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
		element.async = true;
		const timer = setTimeout(fail, PATIENCE);
		function fail() {
			clearTimeout(timer);
			element.onload = element.onerror = null;
			script = undefined;
			element.remove();
			reject(new Error("Turnstile didn't load"));
		}
		element.onload = () => {
			if (!window.turnstile) return fail();
			clearTimeout(timer);
			resolve(window.turnstile);
		};
		element.onerror = fail;
		document.head.append(element);
	});
	return script;
}

/**
 * Turnstile, in `container`: it starts checking straight away. It stays out
 * of sight unless it needs the person to do something, when `asking` is
 * told, to make room for it.
 */
export function personCheck(container: HTMLElement, asking?: () => void): PersonCheck {
	let turnstile: Turnstile | undefined;
	let widget: string | undefined;
	let removed = false;
	let current: string | undefined;
	/** Whether there's no answer coming. */
	let failed = false;
	/** Whether it's asking the person something, and waiting on them. */
	let interacting = false;
	/** Whoever's waiting for the answer, and how long they'll wait. */
	let waiting: ((token: string | undefined) => void) | undefined;
	let timer: ReturnType<typeof setTimeout> | undefined;

	function answer(token: string | undefined) {
		clearTimeout(timer);
		current = token;
		failed = !token;
		waiting?.(token);
		waiting = undefined;
	}

	function deadline() {
		clearTimeout(timer);
		timer = setTimeout(() => answer(undefined), interacting ? INTERACTIVE_PATIENCE : PATIENCE);
	}

	load()
		.then((loaded) => {
			if (removed) return;
			turnstile = loaded;
			widget = turnstile.render(container, {
				sitekey,
				action: TURNSTILE_ACTION,
				theme: 'dark',
				size: 'flexible',
				appearance: 'interaction-only',
				// Sent by the form itself (see TURNSTILE_FIELD), rather than from a box Turnstile adds.
				'response-field': false,
				callback: (token: string) => answer(token),
				'expired-callback': () => (current = undefined),
				'timeout-callback': () => answer(undefined),
				'error-callback': () => {
					answer(undefined);
					// Dealt with: Turnstile needn't complain.
					return true;
				},
				'unsupported-callback': () => answer(undefined),
				'before-interactive-callback': () => {
					if (removed || interacting) return;
					interacting = true;
					if (waiting) deadline();
					asking?.();
				}
			});
			if (!widget) answer(undefined);
		})
		.catch(() => answer(undefined));

	return {
		token() {
			if (current || failed) return Promise.resolve(current);
			return new Promise<string | undefined>((resolve) => {
				waiting = resolve;
				deadline();
			});
		},
		remove() {
			if (removed) return;
			removed = true;
			answer(undefined);
			if (turnstile && widget) {
				try {
					turnstile.remove(widget);
				} catch {
					container.replaceChildren();
				}
			}
		}
	};
}
