# Editing the website

Everything you'd want to change on the site lives in this folder. You don't
need to touch anything outside it.

| File or folder | What's in it                                                      |
| -------------- | ----------------------------------------------------------------- |
| `site.ts`      | The business name, phone number, and the words on the landing     |
| `about.ts`     | The "About us" section                                            |
| `work.ts`      | The heading and intro for "Our work"                              |
| `projects/`    | The projects on the shelving, one folder each                     |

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
2. **Put the photos in it**, and delete the ones that came with the copy.
   JPG, PNG and WebP all work, straight off your phone at full size; they're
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

- **`title`**: a few words; it's printed on the board on the shelf.
- **`date`**: when it was finished, year then month: `2026-05` is May 2026.
  The newest projects go first on the shelves.
- **`location`**: optional. Delete the whole line to leave it out.
- **`photos`**: as many as you like, in the order they should show. The
  **first** is the one on the shelf, so a wide (landscape) photo looks best
  there. Each `file` has to match the photo's name exactly, capitals
  included. `alt` is a few words on what's in the photo, read out to people
  who can't see it (and read by Google).

The shelving grows by itself to fit however many projects there are.

**To remove a project**, delete its folder. **To hide one** without deleting
it, put an underscore at the start of its folder's name: `_kitchen-rewire`.

## Checking your changes

Run `npm run dev` and open the address it prints to see the site as you
edit it. If something's not right in a project (a photo that isn't in the
folder, say, or a date that doesn't look like `2026-05`), the page shows a
message saying which file and what's wrong. The live site won't update
until it's fixed, so a mistake can't take it down.

## The sample projects

The three projects here to begin with are examples, using free (CC0) photos
from Wikimedia Commons. Replace them with real jobs and delete their folders.
