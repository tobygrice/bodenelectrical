import { FIELDS } from './rules';

/** The quote form's id: link to it with `#quote`. */
export const QUOTE_ID = 'quote';

/**
 * Scrolls to the quote form and moves focus to its heading; or, `typing`,
 * to its first box, ready to type in (which pops a phone's keyboard up, so
 * only when that's plainly what's wanted). For buttons, or links that want
 * more than `#quote` does.
 */
export function goToQuote({ typing = false } = {}) {
	const form = document.getElementById(QUOTE_ID);
	if (!form) return;
	// Focused first, while it still counts as the tap's doing (or phones won't
	// bring their keyboard up), but without jumping there.
	const first = typing ? form.querySelector<HTMLElement>(`[name="${FIELDS[0]}"]`) : null;
	(first ?? document.getElementById(`${QUOTE_ID}-title`))?.focus({ preventScroll: true });
	const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
	form.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
}
