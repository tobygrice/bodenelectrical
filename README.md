# Boden Electrical

The website for Boden Electrical: one page, down a wall in a dark room. A
bulb hangs on its cord until the work lights come on, then the page scrolls
on past the free quote form, About us and the projects on their shelves, down
to the switchboard and the floor.

Built with [SvelteKit](https://svelte.dev/docs/kit) and deployed on Vercel.

## Changing the words and projects

Everything the business might want to change (its details, the words on the
page, the projects and their photos) lives in [`src/content`](src/content).
See [its README](src/content/README.md): no code needs touching.

## Developing

```sh
npm install
npm run dev     # the site, at the address it prints
npm run check   # type-check everything
npm run build   # what the live site runs; `npm run preview` serves it
```

The page is built ahead of time (prerendered), so a mistake in
`src/content` stops the build with a message saying what's wrong, rather
than taking the live site down.

## How it's put together

| Where                     | What                                                                          |
| ------------------------- | ----------------------------------------------------------------------------- |
| `src/content`             | The words and projects (see above)                                            |
| `src/routes/+page.svelte` | The page, from the landing down to the floor                                  |
| `src/routes/api/quote`    | Where the quote form posts to: checks requests over and emails them on        |
| `src/lib/components`      | The pieces of the page, by where they are on it                               |
| `src/lib/pendant`         | The bulb's physics, the lights' simulation, and drawing them on canvases      |
| `src/lib/landing`         | Holding the page on the landing until the lights are on                       |
| `src/lib/quote`           | The quote form's rules (shared by the browser and the server), and its photos |
| `src/lib/projects`        | Loading the projects from `src/content/projects`, and checking them over      |
| `src/lib/server`          | Sending email                                                                 |
| `src/lib/sections.ts`     | The ids of the page's sections, which links to them use                       |
| `src/lib/seo.ts`          | What search engines and link previews read: see below                         |

### Search engines

Everything they read that isn't on the page comes from `src/content/site.ts`:
the title and description, link-preview tags with a picture
(`src/lib/assets/link-preview.jpg`), and the business described in
[schema.org](https://schema.org) terms. It's all written in with
`src/lib/components/Seo.svelte`. `robots.txt` and `sitemap.xml` are built with
the page, from routes of the same names.

Everything points at the address in `site.ts` (`website`), even before the
site's live there. Until then, links to the site's `vercel.app` address come
without a picture. Once it's live, add it to
[Google Search Console](https://search.google.com/search-console) and submit
`sitemap.xml`.

### Email

Sending email isn't connected yet. Until it is, the quote form works in
development (the server prints what it would have sent) but tells customers
on the live site to call instead. The steps to connect it are at the top of
[`src/lib/server/mail.ts`](src/lib/server/mail.ts).
