import { defineProject } from '#lib/projects/define.ts';

export default defineProject({
	title: `Meter box upgrade`,
	date: `2026-07`,
	location: `Marion`,

	description: `
		The old meter box on this 1960s home was cracked, crowded and still had ceramic fuses.
		We replaced it with a new enclosure and a digital meter, ready for solar down the track.

		We booked the meter swap with the network so the power was only off for the morning,
		then tested every circuit and left the paperwork with the owners.
	`,

	photos: [
		{ file: `meter-box.jpg`, alt: `An electrician working on a wall-mounted meter box` },
		{ file: `testing.jpg`, alt: `Two electricians testing the new meter, one taking notes` },
		{ file: `paperwork.jpg`, alt: `An electrician filling in the compliance paperwork` }
	]
});
