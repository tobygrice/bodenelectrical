/*
 * A blank project to copy. This folder's left off the site, because its name
 * starts with _. See src/content/README.md for the steps.
 */
import { defineProject } from '#lib/projects/define.ts';

export default defineProject({
	title: `Name of the job`,
	date: `2026-01`,
	location: `Suburb`,

	description: `
		What the job was, in a sentence or two.

		Leave a blank line to start a new paragraph.
	`,

	photos: [
		{ file: `first-photo.jpg`, alt: `What's in the first photo` },
		{ file: `second-photo.jpg`, alt: `What's in the second photo` }
	]
});
