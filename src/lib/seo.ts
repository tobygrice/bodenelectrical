/*
 * What search engines and link previews are told about the site, beyond
 * what's on the page: the business's details (src/content/site.ts) in the
 * forms they read. See components/Seo.svelte, and the robots.txt and
 * sitemap.xml routes.
 */
import site from '$content/site';
import favicon from '$lib/assets/favicon.svg?no-inline';
import picture from '$lib/assets/link-preview.jpg';
import { internationalPhone } from '$lib/format';

/** The home page, at the site's own address: the real one, wherever else it's served from. */
export const HOME = `https://${site.website}/`;

/** A path on the site (an imported file's, say) as a full address. */
export function absolute(path: string): string {
	return new URL(path, HOME).href;
}

/** The picture that comes with links to the site: the landing, lit, as rendered at that size. */
export const PREVIEW = {
	url: absolute(picture),
	width: 1200,
	height: 630,
	alt: `The ${site.name} logo and phone number, beside the free quote form`
};

const BUSINESS = `${HOME}#business`;

/**
 * The business, in schema.org's terms (see
 * https://developers.google.com/search/docs/appearance/structured-data/local-business).
 * Where it works and when are here rather than in src/content, as they have
 * to be in exactly these forms.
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
			logo: absolute(favicon),
			image: PREVIEW.url,
			// No street address: it comes to you, anywhere around Adelaide.
			address: {
				'@type': 'PostalAddress',
				addressLocality: 'Adelaide',
				addressRegion: 'SA',
				addressCountry: 'AU'
			},
			areaServed: {
				'@type': 'City',
				name: 'Adelaide',
				sameAs: 'https://en.wikipedia.org/wiki/Adelaide'
			},
			// Around the clock, every day.
			openingHoursSpecification: {
				'@type': 'OpeningHoursSpecification',
				dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
				opens: '00:00',
				closes: '23:59'
			},
			identifier: [
				{ '@type': 'PropertyValue', propertyID: "Electrical contractor's licence", value: site.licence },
				{ '@type': 'PropertyValue', propertyID: 'ABN', value: site.abn }
			],
			sameAs: site.profiles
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
