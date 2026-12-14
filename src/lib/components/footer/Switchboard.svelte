<!--
	The switchboard, on the wall above the skirting: everything about the
	business on an engraved plate (from src/content/site.ts), and a rail of
	breakers beside it: the main switch (back to the top), the quote form and
	the phone, each labelled on the strip under it; hover over one and its
	switch flips. Then the safety switch, which isn't labelled with what it
	does, for people to find out: it trips the work lights out, and back on.
	In the dark, there's a torch to find it again by, on the mouse (see
	PendantLight.svelte); on a touch screen, with no mouse, it glows instead.
-->
<script lang="ts">
	import quote from '$content/quote';
	import site from '$content/site';
	import Logo from '$lib/components/Logo.svelte';
	import { telLink } from '$lib/format';
	import { mains } from '$lib/pendant/mains.svelte';
	import { QUOTE_ID, goToQuote } from '$lib/quote/navigate';

	/** Straight into the form's first box, ready to type. */
	function startQuote(event: MouseEvent) {
		event.preventDefault();
		goToQuote({ typing: true });
	}

	let wall = $state<HTMLElement>();
	let rcd = $state<HTMLElement>();
	/** Where the safety switch is on the wall, for its glow. */
	let glowAt = $state<{ x: number; y: number }>();

	/*
	 * The glow's part of the page, outside the enclosure (whose container
	 * keeps anything in it under the dark: see .glow), so it scrolls along
	 * with the switch as smoothly as the page does. It only needs placing
	 * again when the layout changes.
	 */
	$effect(() => {
		if (!wall || !rcd) return;
		const [on, of] = [wall, rcd];
		const place = () => {
			const w = on.getBoundingClientRect();
			const b = of.getBoundingClientRect();
			glowAt = { x: b.left + b.width / 2 - w.left, y: b.top + b.height / 2 - w.top };
		};
		place();
		const observer = new ResizeObserver(place);
		observer.observe(on);
		document.fonts?.ready.then(place);
		return () => observer.disconnect();
	});
</script>

