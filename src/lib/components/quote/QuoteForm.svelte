<!--
	The free quote form: a panel on the wall with a label plate for a heading.
	The customer's details, what the job is, and photos of it, sent to
	/api/quote (see src/routes/api/quote) to be emailed on. The words are in
	src/content/quote.ts.

	It checks itself as it goes, shrinks the photos before sending them (see
	#lib/quote/photos), and checks it's a person sending it (see
	#lib/quote/turnstile). All that needs JavaScript, so until it's running
	there are just the phone number and email address instead.
-->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import quote from '#content/quote.ts';
	import site from '#content/site.ts';
	import { telLink } from '#lib/format.ts';
	import { shrink } from '#lib/quote/photos.ts';
	import {
		checkFields,
		checkPhotos,
		FIELDS,
		isRequired,
		MAX_PHOTOS,
		needsConfirmation,
		readFields,
		TURNSTILE_FIELD,
		type FieldName,
		type FieldProblems
	} from '#lib/quote/rules.ts';
	import { personCheck, verificationAvailable, type PersonCheck } from '#lib/quote/turnstile.ts';
	import { headingId, SECTIONS } from '#lib/sections.ts';

	const id = $props.id();

	/** How long (ms) sending can take: long enough for a full set of photos over a slow phone connection. */
	const SEND_PATIENCE = 120_000;

	/** What the server says back, if it's the server that answered (see src/routes/api/quote). */
	type Answer = { ok?: boolean; reference?: string; preview?: boolean } | null;

	interface Picked {
		file: File;
		/** For showing it, until it's removed or sent. */
		url: string;
	}

	let form = $state<HTMLFormElement>();
	let thanks = $state<HTMLElement>();
	let status = $state<'editing' | 'confirm' | 'checking' | 'sending' | 'sent' | 'failed' | 'preview'>('editing');
	const busy = $derived(status === 'checking' || status === 'sending');
	/** What to say went wrong, once it's `failed`. */
	let failure = $state('');
	/** The request, while it's being sent. */
	let request: AbortController | undefined;
	let destroyed = false;
	let problems = $state<FieldProblems>({});
	let photos = $state<Picked[]>([]);
	let photoProblem = $state<string>();
	/** How many photos are being shrunk. */
	let shrinking = $state(0);
	/** Whether the script's running (see above). */
	let enhanced = $state(false);
	/** When it was ready to fill in (see needsConfirmation). */
	let readyAt = 0;
	/** Where Turnstile goes, if it has to ask the person something. */
	let checkBox = $state<HTMLElement>();
	/** Whether it is asking, so it needs room. */
	let asking = $state(false);
	/** Turnstile, once someone's started on the form. */
	let check: PersonCheck | undefined;

	/** Each print leans a little differently, as if dropped on the panel. */
	const TILTS = [-2.2, 1.6, -0.8, 2.4, -1.6, 0.9];

	/** The one-line boxes: what's typed in each, and what a browser can fill it in with. */
	const INPUTS: Record<Exclude<FieldName, 'job'>, HTMLInputAttributes> = {
		name: { type: 'text', autocomplete: 'name' },
		phone: { type: 'tel', autocomplete: 'tel' },
		email: { type: 'email', autocomplete: 'email' },
		suburb: { type: 'text', autocomplete: 'address-level2' }
	};

	onMount(() => {
		enhanced = true;
		readyAt = Date.now();
		// The browser's already gone to it, if it was linked to, but it was shorter then.
		const align = requestAnimationFrame(() => {
			if (location.hash === `#${SECTIONS.quote}`) {
				document.getElementById(SECTIONS.quote)?.scrollIntoView({ behavior: 'instant' });
			}
		});
		return () => {
			cancelAnimationFrame(align);
			destroyed = true;
			request?.abort();
			for (const photo of photos) URL.revokeObjectURL(photo.url);
			check?.remove();
		};
	});

	/**
	 * Starts Turnstile checking it's a person filling the form in, once they
	 * start on it: it's usually done before they've finished typing.
	 */
	function startCheck() {
		if (verificationAvailable && !check && checkBox) check = personCheck(checkBox, () => (asking = true));
	}

	const fieldId = (name: FieldName) => `${id}-${name}`;
	const problemId = (name: FieldName) => `${id}-${name}-problem`;

	/** What every box has, whatever kind it is. */
	function field(name: FieldName) {
		return {
			id: fieldId(name),
			name,
			required: isRequired(name),
			disabled: busy,
			'aria-invalid': problems[name] ? ('true' as const) : undefined,
			'aria-describedby': problems[name] ? problemId(name) : undefined,
			oninput: () => recheck(name)
		};
	}

	/** Once a box has been marked wrong, it's checked again as it's changed. */
	function recheck(name: FieldName) {
		if (!problems[name] || !form) return;
		problems[name] = checkFields(readFields(new FormData(form)))[name];
	}

	async function addPhotos(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const files = [...(input.files ?? [])];
		// So picking the same photo again still counts as a change.
		input.value = '';
		const room = Math.max(MAX_PHOTOS - photos.length - shrinking, 0);
		photoProblem =
			files.length > room
				? `Up to ${MAX_PHOTOS} photos, so only the first ${room} ${room === 1 ? 'was' : 'were'} added.`
				: undefined;
		const taking = files.slice(0, room);
		// Their places kept from the start, so photos picked while these shrink can't take them.
		shrinking += taking.length;
		for (const file of taking) {
			try {
				const small = await shrink(file);
				if (destroyed) return;
				photos.push({ file: small, url: URL.createObjectURL(small) });
			} catch {
				photoProblem = `“${file.name}” couldn't be opened. Try a JPG or PNG instead.`;
			} finally {
				shrinking--;
			}
		}
	}

	async function removePhoto(index: number) {
		URL.revokeObjectURL(photos[index].url);
		photos.splice(index, 1);
		photoProblem = undefined;
		// Focus on to the next one along, or back to adding them.
		await tick();
		const buttons = form?.querySelectorAll<HTMLElement>('.remove');
		const next = buttons?.[Math.min(index, buttons.length - 1)];
		(next ?? form?.querySelector<HTMLElement>('input[type="file"]'))?.focus();
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (!form || busy || shrinking) return;
		const data = new FormData(form);
		problems = checkFields(readFields(data));
		const first = FIELDS.find((name) => problems[name]);
		if (first) {
			await tick();
			document.getElementById(fieldId(first))?.focus();
			return;
		}
		photoProblem = checkPhotos(photos.map((photo) => photo.file));
		if (photoProblem) return;
		if (!verificationAvailable) return fail(quote.unavailable);

		// The shrunk copies, not whatever was last picked.
		data.delete('photos');
		photos.forEach(({ file }, i) => data.append('photos', file, `photo-${i + 1}.jpg`));
		data.set('elapsed', String(Date.now() - readyAt));
		if (status === 'confirm') data.set('confirmed', 'yes');
		if (needsConfirmation(data)) {
			status = 'confirm';
			return;
		}
		// Confirmed, or empty. Anything in it was put there by the browser, so it's nobody's business here.
		data.delete('website');

		status = 'checking';
		let timer: ReturnType<typeof setTimeout> | undefined;
		try {
			startCheck();
			const token = await check?.token();
			if (destroyed) return;
			if (!token) return fail(quote.unchecked);
			data.set(TURNSTILE_FIELD, token);

			status = 'sending';
			request = new AbortController();
			timer = setTimeout(() => request?.abort(), SEND_PATIENCE);
			const response = await fetch(form.action, {
				method: 'POST',
				body: data,
				signal: request.signal,
				headers: { accept: 'application/json' }
			});
			const answer: Answer = await response.json().catch(() => null);
			if (response.status === 409) status = 'confirm';
			else if (!response.ok) fail(quote.failed);
			else if (answer?.preview) status = 'preview';
			// It's only sent if it comes with a receipt.
			else if (answer?.ok && answer.reference) status = 'sent';
			else fail(quote.uncertain);
		} catch {
			fail(quote.uncertain);
		} finally {
			clearTimeout(timer);
			request = undefined;
			// Its answer's been used: trying again takes a fresh one.
			check?.remove();
			check = undefined;
			asking = false;
		}
		if (status === 'sent' && !destroyed) {
			for (const photo of photos) URL.revokeObjectURL(photo.url);
			photos = [];
			await tick();
			thanks?.focus();
		}
	}

	function fail(message: string) {
		failure = message;
		status = 'failed';
	}
</script>

{#snippet phoneLink()}
	<a class="phone" href={telLink(site.phone)}>{site.phone}</a>
{/snippet}

{#snippet problem(name: FieldName)}
	{#if problems[name]}
		<p class="problem" id={problemId(name)}>{problems[name]}</p>
	{/if}
{/snippet}

<section class="panel" id={SECTIONS.quote} aria-labelledby={headingId(SECTIONS.quote)}>
	<div class="head">
		<h2 class="plate" id={headingId(SECTIONS.quote)} tabindex="-1">{quote.heading}</h2>
		{#if enhanced && status !== 'sent'}
			<p class="intro">{quote.intro} {@render phoneLink()}.</p>
		{/if}
	</div>

	{#if status === 'sent'}
		<div class="thanks" tabindex="-1" bind:this={thanks}>
			<svg class="tick" viewBox="0 0 24 24" aria-hidden="true">
				<circle cx="12" cy="12" r="10.5" />
				<polyline points="7,12.5 10.5,16 17,8.5" />
			</svg>
			<h3>{quote.thanksHeading}</h3>
			<p>{quote.thanks} {@render phoneLink()}.</p>
		</div>
	{:else if !enhanced}
		<p class="intro">For a quote, call {@render phoneLink()} or <a href="mailto:{site.email}">{site.email}</a>.</p>
	{:else}
		<form
			action="/api/quote"
			method="post"
			enctype="multipart/form-data"
			novalidate
			onsubmit={submit}
			onfocusin={startCheck}
			bind:this={form}
		>
			<div class="fields">
				{#each FIELDS as name (name)}
					<div class="field" class:wide={name === 'job'}>
						<label for={fieldId(name)}>
							{quote[name]}{#if !isRequired(name)}{' '}<span class="optional">(optional)</span>{/if}
						</label>
						{#if name === 'job'}
							<textarea {...field(name)} rows="3" placeholder={quote.jobHint}></textarea>
						{:else}
							<input {...field(name)} {...INPUTS[name]} />
						{/if}
						{@render problem(name)}
					</div>
				{/each}
			</div>

			{#if photos.length > 0 || shrinking > 0}
				<ul class="prints" aria-label="Photos to send">
					{#each photos as photo, i (photo.url)}
						<li class="print" style:--tilt="{TILTS[i % TILTS.length]}deg">
							<img src={photo.url} alt="Photo {i + 1}" />
							<button class="remove" disabled={busy} type="button" aria-label="Remove photo {i + 1}" onclick={() => removePhoto(i)}>
								<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 2l6 6M8 2 2 8" /></svg>
							</button>
						</li>
					{/each}
					{#each { length: shrinking } as _, i (i)}
						<li class="print loading" aria-label="Adding a photo"></li>
					{/each}
				</ul>
			{/if}

			{#if photoProblem}
				<p class="problem" role="alert">{photoProblem}</p>
			{/if}

			{#if status === 'failed'}
				<p class="failed" role="alert">
					{failure} {@render phoneLink()} or <a href="mailto:{site.email}">email us</a>.
				</p>
			{:else if status === 'confirm'}
				<p class="notice" role="status">{quote.confirm}</p>
			{:else if status === 'preview'}
				<!-- In development only, until email's connected. -->
				<p class="notice" role="status">Demo complete. No email was sent.</p>
			{:else if status === 'checking'}
				<p class="notice" role="status">
					{quote.checking} <button type="button" onclick={() => check?.remove()}>Cancel</button>
				</p>
			{/if}

			<div class="check" class:asking bind:this={checkBox}></div>

			<!-- For bots: hidden from people, who leave it empty (see needsConfirmation). -->
			<div class="trap" aria-hidden="true">
				<label>Leave this empty <input type="text" name="website" tabindex="-1" autocomplete="off" /></label>
			</div>

			<div class="actions">
				{#if photos.length + shrinking < MAX_PHOTOS}
					<label class="add">
						<svg class="camera" viewBox="0 0 24 24" aria-hidden="true">
							<path
								d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.4-2h5.8l1.4 2h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5Z"
							/>
							<circle cx="12" cy="12.75" r="3.25" />
						</svg>
						{quote.photos}
						<input
							class="visually-hidden"
							type="file"
							disabled={busy}
							name="photos"
							accept="image/*"
							multiple
							onchange={addPhotos}
						/>
					</label>
				{/if}
				<button class="send" type="submit" disabled={busy || shrinking > 0}>
					{busy ? 'Sending…' : status === 'confirm' ? quote.confirmButton : quote.send}
					<svg class="arrow" viewBox="0 0 16 12" aria-hidden="true">
						<path d="M1 6h13M9.5 1.5 14 6l-4.5 4.5" />
					</svg>
				</button>
			</div>
		</form>
	{/if}
</section>

<style>
	/*
	 * Like the project viewer's panel (see Viewer.svelte), mounted on the wall.
	 * Its spacing tightens up on short screens, so it fits on the landing
	 * beside the logo.
	 */
	.panel {
		container-type: inline-size;
		box-sizing: border-box;
		position: relative;
		padding: clamp(0.9rem, 2.8vh, 1.6rem) clamp(1.1rem, 2.2vw, 1.6rem);
		border: 1px solid rgb(255 255 255 / 0.08);
		border-radius: 0.75rem;
		background: linear-gradient(170deg, #0f1d44, #0a1430 45%, #08112a);
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 0.06),
			0 2px 3px rgb(0 0 0 / 0.35),
			0 30px 60px -28px rgb(0 0 0 / 0.85);
		color: #ccd6e8;
		font: 400 0.95rem / 1.5 var(--font-body);
		/* A user-select: none further up mustn't stop anyone typing. */
		user-select: text;
		-webkit-user-select: text;
		scroll-margin-top: var(--edge);
	}

	.head {
		margin-bottom: clamp(0.65rem, 1.9vh, 1.1rem);
	}

	/* An engraved label plate, screwed on: white letters cut through blue. */
	.plate {
		position: relative;
		display: inline-block;
		margin: 0 0 clamp(0.5rem, 1.4vh, 0.8rem);
		padding: 0.55em 2.1em 0.5em;
		border-radius: 3px;
		background: linear-gradient(#3b88f7, #2566dc);
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 0.35),
			inset 0 -1px 0 rgb(0 0 0 / 0.25),
			0 1px 2px rgb(0 0 0 / 0.55);
		color: #fff;
		font: 700 0.85rem / 1 var(--font-display);
		font-stretch: 125%;
		letter-spacing: 0.26em;
		text-transform: uppercase;
		text-shadow: 0 -1px 0 rgb(0 0 0 / 0.25);
	}

	.plate::before,
	.plate::after {
		content: '';
		position: absolute;
		top: 50%;
		width: 5px;
		height: 5px;
		border-radius: 50%;
		translate: 0 -50%;
		background: radial-gradient(circle at 35% 35%, #f2f4f7, #8a9099 60%, #4d5259);
	}

	.plate::before {
		left: 0.7em;
	}

	.plate::after {
		right: 0.7em;
	}

	.plate:focus {
		outline: none;
	}

	.intro {
		margin: 0;
		color: #b0c5eb;
		font-size: 0.9rem;
		text-wrap: pretty;
	}

	.phone {
		border-radius: 2px;
		color: #eef2f8;
		font-weight: 600;
		text-decoration: none;
		white-space: nowrap;
		background: linear-gradient(#29a8ef, #29a8ef) left bottom / 0 1px no-repeat;
		transition: background-size 0.2s;
	}

	.fields {
		display: grid;
		gap: clamp(0.55rem, 1.45vh, 0.85rem) 0.75rem;
	}

	/*
	 * Side by side, wherever there's room: on the landing, always (its form
	 * is at least 24.5rem wide, padding and all: see Landing.svelte).
	 */
	@container (min-width: 20.5rem) {
		.fields {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}

		.wide {
			grid-column: 1 / -1;
		}
	}

	.field label {
		display: block;
		margin-bottom: clamp(0.3rem, 0.8vh, 0.45rem);
		color: #b0c5eb;
		font: 600 0.66rem / 1 var(--font-display);
		font-stretch: 125%;
		letter-spacing: 0.16em;
		text-transform: uppercase;
	}

	.optional {
		color: #a9bee3;
		letter-spacing: 0.08em;
		text-transform: none;
	}

	input:not([type='file']),
	textarea {
		box-sizing: border-box;
		display: block;
		width: 100%;
		margin: 0;
		padding: clamp(0.45rem, 1.1vh, 0.62rem) 0.75rem;
		border: 1px solid rgb(255 255 255 / 0.13);
		border-radius: 0.45rem;
		background: #050c20;
		box-shadow: inset 0 1px 2px rgb(0 0 0 / 0.45);
		color: #f2f5fa;
		/* 16px: iPhones zoom in on boxes with anything smaller. */
		font: 400 1rem / 1.35 var(--font-body);
		transition:
			border-color 0.15s,
			box-shadow 0.15s;
	}

	/* Three lines, or two on a short screen. (Drag it taller for more.) */
	textarea {
		height: clamp(3.6rem, 9.5vh, 5.4rem);
		min-height: 3.6rem;
		resize: vertical;
	}

	textarea::placeholder {
		color: #b3c6e6;
	}

	input:not([type='file']):focus,
	textarea:focus {
		outline: none;
		border-color: #29a8ef;
		box-shadow:
			inset 0 1px 2px rgb(0 0 0 / 0.45),
			0 0 0 3px rgb(41 168 239 / 0.25);
	}

	[aria-invalid='true'] {
		border-color: #ff7b6b;
	}

	.problem,
	.failed {
		margin: 0.4rem 0 0;
		color: #ffa093;
		font-size: 0.8rem;
		line-height: 1.4;
	}

	.failed {
		margin-top: 1rem;
	}

	/* The photos picked so far, as little prints. */
	.prints {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		margin: 1rem 0 0;
		padding: 0.2rem 0 0;
		list-style: none;
	}

	.print {
		position: relative;
		box-sizing: border-box;
		width: 4rem;
		aspect-ratio: 1;
		padding: 3px;
		border-radius: 2px;
		background: #f2efe8;
		box-shadow: 0 3px 6px -1px rgb(0 0 0 / 0.55);
		rotate: var(--tilt, 0deg);
	}

	.print img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.loading {
		background:
			linear-gradient(90deg, transparent, rgb(255 255 255 / 0.5), transparent) -4rem 0 / 4rem 100% no-repeat,
			#d9d5cc;
		animation: develop 1.1s linear infinite;
	}

	@keyframes develop {
		to {
			background-position: 4rem 0;
		}
	}

	.remove {
		position: absolute;
		top: -0.45rem;
		right: -0.45rem;
		display: grid;
		place-items: center;
		width: 1.6rem;
		height: 1.6rem;
		padding: 0;
		border: 1px solid rgb(255 255 255 / 0.3);
		border-radius: 50%;
		background: #0a1430;
		color: #fff;
		cursor: pointer;
	}

	.remove svg {
		width: 0.5rem;
		height: 0.5rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linecap: round;
	}

	.notice {
		margin: 0.65rem 0;
		color: #b6c8e7;
		font-size: 0.8rem;
		line-height: 1.4;
	}

	.intro a,
	.failed a,
	.notice button {
		color: #eef2f8;
		overflow-wrap: anywhere;
	}

	.notice button {
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		text-decoration: underline;
		cursor: pointer;
	}

	/* Turnstile, when it has to ask something: it takes the form's width. */
	.check.asking {
		margin-top: 1rem;
	}

	/* Off the page, so only bots find it. */
	.trap {
		position: absolute;
		left: -100vw;
		width: 1px;
		height: 1px;
		overflow: hidden;
	}

	.actions {
		display: flex;
		gap: 0.6rem;
		margin-top: clamp(0.7rem, 1.9vh, 1.1rem);
	}

	.add,
	.send {
		box-sizing: border-box;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.6em;
		min-height: clamp(2.75rem, 6.5vh, 3rem);
		margin: 0;
		border-radius: 0.5rem;
		font: 600 0.78rem / 1 var(--font-display);
		font-stretch: 125%;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		cursor: pointer;
		transition:
			background-color 0.2s,
			border-color 0.2s,
			color 0.2s;
	}

	.add {
		flex: none;
		padding: 0 1.1em;
		border: 1px dashed rgb(157 179 218 / 0.5);
		color: #cfdaf0;
		white-space: nowrap;
	}

	.add:has(input:focus-visible) {
		outline: 2px solid #29a8ef;
		outline-offset: 2px;
	}

	.camera {
		width: 1.35em;
		height: 1.35em;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
		stroke-linejoin: round;
	}

	.send {
		flex: 1;
		padding: 0 1.4em;
		border: 0;
		background: #29a8ef;
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 0.35),
			0 8px 16px -8px rgb(41 168 239 / 0.7);
		color: #00112e;
		font-weight: 700;
		letter-spacing: 0.18em;
	}

	.send:disabled {
		opacity: 0.7;
		cursor: progress;
	}

	.send:focus-visible,
	.remove:focus-visible,
	.phone:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 2px;
	}

	.arrow {
		width: 1.1em;
		height: 0.85em;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
		transition: transform 0.2s;
	}

	/* Narrow: the buttons one above the other. */
	@container (max-width: 19rem) {
		.actions {
			flex-direction: column;
		}

		.send {
			flex: none;
		}
	}

	.thanks {
		display: grid;
		justify-items: start;
		gap: 0.35rem;
		padding: 0.5rem 0 0.25rem;
		outline: none;
	}

	.thanks h3 {
		margin: 0.4rem 0 0;
		color: #f6f8fb;
		font: 700 1.35rem / 1.2 var(--font-display);
		font-stretch: 104%;
	}

	.thanks p {
		margin: 0;
	}

	.tick {
		width: 2.5rem;
		height: 2.5rem;
		fill: none;
		stroke: #29a8ef;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	@media (hover: hover) {
		.phone:hover {
			color: #fff;
			background-size: 100% 1px;
		}

		.add:hover {
			border-color: #29a8ef;
			color: #fff;
		}

		.send:hover:not(:disabled) {
			background: #4cb8f4;
		}

		.send:hover:not(:disabled) .arrow {
			transform: translateX(0.2em);
		}

		.remove:hover {
			background: #c0392b;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.loading {
			animation: none;
		}
	}
</style>
