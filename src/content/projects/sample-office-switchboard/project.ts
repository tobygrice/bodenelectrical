import { defineProject } from '#lib/projects/define.ts';

export default defineProject({
	title: `Office switchboard upgrade`,
	date: `2024-06`,
	location: `Adelaide`,

	description: `
		A small office whose old switchboard kept tripping as more computers and a server cabinet
		were added. We fitted a bigger board with the server on a circuit of its own.

		The work was done over a weekend, so the office opened on Monday as usual.
	`,

	photos: [
		{ file: `enclosure.jpg`, alt: `The closed switchboard enclosure with its warning sign` },
		{ file: `new-breakers.jpg`, alt: `A row of new circuit breakers in a switchboard` },
		{ file: `labelled-circuits.jpg`, alt: `Two rows of breakers with every circuit labelled` }
	]
});
