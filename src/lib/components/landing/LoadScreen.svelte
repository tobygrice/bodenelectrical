<!--
	The dark, before there's anything to see by: it covers the page from the
	moment it opens until it's known whether the bulb's there to wait with,
	so nobody sees the room lit and then go dark. It's the colour of the
	room before the bulb comes on, so one turns into the other unseen. If it
	takes a while, a ring turns to show something's coming.

	Shown while `data-lights` is "waiting", which the script in app.html sets,
	and gives up on after a few seconds. So without JavaScript it never shows.
-->
<div class="load-screen" aria-hidden="true">
	<span class="ring"></span>
</div>

<style>
	/* Over everything, the lights and the film grain too (see +page.svelte). */
	.load-screen {
		position: fixed;
		z-index: 10;
		inset: 0;
		display: grid;
		place-items: center;
		background: rgb(5 6 9);
		opacity: 0;
		visibility: hidden;
		pointer-events: none;
		transition:
			opacity 0.3s ease-out,
			visibility 0s 0.3s;
	}

	:global(html[data-lights='waiting']) .load-screen {
		opacity: 1;
		visibility: visible;
		pointer-events: auto;
		transition: none;
	}

	/* Not straight away, or it'd only flicker past on a quick connection. */
	.ring {
		width: 2.25rem;
		aspect-ratio: 1;
		border: 2px solid rgb(255 227 194 / 0.15);
		border-top-color: rgb(255 227 194 / 0.8);
		border-radius: 50%;
		animation:
			appear 0.4s 0.5s ease-out backwards,
			turn 1.1s linear infinite;
	}

	@keyframes appear {
		from {
			opacity: 0;
		}
	}

	@keyframes turn {
		to {
			rotate: 1turn;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		/* Just there, not turning. */
		.ring {
			animation: appear 0.4s 0.5s ease-out backwards;
		}
	}
</style>
