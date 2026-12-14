/*
 * Every project in src/content/projects, one per folder, newest first.
 * Nothing needs adding here for a new one: its folder's enough.
 */
import type { Picture } from '@sveltejs/enhanced-img';
import { formatMonth, paragraphs } from '$lib/format';
// (Project files import defineProject from ./define, never from here: this imports them.)
import type { ProjectEntry } from './define';

export interface Photo {
	/** In a few sizes and formats, for <enhanced:img>: browsers pick the one that suits. */
	picture: Picture;
	alt: string;
}

export interface Project {
	/** Its folder's name, which is unique. */
	id: string;
	title: string;
	/** `2025-03`, for sorting. */
	date: string;
	/** The date written out: "March 2025". */
	when: string;
	location?: string;
	paragraphs: string[];
	/** The first is the cover: the one on the shelf. */
	photos: [Photo, ...Photo[]];
}

/** Every project.ts, but for folders starting with _, like _template. */
const entries = import.meta.glob<ProjectEntry>(
	['/src/content/projects/*/project.ts', '!/src/content/projects/_*/**'],
	{ eager: true, import: 'default' }
);

/*
 * The photos beside them, each resized to fit a board on the shelf (640px
 * wide, at twice the detail) and to fill a screen (1280 and 1920), and
 * compressed. Photos are never stretched bigger than they were taken.
 */
const pictures = import.meta.glob<Picture>(
	[
		'/src/content/projects/*/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP,AVIF}',
		'!/src/content/projects/_*/**'
	],
	{ eager: true, import: 'default', query: '?enhanced&w=640;1280;1920' }
);

function load(path: string, entry: ProjectEntry | undefined): Project {
	const folder = path.slice(0, path.lastIndexOf('/'));
	const id = folder.slice(folder.lastIndexOf('/') + 1);
	// Mistakes stop the build with a message saying what's wrong and where.
	const mistake = (problem: string) =>
		new Error(`There's a problem with src/content/projects/${id}/project.ts: ${problem}`);

	if (!entry) throw mistake('it needs to start `export default defineProject({`.');
	if (!entry.title?.trim()) throw mistake('it needs a title.');
	if (!/^\d{4}(-(0[1-9]|1[0-2]))?$/.test(entry.date ?? '')) {
		throw mistake(`the date should be a year and month, like \`2025-03\`, not \`${entry.date}\`.`);
	}
	if (!entry.description?.trim()) throw mistake('it needs a description.');
	if (!entry.photos?.length) throw mistake('it needs at least one photo.');

	const photos = entry.photos.map(({ file, alt }) => {
		const picture = pictures[`${folder}/${file}`];
		if (!picture) {
			const near = Object.keys(pictures).find(
				(key) => key.toLowerCase() === `${folder}/${file}`.toLowerCase()
			);
			throw mistake(
				near
					? `the photo \`${file}\` is called \`${near.slice(folder.length + 1)}\` in the folder. The capitals have to match.`
					: `there's no photo called \`${file}\` in its folder. Check the spelling.`
			);
		}
		if (!alt?.trim()) throw mistake(`the photo \`${file}\` needs a few words (\`alt\`) saying what's in it.`);
		return { picture, alt: alt.trim() };
	});

	return {
		id,
		title: entry.title.trim(),
		date: entry.date,
		when: formatMonth(entry.date),
		location: entry.location?.trim() || undefined,
		paragraphs: paragraphs(entry.description),
		photos: photos as Project['photos']
	};
}

export const projects: Project[] = Object.entries(entries)
	.map(([path, entry]) => load(path, entry))
	.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
