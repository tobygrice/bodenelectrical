import { defineProject } from '#lib/projects/define.ts';

export default defineProject({
	title: `Switchboard and safety switch upgrade`,
	date: `2025-08`,
	location: `Unley`,

	description: `
		An older home with only one safety switch, covering the power points but not the lights.
		We upgraded the switchboard so every circuit has its own combined breaker and safety switch.

		Now a fault on one circuit only trips that circuit, and the owners can see at a glance
		which one it was.
	`,

	photos: [
		{ file: `labelled-circuits.jpg`, alt: `Two rows of breakers with every circuit labelled` },
		{ file: `new-breakers.jpg`, alt: `A row of new circuit breakers in a switchboard` },
		{ file: `enclosure.jpg`, alt: `The closed switchboard enclosure with its warning sign` }
	]
});
