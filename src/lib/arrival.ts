/** How the site was opened: by a link, a refresh, or Back or Forward from another site. Browser only. */
export function arrival(): NavigationTimingType | undefined {
	const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
	return entry?.type;
}
