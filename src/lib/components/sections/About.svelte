<!-- About us. The words are in src/content/about.ts. -->
<script lang="ts">
	import about from '#content/about.ts';
	import { paragraphs } from '#lib/format.ts';
	import { SECTIONS } from '#lib/sections.ts';
	import Section from './Section.svelte';
</script>

<Section id={SECTIONS.about} eyebrow={about.label} heading={about.heading}>
	{#each paragraphs(about.text) as paragraph, i (i)}
		<p>{paragraph}</p>
	{/each}
</Section>
