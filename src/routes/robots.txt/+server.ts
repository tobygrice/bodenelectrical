/*
 * Tells search engines they're welcome everywhere, and where the list of
 * pages is. Built once, with the site, as a plain file.
 */
import { absolute } from '#lib/seo.ts';

export const prerender = true;

export function GET() {
	const text = `User-agent: *\nDisallow:\n\nSitemap: ${absolute('/sitemap.xml')}\n`;
	return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
