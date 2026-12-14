/*
 * What goes in a project's project.ts file: see src/content/README.md.
 * Kept apart from index.ts, which loads them all, so the two don't import
 * each other.
 */

/** A photo of the job, from the project's own folder. */
export interface PhotoEntry {
	/** The photo's file name, exactly as it is in the folder (capitals too): `switchboard.jpg`. */
	file: string;
	/** What's in the photo, in a few words, for people who can't see it (and for Google). */
	alt: string;
}

export interface ProjectEntry {
	/** A few words: it's lettered under the picture on the shelf. */
	title: string;
	/**
	 * When the job was finished: the year and month, like `2025-03` (or just
	 * the year, `2025`). The newest projects go first.
	 */
	date: string;
	/** Where it was: a suburb, say. Optional; leave it out altogether if you like. */
	location?: string;
	/** What the job was. Leave a blank line between paragraphs. */
	description: string;
	/** At least one. The first is the one on the shelf, so a wide photo looks best there. */
	photos: [PhotoEntry, ...PhotoEntry[]];
}

/** Checks a project's details as you type them, in an editor like VS Code. */
export function defineProject(project: ProjectEntry): ProjectEntry {
	return project;
}
