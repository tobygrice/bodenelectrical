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

/** Filled in faster than this (ms), it might be a bot: people take longer to type their name. */
const MIN_FILL_TIME = 3000;

/**
 * Whether to ask if it's really meant to be sent: it was filled in all at
 * once (`elapsed`, ms), or something's in the box people can't see
 * (`website`). That could be a bot, but a browser's autofill can do both, so
 * it's not turned away: Turnstile's what keeps bots out.
 */
export function needsConfirmation(data: FormData): boolean {
	const fast = data.has('elapsed') && !(Number(data.get('elapsed')) >= MIN_FILL_TIME);
	return data.get('confirmed') !== 'yes' && (!!data.get('website') || fast);
}

/**
 * The form field the Turnstile check's answer goes in (see
 * #lib/quote/turnstile, and #lib/server/turnstile for checking it).
 */
export const TURNSTILE_FIELD = 'cf-turnstile-response';

/**
 * What the form's Turnstile check is called. The server only takes tokens
 * from a check by this name, so one from some other form won't do.
 */
export const TURNSTILE_ACTION = 'quote';

/**
 * An email address, plainly written: name@example.com. Stricter than email
 * itself, on purpose. Quotes, angle brackets, spaces and ? , ; : ( ) [ ] \
 * can turn one address into several, or into a link that does more than
 * reply to it (see the Reply-To and the link in #lib/server/quote-email).
 */
const EMAIL =
	/^[\w!#$%&'*+/=^`{|}~-]+(?:\.[\w!#$%&'*+/=^`{|}~-]+)*@(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+[a-z][a-z\d-]*[a-z\d]$/i;

/**
 * Characters that are there but can't be seen. Nobody types them, and they
 * can make a request look like it says something it doesn't: U+202E turns
 * text around, so "Bob [U+202E]gpj.exe" shows as "Bob exe.jpg"; zero-width
 * spaces split words up unseen; and tag characters can spell out a whole
 * hidden message. Controls, too (a null, a bell). Not tabs and line breaks,
 * though, nor the two joiners some emoji and languages need (U+200C, U+200D).
 */
const UNSEEN = /(?![\t\n\u200C\u200D])[\p{Cc}\p{Cf}]/gu;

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
			!/^[\d ()+-]+$/.test(phone)
				? `Just the number, please: digits, spaces and + ( ) - only.`
				: phone.replace(/\D/g, '').length < 8
					? `That number looks too short. Please check it.`
					: undefined
	},
	email: {
		max: 200,
		check: (email) => (EMAIL.test(email) ? undefined : `That email address doesn't look right.`)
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
		const value = String(data.get(name) ?? '')
			.replace(/\r\n?/g, '\n')
			.replace(UNSEEN, '')
			.trim();
		// A line break has no business in a one-line box.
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

/** What to say when the photos add up to more than MAX_PHOTO_BYTES. */
export const PHOTOS_TOO_BIG = `Those photos are too big to send together. Try fewer.`;

/**
 * What's wrong with a set of photos, if anything. (Only going by what they
 * say they are: the server looks at what they really are, too.)
 */
export function checkPhotos(photos: { size: number; type: string }[]): string | undefined {
	if (photos.length > MAX_PHOTOS) return `Up to ${MAX_PHOTOS} photos, please.`;
	if (photos.some((photo) => !photo.type.startsWith('image/'))) return `Only photos can be sent.`;
	const total = photos.reduce((sum, photo) => sum + photo.size, 0);
	if (total > MAX_PHOTO_BYTES) return PHOTOS_TOO_BIG;
	return undefined;
}
