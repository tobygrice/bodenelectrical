<!--
	The foot of the page: the switchboard on the wall, then the skirting where
	the wall meets the floor, then the floor itself.
-->
<script lang="ts">
	import Floor from './Floor.svelte';
	import Switchboard from './Switchboard.svelte';

	interface Props {
		/** The menu shelf and the logo, which the work lights (mirrored in the floor) are arranged around. */
		over?: HTMLElement;
		twin?: HTMLElement;
	}

	let { over, twin }: Props = $props();
</script>

<footer>
	<Switchboard />
	<div class="skirting" aria-hidden="true"></div>
	<Floor {over} {twin} />
</footer>

<style>
	/*
	 * Its layering (the switches over their rail, say) kept to itself, under
	 * the buttons docked at the foot of the window on phones (see
	 * CallToAction.svelte).
	 */
	footer {
		isolation: isolate;
	}

	/*
	 * Painted timber, a shade lighter than the wall and with a little sheen:
	 * a lit, rounded top edge, then its flat face, down to a dark line where
	 * it meets the floor.
	 */
	.skirting {
		height: clamp(0.9rem, 2vh, 1.4rem);
		background: linear-gradient(
			rgb(190 205 240 / 0.45) 0 1px,
			#1d3878 1px 12%,
			#11296a 26%,
			#0c2259 34%,
			#0d235a 78%,
			#081a47 calc(100% - 1px),
			#01050d calc(100% - 1px)
		);
		box-shadow: 0 -2px 3px -1px rgb(0 0 0 / 0.35);
	}
</style>
