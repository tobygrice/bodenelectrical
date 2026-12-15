<!--
	The job sheet on its clipboard, as it looks from across the room: its
	heading, and the first few jobs on it, too small to read from there but
	looking the part. As wide as the box it's in (cqi, in here, is
	hundredths of that), and its own shape, unless the box is stretched.
-->
<script lang="ts">
	import type { Project } from '$lib/projects';
	import Clipboard from './props/Clipboard.svelte';

	interface Props {
		projects: Project[];
		/** What's written on the sheet, to fade (see JobList.svelte). */
		writing?: HTMLElement;
	}

	let { projects, writing = $bindable() }: Props = $props();

	/** How many of them can be made out on it. */
	const SEEN = 6;
</script>

<Clipboard as="span">
	<span class="sheet" bind:this={writing}>
		<span class="heading">Job sheet</span>
		{#each projects.slice(0, SEEN) as project, i (project.id)}
			<span class="row">
				<span class="no">{i + 1}</span>
				<span class="job">{project.title}</span>
			</span>
		{/each}
	</span>
</Clipboard>

<style>
	.sheet {
		flex: 1 1 118cqi;
		min-height: 0;
		display: flex;
		flex-direction: column;
		overflow: hidden;
		padding: 6cqi 6cqi 0;
	}

	.heading {
		padding-bottom: 3cqi;
		border-bottom: 0.8cqi solid #2871ed;
		color: #2871ed;
		font: 800 7cqi / 1 var(--font-display);
		font-stretch: 125%;
		letter-spacing: 0.12em;
		text-align: center;
		text-transform: uppercase;
	}

	.row {
		display: flex;
		gap: 3cqi;
		padding: 4cqi 0 2.4cqi;
		border-bottom: 1px solid rgb(40 113 237 / 0.25);
		font: 500 6.2cqi / 1.2 var(--font-body);
		white-space: nowrap;
	}

	.no {
		flex: none;
		width: 4cqi;
		color: #8a93a3;
		font-variant-numeric: tabular-nums;
	}

	.job {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
	}
</style>
