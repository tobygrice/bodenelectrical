/*
 * What a quote request needs, checked the same way in the browser (to say
 * what's missing straight away) and on the server (which can't trust the
 * browser). See src/routes/api/quote.
 */

/** How many photos can be sent with one request. */
export const MAX_PHOTOS = 6;

/**
 * The most the photos can add up to, in bytes. Vercel won't take more than
 * 4.5 MB in one request, so this leaves room for the rest of the form. The
 * browser shrinks photos well under this first (see photos.ts).
 */
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

/**
 * Anything filled in faster than this (ms) is a bot: people take longer to
 * type their name.
 */
export const MIN_FILL_TIME = 3000;

/** The longest each box can be, in characters. */
const LIMITS = { name: 120, phone: 40, email: 200, suburb: 120, job: 5000 } as const;

export interface QuoteFields {
	name: string;
	phone: string;
	/** Optional. */
	email: string;
	suburb: string;
	job: string;
}

export type FieldName = keyof QuoteFields;

/** What's wrong with each box, if anything. */
export type FieldProblems = Partial<Record<FieldName, string>>;

/** The order the boxes are in, for focusing the first one that's wrong. */
export const FIELDS: FieldName[] = ['name', 'phone', 'email', 'suburb', 'job'];

/** The boxes' values, by their `name`s, tidied up. */
export function readFields(data: FormData): QuoteFields {
	const read = (key: FieldName) => String(data.get(key) ?? '').trim();
	return {
		name: read('name'),
		phone: read('phone'),
		email: read('email'),
		suburb: read('suburb'),
		job: read('job')
	};
}

export function checkFields(fields: QuoteFields): FieldProblems {
	const problems: FieldProblems = {};
	if (!fields.name) problems.name = `Please tell us your name.`;

	const digits = fields.phone.replace(/\D/g, '');
	if (!fields.phone) problems.phone = `Please add a phone number, so we can call you back.`;
	else if (digits.length < 8) problems.phone = `That number looks too short. Please check it.`;

	if (fields.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) {
		problems.email = `That email address doesn't look right.`;
	}
	if (!fields.suburb) problems.suburb = `Which suburb is the job in?`;
	if (!fields.job) problems.job = `Please tell us a little about the job.`;

	for (const field of FIELDS) {
		if (!problems[field] && fields[field].length > LIMITS[field]) {
			problems[field] = `That's a bit long. Please keep it under ${LIMITS[field]} characters.`;
		}
	}
	return problems;
}

/** What's wrong with a set of photos, if anything. */
export function checkPhotos(photos: { size: number; type: string }[]): string | undefined {
	if (photos.length > MAX_PHOTOS) return `Up to ${MAX_PHOTOS} photos, please.`;
	if (photos.some((photo) => !photo.type.startsWith('image/'))) return `Only photos can be sent.`;
	const total = photos.reduce((sum, photo) => sum + photo.size, 0);
	if (total > MAX_PHOTO_BYTES) return `Those photos are too big to send together. Try fewer.`;
	return undefined;
}
