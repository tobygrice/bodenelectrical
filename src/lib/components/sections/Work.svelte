<!--
	Our work: the projects, framed, on shelves along the wall. Its name and
	heading are in src/content/work.ts, and the projects in src/content/projects.
-->
<script lang="ts">
	import work from '#content/work.ts';
	import Shelving from '#lib/components/projects/Shelving.svelte';
	import { projects } from '#lib/projects/index.ts';
	import { SECTIONS } from '#lib/sections.ts';
	import Section from './Section.svelte';
</script>

<Section id={SECTIONS.work} eyebrow={work.label} heading={work.heading}>
	{#snippet wide()}
		{#if projects.length}
			<Shelving {projects} />
		{/if}
	{/snippet}
</Section>
