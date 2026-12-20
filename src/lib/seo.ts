/*
 * What search engines and link previews are told about the site, beyond
 * what's on the page: the business's details (src/content/site.ts) in the
 * forms they read. See components/Seo.svelte, and the robots.txt and
 * sitemap.xml routes.
 *
 * The pictures they're pointed to are in static/, not imported into the
 * build: everything the build makes goes under /_app, which is marked
 * noindex (on Cloudflare: see the _headers in .cloudflare/output after a build),
 * and Google won't take a logo it can't index.
 */
import { asset } from '$app/paths';
import site from '#content/site.ts';
import { instagramLink, internationalPhone } from '#lib/format.ts';

/** The home page, at the site's own address: the real one, wherever else it's served from. */
export const HOME = `https://${site.website}/`;

/** A path on the site as a full address. */
export function absolute(path: string): string {
	return new URL(path, HOME).href;
}

/** The picture that comes with links to the site: the landing, lit, as rendered at that size. */
export const PREVIEW = {
	url: absolute(asset('link-preview.jpg')),
	width: 1200,
	height: 630,
	alt: `The ${site.name} logo and phone number, beside the free quote form`
};

const BUSINESS = `${HOME}#business`;

const instagram = instagramLink(site.instagram);
const profiles = [...site.profiles, ...(instagram ? [instagram] : [])].filter(
	(url, i, all) => all.findIndex((other) => other.replace(/\/+$/, '') === url.replace(/\/+$/, '')) === i
);

/**
 * The business, in schema.org's terms (see
 * https://developers.google.com/search/docs/appearance/structured-data/local-business).
 */
export const STRUCTURED_DATA = {
	'@context': 'https://schema.org',
	'@graph': [
		{
			'@type': 'Electrician',
			'@id': BUSINESS,
			name: site.name,
			description: site.description,
			url: HOME,
			telephone: internationalPhone(site.phone),
			email: site.email,
			logo: absolute(asset('favicon.svg')),
			image: PREVIEW.url,
			// No street address: it comes to you, anywhere around Adelaide.
			address: {
				'@type': 'PostalAddress',
				addressLocality: site.city,
				addressRegion: 'SA',
				addressCountry: 'AU'
			},
			areaServed: {
				'@type': 'City',
				name: site.city,
				sameAs: `https://en.wikipedia.org/wiki/${encodeURIComponent(site.city)}`
			},
			openingHoursSpecification: {
				'@type': 'OpeningHoursSpecification',
				dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
				opens: site.opens,
				closes: site.closes
			},
			identifier: [
				{ '@type': 'PropertyValue', propertyID: "Electrical contractor's licence", value: site.licence },
				{ '@type': 'PropertyValue', propertyID: 'ABN', value: site.abn }
			],
			sameAs: profiles
		},
		{
			'@type': 'WebSite',
			'@id': `${HOME}#website`,
			name: site.name,
			url: HOME,
			publisher: { '@id': BUSINESS }
		}
	]
};

/** Data as the script tag search engines read it from, safe to put in the page as it is. */
export function jsonLd(data: unknown): string {
	// With every `<` escaped, nothing in it can end the script early.
	return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}
