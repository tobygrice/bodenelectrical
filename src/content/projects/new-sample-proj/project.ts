import { defineProject } from '#lib/projects/define.ts';

export default defineProject({
	title: `Switchboard upgrade`,
	date: `2026-02`,
	location: `Norwood`,

	description: `
		A café's switchboard had run out of room after years of new equipment being added. We
		fitted a larger board with safety switches on every circuit and room to grow.

		Each circuit is clearly labelled, so the staff know exactly which breaker runs the coffee
		machine. The work was done before opening, so the café didn't lose a day of trade.
	`,

	photos: [
		{ file: `new-breakers.jpg`, alt: `A row of new circuit breakers in a switchboard` },
		{ file: `labelled-circuits.jpg`, alt: `Two rows of breakers with every circuit labelled` },
		{ file: `enclosure.jpg`, alt: `The closed switchboard enclosure with its warning sign` }
	]
});
