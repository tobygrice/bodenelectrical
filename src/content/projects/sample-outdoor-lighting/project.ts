import { defineProject } from '#lib/projects/define.ts';

export default defineProject({
	title: `Outdoor entertaining lights`,
	date: `2024-11`,
	location: `Seacliff`,

	description: `
		A back verandah set up for summer nights, with weatherproof LED strip under the eaves, a
		ceiling fan and a couple of outdoor power points for the barbecue and speakers.

		Everything outside is on its own safety switch, and the lights are on a dimmer just inside
		the back door.
	`,

	photos: [
		{ file: `led-strip.jpg`, alt: `LED strip glowing along the edge of a curved white wall` },
		{ file: `games-room.jpg`, alt: `A room lit red and blue by LED strip, with a ceiling fan` }
	]
});
