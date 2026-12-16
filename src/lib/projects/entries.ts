import type { ProjectEntry } from './define';

/** Every project.ts, but for folders starting with _, like _template. */
export const entries = import.meta.glob<ProjectEntry>(
	['/src/content/projects/*/project.ts', '!/src/content/projects/_*/**'],
	{ eager: true, import: 'default' }
);
