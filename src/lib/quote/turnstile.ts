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
 * dashboard. It isn't secret: it's in the page for anyone to see. Until it's
 * filled in, the live site's form can't send (and says to call instead).
 */
const SITE_KEY = '';

/** Cloudflare's test site key, for development: always passes, unseen. */
const TEST_SITE_KEY = '1x00000000000000000000BB';

/**
 * How long (ms) sending waits for the check's answer before going without
 * it, to be turned away (and told to call). It's usually long done by then:
 * if it isn't, it's stuck without saying so (something's blocking it, say).
 * Unless it's asking the person something, which takes as long as it takes.
 */
const PATIENCE = 20_000;

interface Turnstile {
	render(container: HTMLElement, options: Record<string, unknown>): string | undefined;
	reset(widget: string): void;
	remove(widget: string): void;
}

declare global {
	interface Window {
		turnstile?: Turnstile;
	}
}

export interface PersonCheck {
	/**
	 * The check's answer, once it has one: wait for it before sending. It
	 * can't be used twice, so `reset` after each try. Nothing, if the check
	 * can't be done (it's blocked, say), or takes too long (see PATIENCE).
	 */
	token(): Promise<string | undefined>;
	/** Starts the check over, for a fresh answer. */
	reset(): void;
	/** Takes it off the page. */
	remove(): void;
}

let script: Promise<Turnstile> | undefined;

/** Loads Turnstile's script, once. */
function load(): Promise<Turnstile> {
	script ??= new Promise<Turnstile>((resolve, reject) => {
		const element = document.createElement('script');
		element.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
		element.async = true;
		element.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('No Turnstile')));
		element.onerror = () => {
			// So it's tried again next time.
			script = undefined;
			element.remove();
			reject(new Error("Turnstile didn't load"));
		};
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
	const sitekey = dev ? TEST_SITE_KEY : SITE_KEY;
	let turnstile: Turnstile | undefined;
	let widget: string | undefined;
	let loading = false;
	let removed = false;
	let current: string | undefined;
	/** Whether no answer's coming without starting over: it's failed. */
	let stuck = false;
	/** Whether it's asking the person something, and waiting on them. */
	let interacting = false;
	const waiting: ((token: string | undefined) => void)[] = [];

	function answer(token: string | undefined) {
		current = token;
		stuck = !token;
		interacting = false;
		for (const resolve of waiting.splice(0)) resolve(token);
	}

	function start() {
		if (loading || removed) return;
		loading = true;
		load()
			.then((loaded) => {
				loading = false;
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
						interacting = true;
						asking?.();
					}
				});
				if (!widget) answer(undefined);
			})
			.catch(() => {
				loading = false;
				answer(undefined);
			});
	}

	function reset() {
		current = undefined;
		stuck = false;
		interacting = false;
		if (!sitekey || removed) return;
		if (turnstile && widget) turnstile.reset(widget);
		// It never loaded, or never got going: try again.
		else start();
	}

	if (sitekey) start();

	return {
		token() {
			if (current || !sitekey || removed) return Promise.resolve(current);
			return new Promise<string | undefined>((resolve) => {
				waiting.push(resolve);
				if (stuck) reset();
				// (If the answer comes after all, resolving again does nothing.)
				setTimeout(() => {
					if (!interacting) resolve(undefined);
				}, PATIENCE);
			});
		},
		reset,
		remove() {
			removed = true;
			if (turnstile && widget) turnstile.remove(widget);
			answer(undefined);
		}
	};
}
