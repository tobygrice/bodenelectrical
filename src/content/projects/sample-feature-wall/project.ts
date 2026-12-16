import { defineProject } from '#lib/projects/define.ts';

export default defineProject({
	title: `Feature wall LED lighting`,
	date: `2025-03`,
	location: `Henley Beach`,

	description: `
		A curved feature wall in a new extension, lit from below with LED strip set into an
		aluminium channel so no dots show.

		It's on a dimmer by the door, with a sensor that brings it up softly at night for anyone
		walking through.
	`,

	photos: [
		{ file: `led-strip.jpg`, alt: `LED strip glowing along the edge of a curved white wall` },
		{ file: `games-room.jpg`, alt: `The room the feature wall opens onto, lit red and blue` }
	]
});
