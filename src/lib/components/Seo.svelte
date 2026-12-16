<!--
	What search engines and link previews read about the page, none of it on
	it: its title and description, its real address, the picture that comes
	with links to it, and the business, in schema.org's terms (see #lib/seo).
-->
<script lang="ts">
	import site from '#content/site.ts';
	import { HOME, PREVIEW, STRUCTURED_DATA, jsonLd } from '#lib/seo.ts';
</script>

<svelte:head>
	<title>{site.title}</title>
	<meta name="description" content={site.description} />
	<link rel="canonical" href={HOME} />

	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={site.name} />
	<meta property="og:locale" content="en_AU" />
	<meta property="og:url" content={HOME} />
	<meta property="og:title" content={site.title} />
	<meta property="og:description" content={site.description} />
	<meta property="og:image" content={PREVIEW.url} />
	<meta property="og:image:width" content={String(PREVIEW.width)} />
	<meta property="og:image:height" content={String(PREVIEW.height)} />
	<meta property="og:image:alt" content={PREVIEW.alt} />
	<meta name="twitter:card" content="summary_large_image" />

	{@html jsonLd(STRUCTURED_DATA)}
</svelte:head>
