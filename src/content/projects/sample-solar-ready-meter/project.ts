import { defineProject } from '#lib/projects/define.ts';

export default defineProject({
	title: `Solar-ready meter box`,
	date: `2024-03`,
	location: `Morphettville`,

	description: `
		A new meter box ahead of solar panels going on the roof, with room for the inverter's
		isolators and a meter that can measure power going both ways.

		We arranged the meter swap with the network, so the solar installers could start the
		following week.
	`,

	photos: [
		{ file: `meter-box.jpg`, alt: `An electrician working on a wall-mounted meter box` },
		{ file: `testing.jpg`, alt: `Two electricians testing the new meter, one taking notes` }
	]
});
