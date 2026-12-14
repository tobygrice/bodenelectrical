<!--
	Our work: the projects, framed, on shelves along the wall. The heading's in
	src/content/work.ts, and the projects in src/content/projects.
-->
<script lang="ts">
	import work from '$content/work';
	import { projects } from '$lib/projects';
	import Shelving from '$lib/components/projects/Shelving.svelte';
	import Section from './Section.svelte';
</script>

<Section id="our-work" eyebrow="Our work" heading={work.heading}>
	{#snippet wide()}
		{#if projects.length}
			<Shelving {projects} />
		{/if}
	{/snippet}
</Section>
