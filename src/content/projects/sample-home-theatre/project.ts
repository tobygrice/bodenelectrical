import { defineProject } from '#lib/projects/define.ts';

export default defineProject({
	title: `Home theatre lighting`,
	date: `2025-11`,
	location: `Glenelg`,

	description: `
		A lounge room made over as a home theatre, with dimmable downlights, a quiet ceiling fan
		and LED strip run behind the cornices for a soft glow during films.

		The projector and sound gear got their own circuit and surge protection, and every light
		in the room is on one wall plate by the door.
	`,

	photos: [
		{ file: `games-room.jpg`, alt: `A dim room lit red and blue by LED strip, with a ceiling fan` },
		{ file: `led-strip.jpg`, alt: `LED strip glowing along the edge of a curved white wall` }
	]
});
