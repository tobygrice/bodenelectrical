# Boden Electrical

The website for Boden Electrical: one page, down a wall in a dark room. A
bulb hangs on its cord until the work lights come on, then the page scrolls
on past the free quote form, About us and the projects on their shelves, down
to the switchboard and the floor.

Built with [SvelteKit](https://svelte.dev/docs/kit) and hosted on
[Cloudflare Workers](https://workers.cloudflare.com).

## Changing the words and projects

Everything the business might want to change (its details, the words on the
page, the projects and their photos) lives in [`src/content`](src/content).
See [its README](src/content/README.md): no code needs touching.

## Developing

```sh
npm install
npm run dev     # the site, at the address it prints
npm run check   # type-check everything
npm run build   # what the live site runs
npm run preview # serves the build on Cloudflare's own runtime, at http://localhost:8787
```

It needs Node.js 22.19 or later (Cloudflare builds with the version in
`.node-version`).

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
| `src/lib/server`          | Checking quote requests over (photos, Turnstile, rate limit), sending email   |
| `src/lib/sections.ts`     | The ids of the page's sections, which links to them use                       |
| `src/lib/seo.ts`          | What search engines and link previews read: see below                         |
| `static`                  | Files served as they are: the favicon and the link-preview picture            |
| `wrangler.jsonc`          | The site's settings on Cloudflare: see below                                  |
| `_headers`                | Security headers for the page and its files: see "Security" below             |

### Hosting

The site runs on Cloudflare Workers, which builds and deploys it whenever
`main` is pushed to GitHub. The page and its files are served as they are,
without running any code; the Worker itself only answers the quote form. To
set it up:

1. In Cloudflare's dashboard, under **Workers & Pages**, create a Worker by
   importing the GitHub repository. Call it `bodenelectrical` (the `name` in
   `wrangler.jsonc`: Cloudflare won't deploy it under another).
2. Build command `npm run build`; deploy command `npx wrangler deploy` (the
   default).
3. It's then live at `bodenelectrical.<your-subdomain>.workers.dev`. For the
   real address, add `bodenelectrical.com.au` under the Worker's **Settings >
   Domains & Routes** (the domain has to be on the same Cloudflare account).
4. For visitor numbers, turn on **Web Analytics** for the domain once it's
   on Cloudflare. Cloudflare adds it to the page itself: there's no code for it.
5. Once the domain's on Cloudflare, under its **SSL/TLS > Edge Certificates**,
   turn on **Always Use HTTPS**, so `http://` addresses go to `https://`.
   Leave its HSTS setting off: the site sends that itself (see "Security"
   below).

The Worker's settings are in `wrangler.jsonc`, and each deploy applies them
over the dashboard's. Secrets (the email key, see below) are the exception:
they're set in the dashboard, never in a file. What the quote endpoint logs
(requests that didn't send, say) is under the Worker's **Observability**.

### Search engines

Everything they read that isn't on the page comes from `src/content/site.ts`:
the title and description, link-preview tags with a picture
(`static/link-preview.jpg`), and the business described in
[schema.org](https://schema.org) terms. It's all written in with
`src/lib/components/Seo.svelte`. `robots.txt` and `sitemap.xml` are built with
the page, from routes of the same names.

Everything points at the address in `site.ts` (`website`), even before the
site's live there. Until then, links to the site's `workers.dev` address come
without a picture. Once it's live, add it to
[Google Search Console](https://search.google.com/search-console) and submit
`sitemap.xml`.

### Email

Sending email isn't connected yet. Until it is, the quote form works in
development (the server prints what it would have sent) but tells customers
on the live site to call instead. The steps to connect it are at the top of
[`src/lib/server/mail.ts`](src/lib/server/mail.ts).

Before it is, set up [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/),
which checks requests come from people, not scripts: the steps are at the top
of [`src/lib/server/turnstile.ts`](src/lib/server/turnstile.ts). The live
form won't send without it. (Development uses Cloudflare's test keys, so it
works there without.) That needs JavaScript, so without it the form says to
call instead.

### Security

What the quote endpoint does with requests, before anything's emailed:

- **How often:** each sender (IP address) can post 5 times a minute. It's
  set in `wrangler.jsonc` (`ratelimits`); Cloudflare needs nothing else for it.
- **Who from:** Turnstile, as above. The hidden box and the time taken to fill
  the form in catch the laziest bots before that.
- **How big:** anything over 5 MB is turned away before it's read.
- **What's in it:** every box is checked again, whatever the browser said,
  and anything in it that can't be seen is taken out; photos are taken for
  what their contents show (JPEG, PNG, WebP or HEIC,
  nothing else) and renamed `photo-1.jpg` and so on.

The page's Content-Security-Policy (what it can load and run) is `csp` in
`vite.config.ts`. Anything new the page loads from another site has to be
added there, or browsers will block it. The other security headers are in
`_headers` for the page and its files, and in `src/hooks.server.ts` for what
the Worker answers: keep the two the same.
