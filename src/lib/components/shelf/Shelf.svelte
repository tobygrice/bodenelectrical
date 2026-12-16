<!--
	The site menu: a little wooden shelf hung from the ceiling on two rods,
	with each page standing on it as a physical object. It fills the width
	it's given, and everything on it scales with that. Set `--shelf-rods: none`
	to fix it straight to the wall instead.
-->
<script lang="ts">
	import about from '#content/about.ts';
	import contact from '#content/contact.ts';
	import work from '#content/work.ts';
	import { SECTIONS } from '#lib/sections.ts';
	import Photo from './Photo.svelte';
	import Telephone from './Telephone.svelte';
	import Toolbox from './Toolbox.svelte';

	interface Props {
		/** The shelf itself, e.g. for casting its shadow. */
		element?: HTMLElement;
	}

	let { element = $bindable() }: Props = $props();

	/**
	 * Each object gets an equal slot, so the labels are evenly spaced; `width`
	 * is how much of its slot (%) the object fills, which sets its size. The
	 * outer two are close in width, so the gaps either side of the middle one
	 * nearly match, while the heights stay similar.
	 */
	const items = [
		{ section: SECTIONS.about, label: about.label, object: Photo, width: 64 },
		{ section: SECTIONS.work, label: work.label, object: Toolbox, width: 84 },
		// Down to the switchboard at the foot of the page, with the phone number and the rest.
		{ section: SECTIONS.contact, label: contact.label, object: Telephone, width: 72 }
	];
</script>

<nav class="shelf casts-shadow" aria-label="Main" bind:this={element}>
	<ul class="items">
		{#each items as item (item.section)}
			<li>
				<a href="#{item.section}" style:width="{item.width}%">
					<span class="object"><item.object /></span>
					<span class="label">{item.label}</span>
				</a>
			</li>
		{/each}
	</ul>
	<div class="plank" aria-hidden="true">
		<span class="rod" style:left="2.5%"></span>
		<span class="rod" style:right="2.5%"></span>
	</div>
</nav>

<style>
	.shelf {
		/* Sizes below are in cqi: hundredths of the shelf's own width. */
		container-type: inline-size;
		--plank: clamp(0.6rem, 2.8cqi, 0.85rem);
		--label-size: clamp(0.6rem, 3.2cqi, 0.8rem);
		--label-gap: 0.6rem;
	}

	/* The objects stand on the plank, in front of the rods. */
	.items {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: flex-end;
		margin: 0;
		padding: 0 4%;
		list-style: none;
	}

	li {
		flex: 1 1 0;
		display: flex;
		justify-content: center;
	}

	a {
		position: relative;
		display: block;
		color: #e8edf5;
		text-decoration: none;
		border-radius: 2px;
	}

	a:focus-visible {
		outline: 2px solid #29a8ef;
		outline-offset: 6px;
	}

	.object {
		display: block;
		transition: transform 0.25s cubic-bezier(0.3, 0.7, 0.4, 1.5);
	}

	a:focus-visible .object {
		transform: translateY(-5px);
	}

	/* Hand-lettered along the shelf's edge, under each object. */
	.label {
		position: absolute;
		top: calc(100% + var(--plank) + var(--label-gap));
		left: 50%;
		/* Balances the letter-spacing trailing the last letter. */
		padding-left: 0.2em;
		transform: translateX(-50%);
		white-space: nowrap;
		font: 600 var(--label-size) / 1.25 var(--font-display);
		font-stretch: 112%;
		letter-spacing: 0.2em;
		text-align: center;
		text-transform: uppercase;
		transition: color 0.2s;
	}

	a:focus-visible .label {
		color: #29a8ef;
	}

	/* Only where hovering is real: on touch screens a tap would leave it stuck on. */
	@media (hover: hover) {
		a:hover .object {
			transform: translateY(-5px);
		}

		a:hover .label {
			color: #29a8ef;
		}
	}

	.plank {
		position: relative;
		height: var(--plank);
		/* Room for the labels underneath, so whatever's below keeps clear of them. */
		margin-bottom: calc(var(--label-gap) + 1.25 * var(--label-size));
		border-radius: 1px;
		background:
			linear-gradient(#c08f60, #a0703f 30%, #6e4527 32%, #4a2d17),
			#6e4527;
	}

	/* Steel hanging rods, running up out of the top of the page. */
	.rod {
		display: var(--shelf-rods, block);
		position: absolute;
		bottom: calc(100% - 1px);
		width: 3px;
		height: 100vh;
		background: linear-gradient(90deg, #4f5358, #b9bec4 45%, #45494e);
	}

	/* The nut holding the plank up. */
	.rod::after {
		content: '';
		position: absolute;
		bottom: 0;
		left: -3px;
		width: 9px;
		height: 4px;
		border-radius: 1px;
		background: linear-gradient(#a6abb1, #54585d);
	}

	@media (prefers-reduced-motion: reduce) {
		.object {
			transition: none;
		}
	}
</style>
