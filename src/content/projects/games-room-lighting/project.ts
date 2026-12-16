import { defineProject } from '#lib/projects/define.ts';

export default defineProject({
	title: `Games room lighting`,
	date: `2026-10`,
	location: `Brighton`,

	description: `
		A spare room turned games room, wired for a big screen, a ceiling fan and colour-changing
		LED strip run behind the cornices and along the wall.

		Everything runs off one smart controller by the door, with the fan and the main lights on
		their own circuits so the room can be dimmed right down for movie nights.
	`,

	photos: [
		{ file: `games-room.jpg`, alt: `A dim games room lit red and blue by LED strip, with a ceiling fan` },
		{ file: `led-strip.jpg`, alt: `LED strip glowing along the edge of a curved white wall` }
	]
});
