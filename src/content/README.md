# Editing the website

Everything you'd want to change on the site lives in this folder. You don't
need to touch anything outside it.

| File or folder | What's in it                                                                |
| -------------- | --------------------------------------------------------------------------- |
| `site.ts`      | The business's details, the landing's words, and how it shows up in Google  |
| `quote.ts`     | The words on the free quote form                                            |
| `about.ts`     | The "About us" section                                                      |
| `work.ts`      | The name and heading of "Our work"                                          |
| `contact.ts`   | The name of "Contact", the switchboard at the foot of the page              |
| `projects/`    | The projects on the shelves, one folder each                                |

Each section's `label` is its name, wherever it's shown: on the menu shelf
at the top of the page, and over the section's heading.

The demo form does not deliver email. Use fictional details and sample photos.
The planned destination is the address in `site.ts`. Check the footer privacy policy
against the final delivery arrangements before publishing.

## How the site shows up in Google

These are in `site.ts`, and none of them are on the page itself:

- **`title`**: the headline in Google's results, and the name on the
  browser tab.
- **`description`**: the sentence or two under it in Google's results, and
  with links to the site sent in messages.
- **`website`**: the site's address. Google's told this is the real one.
- **`profiles`**: the business's pages elsewhere, like its Google Business
  Profile, so Google knows they're the same business. Add Facebook or other
  pages here if it gets them (Instagram is included automatically from
  `instagram`).

Google reads the projects' titles, places and descriptions too, so
mentioning the suburb and the kind of job (a switchboard upgrade, say) helps
people find the business when they search for it.

## Changing words

Open the file and change the words between the backticks (`` ` ``). Leave
everything else (the names before the colons, the commas, the brackets) as
it is.

```ts
heading: `Local electricians who turn up, sort it out and leave it tidy.`,
```

- Apostrophes are fine: `` `We'll be there` ``.
- For a new paragraph, leave a blank line. Line breaks within a paragraph
  don't matter; they're joined up on the page.

## Adding a project

1. **Copy a project's folder** in `projects/` (or `projects/_template`) and
   rename the copy. Use lowercase words joined with dashes, like
   `kitchen-rewire`. The name has to be different from every other folder.
2. **Add only approved copies** and remove the photos that came with the copy.
   Check for faces, addresses and paperwork, crop as needed and strip metadata
   before committing. Keep originals and permission records outside this repo.
   List every photo in `project.ts`. The build rejects unlisted photos, including
   ones in active folders without a project file. JPG, PNG and WebP work and are
   resized and compressed automatically. (On an iPhone, set Camera >
   Formats to *Most Compatible* so photos save as JPG rather than HEIC.)
3. **Open `project.ts`** in the new folder and fill it in:

```ts
export default defineProject({
	title: `Kitchen rewire`,
	date: `2026-05`,
	location: `Glenelg`,

	description: `
		What the job was.

		Another paragraph, if you like.
	`,

	photos: [
		{ file: `before.jpg`, alt: `The old switchboard, before` },
		{ file: `after.jpg`, alt: `The new switchboard, finished` }
	]
});
```

- **`title`**: a few words; it's lettered under the picture on the shelf.
- **`date`**: when it was finished, year then month: `2026-05` is May 2026.
  The newest projects go first on the shelves.
- **`location`**: optional. Delete the whole line to leave it out.
- **`photos`**: as many as you like, in the order they should show. The
  **first** is the one on the shelf, so a wide (landscape) photo looks best
  there. Each `file` has to match the photo's name exactly, capitals
  included. `alt` is a few words on what's in the photo, read out to people
  who can't see it.

The shelves grow by themselves to fit the projects, up to three shelves,
and any space left at the end of the last one is filled with tools. If
there are more projects than fit, the newest are on the shelves, and the
last shelf has a clipboard hung on it; clicking it shows a list of every
project, so the older ones can still be seen. On phones, where the shelf shows one project
at a time, they're all on it, and a clipboard hangs under it once there
are six or more, listing them all so visitors can go straight to one.

**To remove a project**, delete its folder. **To hide one** without deleting
it, prefix its folder with an underscore, for example `_kitchen-rewire`.
That only hides it from the site build. Anyone with repository access may
still see the files and their history.

## Checking your changes

Run `npm run dev` and open the address it prints to see the site as you
edit it. If something's not right in a project (a photo that isn't in the
folder, say, or a date that doesn't look like `2026-05`), the page shows a
message saying which file and what's wrong. The live site won't update
until it's fixed, so a mistake can't take it down.

## The sample projects

All 12 initial jobs are demo examples. Some reuse the same photos. Replace
them before the public launch. The original notes describe sample images as
Wikimedia Commons CC0, but don't identify each source.

For each real photo, keep a private record of its filename, author, source URL
or original, licence, permitted use, approval date and any restrictions.
Confirm permission to show the location, people and branding in the picture.
