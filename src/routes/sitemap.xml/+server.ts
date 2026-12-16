/*
 * The list of the site's pages, for search engines (and for Google Search
 * Console, to submit). Built once, with the site, as a plain file.
 */
import { absolute, HOME } from '#lib/seo.ts';

export const prerender = true;

export function GET() {
	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
	<url><loc>${HOME}</loc></url>
	<url><loc>${absolute('/privacy')}</loc></url>
</urlset>
`;
	return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
