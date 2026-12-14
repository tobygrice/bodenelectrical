/*
 * The page's sections, by their ids: what links to them go to (`#about`).
 * Their names, as shown on the page, are in src/content.
 */
export const SECTIONS = {
	/** The landing, at the top. (The script in app.html knows this one too.) */
	home: 'home',
	/** The free quote form, on the landing. */
	quote: 'quote',
	about: 'about',
	work: 'our-work',
	/** The switchboard, at the foot of the page. */
	contact: 'contact'
} as const;

/** The id of a section's heading, which names it (and takes focus, to bring someone to it). */
export function headingId(section: string): string {
	return `${section}-title`;
}
