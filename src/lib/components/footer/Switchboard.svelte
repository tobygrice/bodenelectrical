<!--
	The switchboard, on the wall above the skirting: everything about the
	business on an engraved plate (from src/content/site.ts), and the site's
	sections as circuit breakers, each labelled on the strip under it. Hover
	over one and its switch flips.
-->
<script lang="ts">
	import quote from '$content/quote';
	import site from '$content/site';
	import Logo from '$lib/components/Logo.svelte';
	import { telLink } from '$lib/format';
	import { QUOTE_ID } from '$lib/quote/navigate';

	/** The breakers, left to right. The main switch is two modules wide. */
	const circuits = [
		{ href: '#home', label: 'Back to top', rating: '63A', main: true },
		{ href: '#about', label: 'About us', rating: 'C16', main: false },
		{ href: '#our-work', label: 'Our work', rating: 'C16', main: false },
		{ href: `#${QUOTE_ID}`, label: quote.link, rating: 'C20', main: false },
		{ href: telLink(site.phone), label: 'Call us', rating: 'C20', main: false }
	];
</script>

<section class="wall" id="contact" aria-labelledby="contact-title">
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
					{#each circuits as circuit (circuit.href)}
						<li class:main={circuit.main}>
							<a href={circuit.href}>
								{#if circuit.main}
									<span class="main-label" aria-hidden="true">Main switch</span>
								{/if}
								<span class="breaker" aria-hidden="true">
									<span class="toggle"></span>
									<span class="rating">{circuit.rating}</span>
								</span>
								<span class="circuit">{circuit.label}</span>
							</a>
						</li>
					{/each}
					<!-- A safety switch, with its test button: just for show. -->
					<li class="spare" aria-hidden="true">
						<span class="breaker rcd">
							<span class="toggle"></span>
							<span class="test">T</span>
							<span class="rating">30mA</span>
						</span>
						<span class="circuit">Safety switch</span>
					</li>
				</ul>

				<svg class="warning" viewBox="0 0 40 36" aria-hidden="true">
					<path d="M20 2.5 37.5 33.5h-35Z" fill="#f7c600" stroke="#111" stroke-width="2.6" stroke-linejoin="round" />
					<path d="M22.5 10.5 14.5 22.5h6l-3 8.5 9-12.5h-6Z" fill="#111" />
				</svg>
			</nav>
		</div>
	</div>
</section>

<style>
	.wall {
		padding: clamp(4rem, 12vh, 8rem) var(--edge) clamp(3rem, 9vh, 5.5rem);
		background: var(--wall);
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

	dd {
		margin: 0;
		font: 600 0.95rem / 1.3 var(--font-display);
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

	/* The breakers, the label strip under them, and a warning sticker. */
	.circuits {
		--module: clamp(2.6rem, 6.8cqi, 3.1rem);
		position: relative;
		justify-self: center;
	}

	/*
	 * Each breaker has three rows, shared with the rest (subgrid): a label
	 * over it (just the main switch's), the breaker, and its label on the strip.
	 */
	.rail {
		position: relative;
		display: grid;
		grid-template-columns: calc(2 * var(--module)) repeat(4, var(--module)) calc(2 * var(--module));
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

	a {
		grid-row: 1 / -1;
		display: grid;
		grid-template-rows: subgrid;
		border-radius: 3px;
		color: #1b1e23;
		text-decoration: none;
	}

	a:focus-visible {
		outline: 2px solid #29a8ef;
		outline-offset: 3px;
	}

	/* Red traffolyte, as main switches have. */
	.main-label {
		grid-row: 1;
		justify-self: center;
		margin-bottom: 0.9rem;
		padding: 0.35em 0.6em;
		border-radius: 2px;
		background: linear-gradient(#d8392f, #a9261e);
		box-shadow: 0 1px 1px rgb(0 0 0 / 0.4);
		color: #fff;
		font: 700 0.55rem / 1 var(--font-display);
		font-stretch: 125%;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		white-space: nowrap;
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
		width: min(1.15rem, 42%);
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
		width: min(0.85rem, 32%);
		height: 18%;
		translate: -50%;
		border-radius: 2px;
		background: linear-gradient(#60656e, #2a2d33);
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 0.25),
			0 2px 2px rgb(0 0 0 / 0.5);
		transition: top 0.18s cubic-bezier(0.5, 0, 0.2, 1.4);
	}

	.main .breaker::before {
		width: min(2.4rem, 50%);
	}

	.main .toggle {
		width: min(2rem, 42%);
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

	/* The safety switch's test button, off to one side. */
	.rcd::before {
		left: 36%;
	}

	.rcd .toggle {
		left: 36%;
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

	/* Written on the strip, under each one. */
	.circuit {
		grid-row: 3;
		display: grid;
		place-items: center;
		margin-top: 0.8rem;
		padding: 0.5em 0.25em;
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

	.spare .circuit {
		color: #7a7f87;
	}

	.warning {
		position: absolute;
		top: -0.2rem;
		right: 0;
		width: 1.7rem;
		filter: drop-shadow(0 1px 1px rgb(0 0 0 / 0.35));
	}

	/* Too narrow for all of it: the safety switch goes. */
	@container (max-width: 26rem) {
		.rail {
			grid-template-columns: calc(2 * var(--module)) repeat(4, var(--module));
		}

		.spare {
			display: none;
		}
	}

	@media (hover: hover) {
		.details a:hover {
			background-size: 100% 1px;
		}

		/* Off it goes. */
		a:hover .toggle {
			top: 42%;
		}

		a:hover .circuit {
			color: #1661d8;
		}
	}

	a:focus-visible .circuit {
		color: #1661d8;
	}

	@media (prefers-reduced-motion: reduce) {
		.toggle {
			transition: none;
		}
	}
</style>
