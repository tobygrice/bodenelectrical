<!--
	Phones only: a slim bar along the bottom of the window, to call, or to go
	to the quote form and start typing. It's there all the time, but for while
	the same two buttons on the landing (marked `data-landing-calls`, in
	CallToAction.svelte) are on screen. The floor leaves room for it at the
	foot of the page (see Floor.svelte).
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import quote from '$content/quote';
	import site from '$content/site';
	import { telLink } from '$lib/format';
	import { QUOTE_ID, goToQuote } from '$lib/quote/navigate';

	let shown = $state(false);

	onMount(() => {
		const landing = document.querySelector('[data-landing-calls]');
		if (!landing) {
			shown = true;
			return;
		}
		const observer = new IntersectionObserver(([entry]) => {
			shown = !entry.isIntersecting;
		});
		observer.observe(landing);
		return () => observer.disconnect();
	});

	/** Straight into the form's first box, ready to type. */
	function startQuote(event: MouseEvent) {
		event.preventDefault();
		goToQuote({ typing: true });
	}
</script>

<div class="bar" class:shown inert={!shown}>
	<a class="call" href={telLink(site.phone)}>
		<svg class="handset" viewBox="0 0 24 24" aria-hidden="true">
			<path
				d="M6.6 2.6 9.4 5.4a1.5 1.5 0 0 1 0 2.1L7.9 9a11.5 11.5 0 0 0 7.1 7.1l1.5-1.5a1.5 1.5 0 0 1 2.1 0l2.8 2.8a1.5 1.5 0 0 1 0 2.1l-1.6 1.6c-1 1-2.6 1.3-3.9.7A19 19 0 0 1 2.2 8.1c-.6-1.3-.3-2.9.7-3.9l1.6-1.6a1.5 1.5 0 0 1 2.1 0Z"
			/>
		</svg>
		Call
	</a>
	<a class="quote" href="#{QUOTE_ID}" onclick={startQuote}>{quote.link}</a>
</div>

<style>
	.bar {
		display: none;
	}

	@media (max-width: 48rem) and (orientation: portrait) {
		/*
		 * Over the light map and the grain, so it's crisp: it's not part of the
		 * room. Solid, without a backdrop blur, which Safari is apt to lose
		 * track of on something fixed to the window as its toolbar comes and goes.
		 */
		.bar {
			position: fixed;
			z-index: 4;
			left: 0;
			right: 0;
			bottom: 0;
			display: grid;
			grid-template-columns: 1fr 1fr;
			gap: 0.6rem;
			padding: 0.6rem var(--edge) calc(0.6rem + env(safe-area-inset-bottom, 0px));
			border-top: 1px solid rgb(255 255 255 / 0.08);
			background: rgb(4 10 28 / 0.97);
			transform: translateY(110%);
			visibility: hidden;
			transition:
				transform 0.3s cubic-bezier(0.2, 0.7, 0.3, 1),
				visibility 0s 0.3s;
		}

		.shown {
			transform: none;
			visibility: visible;
			transition: transform 0.3s cubic-bezier(0.2, 0.7, 0.3, 1);
		}
	}

	a {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.6em;
		height: 2.75rem;
		border-radius: 0.5rem;
		font: 600 0.8rem / 1 var(--font-display);
		font-stretch: 125%;
		letter-spacing: 0.12em;
		text-decoration: none;
		text-transform: uppercase;
	}

	a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 2px;
	}

	.call {
		background: #29a8ef;
		color: #00112e;
	}

	.quote {
		border: 2px solid #29a8ef;
		color: #fff;
	}

	.handset {
		width: 1.15em;
		height: 1.15em;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linejoin: round;
	}

	@media (prefers-reduced-motion: reduce) {
		.bar {
			transition: none;
		}
	}
</style>
