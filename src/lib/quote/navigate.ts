import { prefersReducedMotion } from '#lib/motion.ts';
import { headingId, SECTIONS } from '#lib/sections.ts';
import { FIELDS } from './rules';

/**
 * The quote form's heading. Focus goes here to bring someone to the form
 * without popping a phone's keyboard up, as its first box would.
 */
export function quoteHeading(): HTMLElement | null {
	return document.getElementById(headingId(SECTIONS.quote));
}

/**
 * Scrolls to the quote form and moves focus to its heading; or, `typing`,
 * to its first box, ready to type in (which pops a phone's keyboard up, so
 * only when that's plainly what's wanted). For buttons, or links that want
 * more than `#quote` does.
 */
export function goToQuote({ typing = false } = {}) {
	const form = document.getElementById(SECTIONS.quote);
	if (!form) return;
	// Focused first, while it still counts as the tap's doing (or phones won't
	// bring their keyboard up), but without jumping there.
	const first = typing ? form.querySelector<HTMLElement>(`[name="${FIELDS[0]}"]`) : null;
	(first ?? quoteHeading())?.focus({ preventScroll: true });
	form.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
}
