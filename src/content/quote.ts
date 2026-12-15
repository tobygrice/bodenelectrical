/*
 * The "Free quote" form, on the landing once the lights are on.
 * Change the words between the `backticks`; leave everything else as it is.
 * The requests are emailed to the address in site.ts.
 */
export default {
	/** On the label plate at the top of the form. */
	heading: `Free quote`,

	/** The line under it. The phone number's added on the end. */
	intro: `Tell us about the job and send a few photos, or call`,

	/** The labels over each box. */
	name: `Name`,
	phone: `Phone`,
	email: `Email`,
	suburb: `Suburb`,
	job: `What's the job?`,
	/** Shown faintly in the box until something's typed. */
	jobHint: `A few words is plenty: what needs doing, and anything we should know.`,
	photos: `Add photos`,

	/** The button that sends it. */
	send: `Send`,

	/** Once it's sent. */
	thanksHeading: `Thanks, we've got it`,
	thanks: `We'll be in touch soon. If it's urgent, give us a call on`,

	/** If it didn't send. The phone number's added on the end. */
	failed: `Sorry, that didn't send. Please try again in a minute, or call us on`,

	/**
	 * Only for browsers with JavaScript turned off, which can't send the form
	 * (it's how spam's kept out). The phone number's added on the end.
	 */
	needsScript: `Sending this needs JavaScript turned on. Or call us on`,

	/**
	 * Short, for buttons and links elsewhere that go to the form: the
	 * switchboard's breaker, and on computers the button in the bottom right
	 * corner of the screen.
	 */
	link: `Free quote`,

	/** Shorter still: on phones, the button beside "Call" at the bottom of the screen. */
	button: `Quote`
};
