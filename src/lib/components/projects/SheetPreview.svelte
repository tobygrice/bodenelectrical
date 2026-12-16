<!--
	The job sheet on its clipboard, as it looks from across the room: its
	heading, and a few of the jobs on it (the first few, or the last few),
	too small to read from there but looking the part. As wide as the box
	it's in (cqi, in here, is hundredths of that), and its own shape, unless
	the box is stretched.
-->
<script module lang="ts">
	/** Which of the jobs can be made out on it: the first few, or the last few. */
	export type Seen = 'first' | 'last';
</script>

<script lang="ts">
	import type { Project } from '#lib/projects/index.ts';
	import Clipboard from './props/Clipboard.svelte';

	interface Props {
		projects: Project[];
		seen?: Seen;
		/** What's written on the sheet, to fade (see JobList.svelte). */
		writing?: HTMLElement;
	}

	let { projects, seen = 'first', writing = $bindable() }: Props = $props();

	/** How many of them can be made out on it. */
	const SEEN = 6;

	/** Where on the whole list they start (so they're numbered as they are on it). */
	const start = $derived(seen === 'last' ? Math.max(projects.length - SEEN, 0) : 0);
	const shown = $derived(projects.slice(start, start + SEEN));
	/** How many figures the biggest number has. */
	const figures = $derived(String(start + shown.length).length);
</script>

<Clipboard as="span">
	<span class="sheet" class:last={seen === 'last'} class:tens={figures > 1} style:--figures={figures} bind:this={writing}>
		<span class="heading">Job sheet</span>
		<span class="rows">
			{#each shown as project, i (project.id)}
				<span class="row">
					<span class="no">{start + i + 1}</span>
					<span class="job">{project.title}</span>
				</span>
			{/each}
		</span>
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

	/*
	 * Under the heading, as tall as they are, or as there's room for. Short
	 * of room, the first few go off the bottom of the sheet; the last few,
	 * off the top of it, so the last one's always there at the bottom.
	 */
	.rows {
		min-height: 0;
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}

	.last .rows {
		justify-content: flex-end;
	}

	.row {
		flex: none;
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

	/* Room for every figure in the biggest number, lined up on the right. */
	.tens .no {
		width: calc(var(--figures) * 1ch);
		text-align: right;
	}

	.job {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
	}
</style>
