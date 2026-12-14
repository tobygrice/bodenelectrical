/*
 * What a quote request needs, checked the same way in the browser (to say
 * what's missing straight away) and on the server (which can't trust the
 * browser). See src/routes/api/quote.
 */

/** How many photos can be sent with one request. */
export const MAX_PHOTOS = 6;

/**
 * The most the photos can add up to, in bytes. They're emailed on as
 * attachments, which grow by a third on the way, and email services and
 * inboxes turn big emails away. It's quicker to send from a phone, too. The
 * browser shrinks photos well under this first (see photos.ts).
 */
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

/**
 * Anything filled in faster than this (ms) is a bot: people take longer to
 * type their name.
 */
export const MIN_FILL_TIME = 3000;

/** The boxes, by their `name`s, in the order they're in on the form. */
export const FIELDS = ['name', 'phone', 'email', 'suburb', 'job'] as const;

export type FieldName = (typeof FIELDS)[number];

export type QuoteFields = Record<FieldName, string>;

/** What's wrong with each box, if anything. */
export type FieldProblems = Partial<Record<FieldName, string>>;

interface Rule {
	/** The longest it can be, in characters. */
	max: number;
	/** What to say if it's left empty. Without it, it's optional. */
	missing?: string;
	/** What's wrong with what's been put in it, if anything, beyond its length. */
	check?: (value: string) => string | undefined;
	/** Whether it can run over several lines. The rest are kept to one. */
	multiline?: boolean;
}

const RULES: Record<FieldName, Rule> = {
	name: { max: 120, missing: `Please tell us your name.` },
	phone: {
		max: 40,
		missing: `Please add a phone number, so we can call you back.`,
		check: (phone) =>
			phone.replace(/\D/g, '').length < 8 ? `That number looks too short. Please check it.` : undefined
	},
	email: {
		max: 200,
		check: (email) =>
			/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? undefined : `That email address doesn't look right.`
	},
	suburb: { max: 120, missing: `Which suburb is the job in?` },
	job: { max: 5000, missing: `Please tell us a little about the job.`, multiline: true }
};

/** Whether a box has to be filled in. */
export function isRequired(name: FieldName): boolean {
	return RULES[name].missing !== undefined;
}

/** The boxes' values, by their `name`s, tidied up. */
export function readFields(data: FormData): QuoteFields {
	const fields = {} as QuoteFields;
	for (const name of FIELDS) {
		const value = String(data.get(name) ?? '').trim();
		// A line break has no business in a one-line box (or the email's subject, made from them).
		fields[name] = RULES[name].multiline ? value : value.replace(/\s+/g, ' ');
	}
	return fields;
}

/** What's wrong with each box, in order, if anything. */
export function checkFields(fields: QuoteFields): FieldProblems {
	const problems: FieldProblems = {};
	for (const name of FIELDS) {
		const problem = checkField(name, fields[name]);
		if (problem) problems[name] = problem;
	}
	return problems;
}

function checkField(name: FieldName, value: string): string | undefined {
	const { max, missing, check } = RULES[name];
	if (!value) return missing;
	if (value.length > max) return `That's a bit long. Please keep it under ${max} characters.`;
	return check?.(value);
}

/** What's wrong with a set of photos, if anything. */
export function checkPhotos(photos: { size: number; type: string }[]): string | undefined {
	if (photos.length > MAX_PHOTOS) return `Up to ${MAX_PHOTOS} photos, please.`;
	if (photos.some((photo) => !photo.type.startsWith('image/'))) return `Only photos can be sent.`;
	const total = photos.reduce((sum, photo) => sum + photo.size, 0);
	if (total > MAX_PHOTO_BYTES) return `Those photos are too big to send together. Try fewer.`;
	return undefined;
}
