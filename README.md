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
npm test        # quote rules and photo handling
npm run build   # makes the Worker and static pages
npm run test:browser # smoke tests with local Chrome after building
npm run preview # serves the build on Cloudflare's own runtime, at http://localhost:4173
```

It needs Node.js 26.12 or later, or 24.22 or later in the 24 series (Cloudflare
builds with the version in `.node-version`).

The page is built ahead of time (prerendered), so a mistake in
`src/content` stops the build with a message saying what's wrong, rather
than taking the live site down.

For a clean check, use `npm ci` in a fresh checkout. The browser suite serves
the build on port 8795 and starts the development server on 5195. If that's
already running, use `TEST_DEV_URL=http://localhost:5173 npm run test:browser`.
The tests simulate verification and delivery. Use `git diff --check` to catch
whitespace errors.

The demo includes all sample projects. Before publishing, replace the examples,
confirm photo and branding permissions and the hosting and maintenance agreement,
and refresh `static/link-preview.jpg` whenever the phone number or offer changes.
The build writes browser software and font notices to `/third-party-notices.txt`.

## How it's put together

| Where                     | What                                                                          |
| ------------------------- | ----------------------------------------------------------------------------- |
| `src/content`             | The words and projects (see above)                                            |
| `src/routes/+page.svelte` | The home page, from the landing down to the floor                             |
| `src/routes/privacy`      | The privacy policy, linked to from the floor                                  |
| `src/routes/api/quote`    | Checks quote requests and hands them to the mail stub                         |
| `src/lib/components`      | The pieces of the page, by where they are on it                               |
| `src/lib/pendant`         | The bulb's physics, the lights' simulation, and drawing them on canvases      |
| `src/lib/landing`         | Holding the page on the landing until the lights are on                       |
| `src/lib/quote`           | The quote form's rules (shared by the browser and the server), and its photos |
| `src/lib/projects`        | Loading the projects from `src/content/projects`, and checking them over      |
| `src/lib/server`          | Checking quote requests over (photos, Turnstile, rate limit), sending email   |
| `src/lib/sections.ts`     | The ids of the page's sections, which links to them use                       |
| `src/lib/seo.ts`          | What search engines and link previews read: see below                         |
| `static`                  | Files served as they are: the favicon and the link-preview picture            |
| `cloudflare.config.ts`    | The site's settings on Cloudflare: see below                                  |
| `src/env.ts`              | The secrets the site's given from outside the code                            |
| `_headers`                | Security headers for the page and its files: see "Security" below             |

### Hosting

The target is Cloudflare Workers. The GitHub workflow checks the site without
deploying it. To deploy on pushes to `main`, configure Workers Builds separately.
Cloudflare serves the static pages and runs the Worker for the quote form.

1. In Cloudflare's dashboard, under **Workers & Pages**, create a Worker by
   importing the GitHub repository. Call it `bodenelectrical` (the `name` in
   `cloudflare.config.ts`: Cloudflare won't deploy it under another).
2. Build command `npm run build`; deploy command `npx cf deploy --prebuilt`,
   in place of the default, `npx wrangler deploy`, which can't deploy it. If
   other branches are built too, their command is `npx cf previews deploy`.
3. It's then live at `bodenelectrical.<your-subdomain>.workers.dev`. For the
   real address, add `bodenelectrical.com.au` under the Worker's **Settings >
   Domains & Routes** (the domain has to be on the same Cloudflare account).
4. For visitor numbers, turn on **Web Analytics** for the domain once it's
   on Cloudflare. Cloudflare adds it to the page itself: there's no code for it.
5. Once the domain's on Cloudflare, under its **SSL/TLS > Edge Certificates**,
   turn on **Always Use HTTPS**, so `http://` addresses go to `https://`.
   Leave its HSTS setting off: the site sends that itself (see "Security"
   below).

The Worker's settings are in `cloudflare.config.ts`, and each deploy applies them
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

Email delivery is **not connected**. The built demo keeps the form visible
and offers phone and email on Send without posting details when the site key
is missing. Development uses Turnstile test keys and a preview response.
Use fictional details. The application logs a reference and photo count for
that preview. Without JavaScript the page offers direct contact links only.

Before accepting enquiries, configure [Turnstile](src/lib/server/turnstile.ts)
and [email](src/lib/server/mail.ts). Test delivery to a controlled inbox with
and without photos. Only return a receipt after provider acceptance. Check
the [privacy policy](src/routes/privacy/+page.svelte) against actual job and
email records, the provider’s overseas handling, mailbox access, retention,
deletion and complaint procedures. Review Cloudflare analytics and logs too.

### Security

- The Worker counts roughly five submissions per minute per IP or IPv6 /64,
  separately at each Cloudflare location. A missing production binding stops
  submissions. A temporary limiter error is logged and allows processing to
  continue. Decide who monitors errors and usage before enabling paid delivery.
- Fast or restored submissions request confirmation. Turnstile verification
  and server field checks still apply.
- Up to six photos may total 4 MiB. The whole multipart request is capped at
  5 MiB, checked both against the stated length and as the Worker reads it.
- The browser redraws photos as JPEGs with neutral names. The Worker checks
  file signatures for JPEG, PNG, WebP or HEIC and renames attachments. It
  doesn't fully decode images or strip metadata from arbitrary uploads.
  Decide how to re-encode attachments before forwarding them to a real inbox.

The page's Content-Security-Policy (what it can load and run) is `csp` in
`vite.config.ts`. Anything new the page loads from another site has to be
added there, or browsers will block it. The other security headers are in
`_headers` for the page and its files, and in `src/hooks.server.ts` for what
the Worker answers: keep the two the same.
