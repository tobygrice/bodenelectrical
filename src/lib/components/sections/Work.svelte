<!--
	Our work: the projects, on warehouse shelving. The heading's in
	src/content/work.ts, and the projects in src/content/projects.
-->
<script lang="ts">
	import work from '$content/work';
	import { projects } from '$lib/projects';
	import Racking from '$lib/components/racking/Racking.svelte';
	import Section from './Section.svelte';
</script>

<!-- The racking stands on the floor below: see Floor.svelte. -->
<Section id="our-work" eyebrow="Our work" heading={work.heading} grounded={projects.length > 0}>
	{#snippet wide()}
		{#if projects.length}
			<Racking {projects} />
		{/if}
	{/snippet}
</Section>
