import { defineProject } from '#lib/projects/define.ts';

export default defineProject({
	title: `Rental safety check`,
	date: `2026-05`,
	location: `Prospect`,

	description: `
		A safety check on a rental between tenants: smoke alarms, safety switches, the meter box
		and every power point and light tested and logged.

		Two worn power points and a faulty smoke alarm were replaced on the day, and the property
		manager had the report the same afternoon.
	`,

	photos: [
		{ file: `testing.jpg`, alt: `Two electricians testing the meter, one taking notes` },
		{ file: `meter-box.jpg`, alt: `An electrician working on a wall-mounted meter box` },
		{ file: `paperwork.jpg`, alt: `An electrician filling in the safety check report` }
	]
});
