# Portfolio: how to edit

Page: `/portfolio/` (list) and `/portfolio/<slug>/` (one page per project). The portfolio is **hidden** (not in the navigation, sitemap or search, `noindex`) and website-only: share the address directly; it is listed in Site tools. Everything below is plain files, no code changes needed.

## 1. Edit the page heading, intro and call-to-action
`src/content/portfolio-page.json` (English under `en`, Indonesian under `id`).

## 2. Edit a project's text
`src/content/portfolio/<slug>.json`. Open it and replace the sample text. Every text field exists twice: inside `"en"` and inside `"id"`.

| Field | What it is |
|---|---|
| `published` | `true` shows the project, `false` hides it (draft). Hidden projects are not in the page, sitemap or search. |
| `order` | Position in the list (1 = first). |
| `pinned` | `true` pins the project to the top of the list with a "Pinned" badge (pinned ones are sorted by `order` first). |
| `featured` | Reserved for highlighting; keep `true` or `false`. |
| `slug` | The web address: `/portfolio/<slug>/`. Must match the file name and the image folder name. |
| `year`, `client`, `category` | Shown in the project header. `category` is always `web` (the portfolio is website-only, see `src/components/pages/portfolio-labels.ts`). |
| `url` | Live website. Leave `""` to hide the "Visit site" button (use this for private/NDA work). |
| `stack` | Technology chips, e.g. `["Next.js", "PostgreSQL"]`. |
| `screenshots` | Each item: `file` (name without extension), `en` and `id` captions. Add or remove items to change the number of screenshots. |
| `en` / `id` | `title`, `tagline`, `summary` (about 150 characters, used by Google), `industry`, `role`, `duration`, `overview` (list of paragraphs), `challenge`, `solution`, `features` (title + text), `results` (value + label). |

Tips: leave a field as `""` or an empty list `[]` and that section simply disappears from the page. Keep the commas and quotes exactly as in the sample.

## 3. Replace a placeholder screenshot with a real one
Images live in `public/portfolio/<slug>/`. The placeholders are `cover.svg`, `shot-1.svg`, `shot-2.svg` ...

1. Save your real screenshot in that folder with the same name but a real extension: `cover.png`, `shot-1.png` (also `.webp`, `.jpg`, `.jpeg`, `.avif` work).
2. That is all. A real image automatically wins over the `.svg` placeholder, and no JSON change is needed. You can delete the old `.svg` afterwards.

Recommended size: **1600 x 1000 px** (16:10), a screenshot of the top of the page, under about 300 KB (use WebP or compressed PNG). Other sizes are cropped to 16:10 from the top.
`cover` is the picture on the list card and for social sharing (use PNG/JPG/WebP for the cover; a `.svg` cover is not used for social cards).

## 4. Add a new project
1. Copy any `src/content/portfolio/<slug>.json` to a new file, for example `my-new-project.json`, and change `slug` to the same name.
2. Create the folder `public/portfolio/my-new-project/` and put `cover.png` and `shot-1.png`, `shot-2.png` ... in it.
3. List the screenshots in the JSON (`"file": "shot-1"` and so on) and write the texts.
4. Commit and push. The page, sitemap and search pick it up automatically.

## 5. Remove a project
Set `"published": false`, or delete its JSON file and its image folder.

## 6. Categories
The portfolio is website-only on purpose, so there is one category (`web`) and no filter. Only if the owner ever wants more, add a line to `src/components/pages/portfolio-labels.ts` and use that key; the filter chips appear automatically once there are two categories.
