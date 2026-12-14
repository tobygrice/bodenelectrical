<!-- About us. The words are in src/content/about.ts. -->
<script lang="ts">
	import about from '$content/about';
	import { paragraphs } from '$lib/format';
	import { SECTIONS } from '$lib/sections';
	import Section from './Section.svelte';
</script>

<Section id={SECTIONS.about} eyebrow={about.label} heading={about.heading}>
	{#each paragraphs(about.text) as paragraph, i (i)}
		<p>{paragraph}</p>
	{/each}
</Section>
