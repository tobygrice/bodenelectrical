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
 * A phone number written for people, `08 8269 1886`, as it's dialled from
 * anywhere: Australian numbers get the country code, `+61882691886`.
 */
export function internationalPhone(phone: string): string {
	const digits = phone.replace(/[^\d+]/g, '');
	return /^0\d{9}$/.test(digits) ? '+61' + digits.slice(1) : digits;
}

/** A link that rings a phone number written for people. */
export function telLink(phone: string): string {
	return 'tel:' + internationalPhone(phone);
}

/**
 * An Instagram handle, however it's written in site.ts (`@bodenelectrical`,
 * `bodenelectrical`, or the full address), without the `@`.
 */
export function instagramHandle(value: string): string {
	return value
		.trim()
		.replace(/^https?:\/\/(?:www\.)?instagram\.com\//i, '')
		.replace(/[/?#].*$/, '')
		.replace(/^@+/, '');
}

/** The address of an Instagram profile, from its handle or URL. */
export function instagramLink(value: string): string {
	const handle = instagramHandle(value);
	return handle ? `https://www.instagram.com/${handle}/` : '';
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
