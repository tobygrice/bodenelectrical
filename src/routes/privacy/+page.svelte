<!--
	What happens to the details people send, and to what's recorded when they
	visit. Linked to from the floor of the home page. Keep it true: see "Email"
	in README.md.
-->
<script lang="ts">
	import site from '#content/site.ts';
	import { telLink } from '#lib/format.ts';
	import { SECTIONS } from '#lib/sections.ts';
	import { absolute } from '#lib/seo.ts';
</script>

<svelte:head>
	<title>Privacy policy | {site.name}</title>
	<link rel="canonical" href={absolute('/privacy')} />
	<meta name="theme-color" content="#071a48" />
</svelte:head>

<main>
	<article>
		<a class="back" href="/#{SECTIONS.quote}">← {site.name}</a>
		<h1>Privacy policy</h1>
		<p class="updated">Last updated 16 December 2026</p>
		<p>
			This policy explains how {site.name} (ABN {site.abn}) handles personal information
			when you visit our website, ask for a quote or contact us by phone or email.
		</p>

		<h2>Enquiries and quotes</h2>
		<p>
			We ask for your name, phone number, suburb and a description of the job so we can
			contact you, check whether we service your area and understand the work involved.
			The online form needs these details to proceed. You can also
			<a href={telLink(site.phone)}>call {site.phone}</a> or
			<a href="mailto:{site.email}">email us</a> to discuss the job.
		</p>
		<p>
			Your email address and photos are optional on the form. You can attach up to six
			photos to help us assess the work. Your browser makes JPEG copies with generic
			filenames before uploading them. Please leave out faces, documents and other
			private details that we don’t need.
		</p>
		<p>
			If you go ahead with a job, we may also ask for the site address, access instructions
			and billing details. We use these to arrange visits, carry out the work, issue
			invoices and respond to follow-up questions.
		</p>

		<h2>Website visits and spam checks</h2>
		<p>
			Cloudflare hosts and protects our website. When you visit, it may record your IP
			address, browser type, the pages you request and the time of your visit. We use
			this information to keep the site working, investigate errors and limit spam.
		</p>
		<p>
			When you select a field in the quote form, Cloudflare Turnstile may check your IP
			address and browser information to distinguish people from automated requests.
			This check can start before you press Send. The form uploads your job details
			and any photos only when you submit it.
		</p>

		<h2>Who handles your information</h2>
		<p>
			We share relevant details with the people who respond to your enquiry or carry out
			the work. Our website hosting and email providers also process information, including
			any photos you send, to deliver these services. We may disclose information when
			required by law.
		</p>
		<p>
			Our providers may store or process information outside Australia. Cloudflare operates
			globally, including in the United States and the European Economic Area. For details,
			see <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare’s privacy policy</a>
			and its <a href="https://www.cloudflare.com/turnstile-privacy-policy/">Turnstile privacy addendum</a>.
		</p>

		<h2>Storage and retention</h2>
		<p>
			We keep enquiries, correspondence and attachments in our email and job records.
			We limit access to people who need the information for their work. How long we
			keep a record depends on whether we need it to answer an enquiry, complete a job,
			handle a warranty claim or meet legal record-keeping requirements. We delete or
			de-identify personal information when we no longer need it for those purposes.
		</p>

		<h2>Access, corrections and complaints</h2>
		<p>
			To ask for a copy of your information, correct a mistake, request deletion or
			make a privacy complaint, email <a href="mailto:{site.email}">{site.email}</a>
			or call <a href={telLink(site.phone)}>{site.phone}</a>. Include enough detail for
			us to find your enquiry and let us know how to reach you. We may need to confirm
			your identity before sharing or changing a record.
		</p>
		<p>
			We’ll look into your concern and explain the outcome. If you’re unhappy with
			our response or haven’t heard from us within 30 days, you can
			<a href="https://www.oaic.gov.au/privacy/privacy-complaints/lodge-a-privacy-complaint-with-us">check
				whether the Office of the Australian Information Commissioner can help</a>.
		</p>
	</article>
</main>

<style>
	main {
		box-sizing: border-box;
		min-height: 100vh;
		padding: clamp(2rem, 7vh, 6rem) var(--edge);
		background: linear-gradient(var(--wall), #08112a);
		color: #ccd6e8;
		font: 400 1rem / 1.65 var(--font-body);
		overflow-wrap: anywhere;
	}

	article {
		max-width: 40rem;
		margin: auto;
	}

	h1,
	h2,
	.back {
		font-family: var(--font-display);
		font-stretch: 115%;
	}

	h1,
	h2 {
		margin: 1.5em 0 0.5em;
		color: white;
		line-height: 1.2;
	}

	h1 {
		font-size: clamp(2rem, 6vw, 3rem);
	}

	.updated {
		color: #a7bddd;
		font-size: 0.9rem;
	}

	h2 {
		font-size: 1.35rem;
	}

	a {
		color: #76cdff;
		text-underline-offset: 0.2em;
	}

	.back {
		font-weight: 650;
		text-decoration: none;
	}

	a:hover {
		color: white;
	}
</style>