{#snippet breaker(rating: string, main = false)}
	<span class="breaker" class:main aria-hidden="true">
		<span class="toggle"></span>
		<span class="rating">{rating}</span>
	</span>
{/snippet}

<section class="wall" id="contact" aria-labelledby="contact-title" bind:this={wall}>
	<h2 class="visually-hidden" id="contact-title">Contact</h2>

	<div class="enclosure">
		<div class="chassis">
			<!-- Black traffolyte, engraved through to the white underneath. -->
			<div class="plate">
				<div class="plate-logo">
					<Logo title={site.name} />
				</div>
				<dl class="details">
					<div class="row phone">
						<dt>Phone</dt>
						<dd><a href={telLink(site.phone)}>{site.phone}</a></dd>
					</div>
					<div class="row email">
						<dt>Email</dt>
						<dd><a href="mailto:{site.email}">{site.email}</a></dd>
					</div>
					<div class="row">
						<dt>Licence</dt>
						<dd>{site.licence}</dd>
					</div>
					<div class="row">
						<dt>ABN</dt>
						<dd>{site.abn}</dd>
					</div>
				</dl>
			</div>

			<nav class="circuits" aria-label="Site">
				<ul class="rail">
					<li>
						<a href="#home">
							<span class="tag" aria-hidden="true">Main switch</span>
							{@render breaker('63A', true)}
							<span class="circuit">Back to top</span>
						</a>
					</li>
					<li>
						<a href="#{QUOTE_ID}" onclick={startQuote}>
							{@render breaker('C20')}
							<span class="circuit">{quote.link}</span>
						</a>
					</li>
					<li>
						<a href={telLink(site.phone)}>
							{@render breaker('C20')}
							<span class="circuit">Call us</span>
						</a>
					</li>
					<li>
						<button
							type="button"
							aria-pressed={!mains.live}
							onclick={() => (mains.live = !mains.live)}
						>
							<span class="breaker rcd" aria-hidden="true" bind:this={rcd}>
								<span class="toggle"></span>
								<span class="test">T</span>
								<span class="rating">30mA</span>
							</span>
							<span class="circuit">Safety switch</span>
						</button>
					</li>
				</ul>

				<svg class="warning" viewBox="0 0 40 36" aria-hidden="true">
					<path d="M20 2.5 37.5 33.5h-35Z" fill="#f7c600" stroke="#111" stroke-width="2.6" stroke-linejoin="round" />
					<path d="M22.5 10.5 14.5 22.5h6l-3 8.5 9-12.5h-6Z" fill="#111" />
				</svg>
			</nav>
		</div>
	</div>

	{#if glowAt}
		<span
			class="glow"
			class:on={!mains.live}
			style:left="{glowAt.x}px"
			style:top="{glowAt.y}px"
			aria-hidden="true"
		></span>
	{/if}
</section>

<style>
	.wall {
		position: relative;
		padding: clamp(4rem, 12vh, 8rem) var(--edge) clamp(3rem, 9vh, 5.5rem);
		background: var(--wall);
	}

	/*
	 * With the lights out on a touch screen, the safety switch glows, so it
	 * can be found again (with a mouse, there's a torch instead: see
	 * PendantLight.svelte). Over the dark (the light map, z 1) and screened
	 * on, like the logo's glow, brighter as the room gets darker, and
	 * breathing gently. Not in the enclosure: its container would hold it
	 * under the dark.
	 */
	.glow {
		position: absolute;
		z-index: 2;
		width: 16rem;
		height: 16rem;
		translate: -50% -50%;
		pointer-events: none;
		mix-blend-mode: screen;
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.4s,
			visibility 0s 0.4s;
	}

	.glow::before {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: 50%;
		background: radial-gradient(
			closest-side,
			rgb(255 244 219 / 0.6),
			rgb(255 238 205 / 0.32) 22%,
			rgb(255 232 190 / 0.12) 50%,
			rgb(255 228 180 / 0.04) 75%,
			transparent
		);
		animation: breathe 2.8s ease-in-out infinite;
	}

	@keyframes breathe {
		50% {
			opacity: 0.65;
		}
	}

	@media (hover: none) {
		.glow.on {
			visibility: visible;
			opacity: calc(1 - var(--daylight, 1));
			transition: opacity 0.4s;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.glow::before {
			animation: none;
		}
	}

	/* Powder-coated steel, screwed to the wall at its corners. */
	.enclosure {
		container-type: inline-size;
		position: relative;
		box-sizing: border-box;
		max-width: 56rem;
		margin-inline: auto;
		padding: clamp(0.9rem, 2.4vw, 1.6rem);
		border-radius: 6px;
		background: linear-gradient(#c5cad1, #a9afb8);
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 0.55),
			inset 0 -2px 0 rgb(0 0 0 / 0.18),
			0 2px 3px rgb(0 0 0 / 0.5),
			0 30px 50px -22px rgb(0 0 0 / 0.85);
	}

	.enclosure::before {
		--screw: radial-gradient(circle, #eef0f3 0 1.5px, #7d838c 2px 3px, #565b62 3.5px, transparent 4px);
		content: '';
		position: absolute;
		inset: 0.3rem;
		background:
			var(--screw) left top / 9px 9px no-repeat,
			var(--screw) right top / 9px 9px no-repeat,
			var(--screw) left bottom / 9px 9px no-repeat,
			var(--screw) right bottom / 9px 9px no-repeat;
		pointer-events: none;
	}

	/* The inner panel, set back from the box's edge. */
	.chassis {
		display: grid;
		gap: clamp(1.25rem, 4cqi, 2.25rem);
		align-items: center;
		padding: clamp(0.9rem, 3cqi, 1.6rem);
		border-radius: 3px;
		background: linear-gradient(#d4d8dd, #bfc4cb);
		box-shadow:
			inset 0 0 0 1px rgb(0 0 0 / 0.16),
			inset 0 1px 0 rgb(255 255 255 / 0.6),
			0 0 0 3px rgb(255 255 255 / 0.12);
	}

	@container (min-width: 44rem) {
		.chassis {
			grid-template-columns: minmax(0, 1fr) auto;
		}
	}

	.plate {
		position: relative;
		padding: clamp(1.1rem, 3.5cqi, 1.6rem) clamp(1.2rem, 4cqi, 1.9rem);
		border-radius: 5px;
		background: linear-gradient(160deg, #26292e, #0e0f12 55%, #17191c);
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 0.1),
			0 1px 2px rgb(0 0 0 / 0.6),
			0 4px 10px rgb(0 0 0 / 0.25);
		color: #eef1f5;
	}

	/* Riveted on. */
	.plate::before {
		--rivet: radial-gradient(circle, #d9dde2 0 1.4px, #6f757d 2px, transparent 2.6px);
		content: '';
		position: absolute;
		inset: 0.4rem;
		background:
			var(--rivet) left top / 6px 6px no-repeat,
			var(--rivet) right top / 6px 6px no-repeat,
			var(--rivet) left bottom / 6px 6px no-repeat,
			var(--rivet) right bottom / 6px 6px no-repeat;
		pointer-events: none;
	}

	.plate-logo {
		width: min(100%, 15rem);
		margin-bottom: clamp(1rem, 3cqi, 1.4rem);
	}

	/* Each detail under its name: the phone and email on their own lines, then the numbers side by side. */
	.details {
		display: grid;
		grid-template-columns: auto auto;
		justify-content: start;
		gap: 0.85rem 2rem;
		margin: 0;
	}

	.row {
		display: grid;
		gap: 0.35rem;
	}

	.phone,
	.email {
		grid-column: 1 / -1;
	}

	dt {
		color: #8b94a2;
		font: 600 0.6rem / 1 var(--font-display);
		font-stretch: 125%;
		letter-spacing: 0.2em;
		text-transform: uppercase;
	}

	/* A touch smaller on the smallest phones, to keep the email and ABN on one line. */
	dd {
		margin: 0;
		font: 600 clamp(0.8rem, 4.3cqi, 0.95rem) / 1.3 var(--font-display);
		font-stretch: 104%;
		letter-spacing: 0.02em;
		overflow-wrap: anywhere;
	}

	.phone dd {
		font-size: 1.45rem;
		font-weight: 700;
		letter-spacing: 0.04em;
	}

	.details a {
		border-radius: 2px;
		color: #fff;
		text-decoration: none;
		background: linear-gradient(#29a8ef, #29a8ef) left bottom / 0 1px no-repeat;
		transition: background-size 0.2s;
	}

	.details a:focus-visible {
		outline: 2px solid #29a8ef;
		outline-offset: 3px;
	}

	/*
	 * The rail of breakers, eight modules wide: two modules to a breaker, so
	 * each has room for its label. Sized to fill the board on phones.
	 */
	.circuits {
		--module: clamp(2rem, (100cqi - 6rem) / 8, 3.1rem);
		position: relative;
		justify-self: center;
	}

	@container (min-width: 44rem) {
		.circuits {
			--module: clamp(2.6rem, 6.8cqi, 3.1rem);
		}
	}

	/*
	 * Each breaker has three rows, shared with the rest (subgrid): a tag over
	 * it (just the main switch's), the breaker, and its label on the strip.
	 */
	.rail {
		position: relative;
		display: grid;
		grid-template-columns: repeat(4, calc(2 * var(--module)));
		grid-template-rows: auto auto auto;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/*
	 * The cut-out in the panel the breakers stand in, with the DIN rail across
	 * it. Positioned in its grid area rather than placed in it, so the
	 * breakers can stand over it.
	 */
	.rail::before {
		content: '';
		position: absolute;
		grid-row: 2;
		grid-column: 1 / -1;
		inset: -0.45rem -0.55rem;
		border-radius: 3px;
		background:
			linear-gradient(#8e949c, #c3c8ce 40%, #70767e) 0 50% / 100% 14% no-repeat,
			linear-gradient(#17191d, #2b2f35);
		box-shadow: inset 0 2px 5px rgb(0 0 0 / 0.7);
	}

	/* The label strip: paper, under clear plastic. */
	.rail::after {
		content: '';
		position: absolute;
		grid-row: 3;
		grid-column: 1 / -1;
		inset: 0.8rem -0.55rem 0;
		border-radius: 2px;
		background: linear-gradient(#fbf9f3, #efebe0);
		box-shadow:
			inset 0 0 0 1px rgb(0 0 0 / 0.14),
			inset 0 1px 0 #fff;
	}

	li {
		position: relative;
		z-index: 1;
		grid-row: 1 / -1;
		display: grid;
		grid-template-rows: subgrid;
	}

	.rail a,
	.rail button {
		grid-row: 1 / -1;
		display: grid;
		grid-template-rows: subgrid;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 3px;
		background: none;
		color: #1b1e23;
		font: inherit;
		text-decoration: none;
		cursor: pointer;
	}

	a:focus-visible,
	button:focus-visible {
		outline: 2px solid #29a8ef;
		outline-offset: 3px;
	}

	/* Red traffolyte over the main switch, as they have (on two lines if it must, on phones). */
	.tag {
		grid-row: 1;
		align-self: end;
		justify-self: center;
		max-width: 100%;
		box-sizing: border-box;
		margin-bottom: 0.9rem;
		padding: 0.4em 0.6em;
		border-radius: 2px;
		background: linear-gradient(#d8392f, #a9261e);
		box-shadow: 0 1px 1px rgb(0 0 0 / 0.4);
		color: #fff;
		font: 700 0.55rem / 1.3 var(--font-display);
		font-stretch: 125%;
		letter-spacing: 0.14em;
		text-align: center;
		text-transform: uppercase;
	}

	/* Squeezed in a little on phones. */
	@container (max-width: 30rem) {
		.tag {
			padding-inline: 0.45em;
			font-size: 0.5rem;
			letter-spacing: 0.08em;
		}
	}

	/* White moulded plastic, with the switch in a slot across the middle. */
	.breaker {
		position: relative;
		grid-row: 2;
		display: block;
		height: calc(1.9 * var(--module));
		margin: 0 1px;
		border-radius: 3px 3px 2px 2px;
		background:
			linear-gradient(90deg, rgb(0 0 0 / 0.16), transparent 14% 86%, rgb(0 0 0 / 0.2)),
			linear-gradient(#fbfbfc, #eaecef 45%, #d9dce1);
		box-shadow:
			inset 0 1px 0 #fff,
			0 1px 2px rgb(0 0 0 / 0.5);
	}

	.breaker::before {
		content: '';
		position: absolute;
		top: 24%;
		left: 50%;
		width: min(2.4rem, 50%);
		height: 40%;
		translate: -50%;
		border-radius: 3px;
		background: linear-gradient(#15171a, #33363c);
		box-shadow: inset 0 2px 3px rgb(0 0 0 / 0.6);
	}

	/* Up, on. */
	.toggle {
		position: absolute;
		top: 26%;
		left: 50%;
		width: min(2rem, 42%);
		height: 18%;
		translate: -50%;
		border-radius: 2px;
		background: linear-gradient(#60656e, #2a2d33);
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 0.25),
			0 2px 2px rgb(0 0 0 / 0.5);
		transition: top 0.18s cubic-bezier(0.5, 0, 0.2, 1.4);
	}

	.main .toggle {
		background: linear-gradient(#e2473c, #a3241c);
	}

	.rating {
		position: absolute;
		bottom: 9%;
		left: 0;
		right: 0;
		color: #70767f;
		font: 700 0.5rem / 1 var(--font-display);
		text-align: center;
	}

	/* The safety switch: a narrower switch, off to one side of its test button. */
	.rcd::before {
		left: 38%;
		width: min(1.5rem, 34%);
	}

	.rcd .toggle {
		left: 38%;
		width: min(1.15rem, 26%);
	}

	.test {
		position: absolute;
		top: 30%;
		right: 14%;
		display: grid;
		place-items: center;
		width: 1rem;
		height: 1rem;
		border-radius: 50%;
		background: linear-gradient(#f0c419, #c99b00);
		box-shadow: 0 1px 1px rgb(0 0 0 / 0.4);
		color: #3a2c00;
		font: 800 0.5rem / 1 var(--font-display);
	}

	/* Tripped: down, and the lights out. */
	[aria-pressed='true'] .toggle {
		top: 42%;
	}

	/* Stuck on the panel, over the safety switch. */
	.warning {
		position: absolute;
		top: -0.2rem;
		right: 0.5rem;
		width: 1.7rem;
		filter: drop-shadow(0 1px 1px rgb(0 0 0 / 0.35));
	}

	/* Written on the strip, under each one. */
	.circuit {
		grid-row: 3;
		display: grid;
		place-items: center;
		margin-top: 0.8rem;
		padding: 0.55em 0.4em;
		color: #1b1e23;
		font: 600 0.62rem / 1.2 var(--font-display);
		font-stretch: 110%;
		letter-spacing: 0.05em;
		text-align: center;
		text-transform: uppercase;
		transition: color 0.2s;
	}

	li + li .circuit {
		border-left: 1px solid rgb(0 0 0 / 0.14);
	}

	@media (hover: hover) {
		.details a:hover {
			background-size: 100% 1px;
		}

		/* Off it goes (or, tripped, back on). */
		a:hover .toggle,
		button:hover .toggle {
			top: 42%;
		}

		button[aria-pressed='true']:hover .toggle {
			top: 26%;
		}

		a:hover .circuit,
		button:hover .circuit {
			color: #1661d8;
		}
	}

	a:focus-visible .circuit,
	button:focus-visible .circuit {
		color: #1661d8;
	}

	@media (prefers-reduced-motion: reduce) {
		.toggle {
			transition: none;
		}
	}
</style>
