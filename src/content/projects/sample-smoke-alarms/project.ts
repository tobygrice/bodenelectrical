import { defineProject } from '#lib/projects/define.ts';

export default defineProject({
	title: `Smoke alarm upgrade`,
	date: `2024-09`,
	location: `Kensington`,

	description: `
		Old battery smoke alarms swapped for mains-powered ones, linked together, so an alarm in
		the kitchen sounds in the bedrooms too.

		Each one was tested once it was in, and the owners were shown how to test them themselves.
	`,

	photos: [
		{ file: `testing.jpg`, alt: `Two electricians testing, one taking notes` },
		{ file: `paperwork.jpg`, alt: `An electrician filling in the paperwork` }
	]
});
