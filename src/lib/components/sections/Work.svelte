<!--
	Our work: the projects, on warehouse racking. The words are in
	src/content/work.ts, and the projects in src/content/projects.
-->
<script lang="ts">
	import work from '$content/work';
	import { paragraphs } from '$lib/format';
	import { projects } from '$lib/projects';
	import Racking from '$lib/components/racking/Racking.svelte';
	import Section from './Section.svelte';
</script>

<Section id="our-work" eyebrow="Our work" heading={work.heading}>
	{#each paragraphs(work.text) as paragraph, i (i)}
		<p>{paragraph}</p>
	{/each}

	{#snippet wide()}
		{#if projects.length}
			<Racking {projects} />
		{/if}
	{/snippet}
</Section>
