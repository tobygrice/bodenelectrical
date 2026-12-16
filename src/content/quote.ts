/*
 * The "Free quote" form, on the landing once the lights are on.
 * Change the words between the `backticks`; leave everything else as it is.
 * The requests aren't emailed on yet: see "Email" in the main README.md.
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

	/** If it was filled in so fast it might have been done by a machine (by a browser's autofill, say). */
	confirm: `Please check the details, then press Confirm to send.`,
	confirmButton: `Confirm`,

	/** While it's checking it's a person sending it (it's how spam's kept out), if that takes a while. */
	checking: `Checking your browser…`,

	/** If something goes wrong. The phone number and a link to email are added on the end of each. */
	failed: `Sorry, that didn't send. Please try again in a minute, or call us on`,
	/** ...if that check didn't finish. */
	unchecked: `We couldn't check your browser, so nothing was sent. Please try again, or call us on`,
	/** ...if it might have sent, or might not: the connection dropped partway, say. */
	uncertain: `We couldn't confirm that it sent. Before sending it again, please call us on`,
	/** ...on the live site, until sending's set up. */
	unavailable: `Online quotes aren't connected in this demo. For a quote, call us on`,

	/**
	 * Short, for buttons and links elsewhere that go to the form: the
	 * switchboard's breaker, and on computers the button in the bottom right
	 * corner of the screen.
	 */
	link: `Free quote`,

	/** Shorter still: on phones, the button beside "Call" at the bottom of the screen. */
	button: `Quote`
};
