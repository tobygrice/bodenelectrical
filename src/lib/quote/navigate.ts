/** The quote form's id: link to it with `#quote`. */
export const QUOTE_ID = 'quote';

/**
 * Scrolls to the quote form and moves focus to its heading (not its first
 * box, which would pop a phone's keyboard up). For buttons; links can just
 * go to `#quote`.
 */
export function goToQuote() {
	const form = document.getElementById(QUOTE_ID);
	if (!form) return;
	const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
	form.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
	document.getElementById(`${QUOTE_ID}-title`)?.focus({ preventScroll: true });
}
