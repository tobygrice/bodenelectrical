/**
 * Splits text from src/content into paragraphs, at blank lines, and tidies
 * the line breaks and indents within each one away.
 */
export function paragraphs(text: string): string[] {
	return text
		.split(/\n\s*\n/)
		.map((paragraph) => paragraph.replace(/\s+/g, ' ').trim())
		.filter(Boolean);
}

/**
 * A link that rings a phone number written for people: `08 8269 1886`.
 * Australian numbers get the country code, so they work from anywhere.
 */
export function telLink(phone: string): string {
	const digits = phone.replace(/[^\d+]/g, '');
	return 'tel:' + (/^0\d{9}$/.test(digits) ? '+61' + digits.slice(1) : digits);
}

const MONTHS = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December'
];

/** `2025-03` as "March 2025"; just a year, `2025`, as it is. */
export function formatMonth(date: string): string {
	const [year, month] = date.split('-');
	return month ? `${MONTHS[Number(month) - 1]} ${year}` : year;
}
