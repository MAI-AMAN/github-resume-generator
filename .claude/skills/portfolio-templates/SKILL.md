---
name: portfolio-templates
description: Rules for building, redesigning or reviewing the six portfolio designs in this repo (Hello, Feature, Path, Proof, Walkthrough, Simple), the gallery, the details screen, resume import and the website download. Use together with product-design-rules for any change under templates/ or the [username] page.
---

# Portfolio templates

`product-design-rules` is written mostly for app screens. This file says what differs for a personal portfolio page, and records what has already gone wrong here. Where the two conflict, this file wins inside this repo. Do not edit the installed `product-design-rules` folder: local edits stop its daily update.

**The product is for anyone.** Never design, write or fill in a template for one named person, including the owner. Test with fictional people, a full profile, a GitHub-only profile, and one with long names and no photo.

## Before designing

1. Say which design is changing. Change one at a time and leave the others visually untouched.
2. Give a short plan before a redesign. For a small named change ("add a backdrop"), just do it.
3. Read the owner's saved design bookmarks when asked to use them: `~/Documents/Codex/2026-12-24/new-chat/outputs/x-bookmarks-projects/06-design-ui-and-portfolios.md` and `07-creative-media-motion-and-games.md`. Use techniques, never copy an existing person's portfolio.
4. Render the page with the real GitHub-only profile first. That is the state most people see, and the emptiest.

## The six designs (`templates/five/`)

Each makes one argument, and that argument decides the first screen and the reading order. Finishing a design must not change its argument.

| Design | Argument | First screen |
|---|---|---|
| Feature | Judge me by one piece of work | The lead project, person as byline |
| Hello | Meet me before you read about me | Large photo beside the person's own words, with their repositories starting below |
| Path | See how I got here | Chart of their years, to scale |
| Proof | Every skill I list, I have used | Skills as display type, evidence beside them |
| Walkthrough | Let me take you through it | The whole name on one slide |
| Simple | Everything about me, on one plain page | Name, headline, about and the first job |

**Hello: keep its identity.** One yellow ground (#ffc83d) ending in ink (#161616), Hedvig Letters Serif with its Sans, and one motif: printed dots. The photo arrives out of dots, one edge stays dissolved, and the foot of the page dissolves into ink. It must read as a developer's page (the owner asked): repositories come first under their real names in Spline Sans Mono, with tools, stars and years, and the stack is counted in dots, one per job or project that used the tool. Mono is only for repository names and addresses.

**Feature is finished; keep its identity.** White page, ink #141414, Familjen Grotesk, and one system: every tool has one shape and one ink (`forms.tsx`), printed over each other so overlaps make a third colour. The same mark means the same tool in the poster, the rows and the skills. No other colour or ornament, and never a shape that stands for nothing.

**Path is finished; keep its identity.** Deep green #0e3b2e with Gabarito, and three bar colours: orange experience, mint work, lilac education. Everything dated is drawn to scale; the bars open in date order and a slim copy stays pinned to mark the year being read. A repository ends at its last push, never at `updated_at`, which moves with every star.

**Proof is finished; keep its identity.** Pink #ff9ec7 and ink, Archivo in its narrow width, and one rule: white means proven. The chosen skill gets a white marker stroke wherever it was used, and its evidence sits on a white sheet, where the stroke is pink. A skill nothing else mentions is only listed under "Also used"; never invent evidence for it.

**Walkthrough was redone after the owner rejected the booklet.** The old cover split the name across two pages, and it came apart whenever there was no photo. Never split a name, a word or a sheet again. Now: slides set in Besley, one undivided colour per part (red cover and contact, sky about and education, white jobs, navy work), plain section names as the index, short entries grouped so no slide is nearly empty, and type that grows or shrinks (`fit`) to fill the slide. One screen tall. Page Up and Page Down work because presentation remotes send them.

**Simple: keep it plain.** One typeface (Onest), three sizes (20, 16, 14), two greys, gaps in multiples of 8, no colour or ornament. It shows every fact the person gave.

**The making screen** (`making.tsx`) shows between choosing a design and seeing it. It lives in the `[username]` layout so it survives the navigation, plays for about 2.5 seconds and leaves only when the design is ready. A new design needs a drawing there.

A design is connected in three places: `catalog.ts`, `five/index.tsx`, and a cover in `gallery.tsx`.

They all read one `Person` from `person.ts`, which already removes hidden projects and unshared contact details. Fictional people for tests are in `samples.ts`.

## What the owner has rejected

- "Very generic", "vibe-coded", "AI slop".
- "Looking very empty". Emptiness here is missing content, not missing decoration. Fix it with a project description, a live link, dates or a better photo prompt before adding shapes.
- Rebuilding things that were not asked for, such as turning the portfolio generator into a resume generator.

## Where product-design-rules bends here

| Rule | In this repo |
|---|---|
| 1.10 two screens | Review the full page in four states instead (below) |
| 2.1 almost no floating text | A portfolio is reading matter. About, jobs and project descriptions stay visible |
| 4.1 no Lucide | Icons come from Phosphor in `react-icons/pi`, on the app screens only |
| 5.1 no initials avatars | Use the uploaded photo, then the GitHub avatar |
| 10.11, 10.12 kits | For the editor and dialogs only, not the portfolio page |

## Content rules

- Never invent experience, numbers, skills or descriptions. Hide an empty section.
- Join facts with commas, not middle dots. No all-caps labels.
- Read jobs, projects, education and awards from `draft.entries`, not the plain-text fields.
- Show email and location only when `draft.share` lists them. Use `draft.order`, `draft.hidden` and `draft.notes` for GitHub projects.
- Owner tools (Edit details, Change design, Download) must never reach the downloaded file.
- Imported files stay in the browser. The original resume PDF is off by default because it holds private contact details.

## Traps already hit

- **Names get cut in two.** Real repositories are called `OPENBETTERSWARM`, `FSD_PROJECT` and `Weather-Data-Analysis-Power-BI-Dashboard-`. Size every large name with `room()` or `widest()` from `five/widths.ts` and wrap it in `<Words>`. Check with the `shout` sample: capitals, no photo, GitHub only.
- **PDF text has no blank lines.** Entries are split by date ranges in `splitEntries`. Add a test with the failing text before changing it.
- **PDF words arrive in pieces.** Add a space only when there is a real gap, or "MAI-AMAN" becomes "MAI - AMAN" and links break.
- **"Languages:" under Skills is a skill group**, not a new section.
- **Date ranges look like phone numbers.** Strip dates before any phone filter.
- **The download is a second product.** `five/download.tsx` copies the source of the functions in `five/behaviour.ts` into the file. They may only use their own arguments and the browser. Proof and Walkthrough have a `start…` function there that mirrors the React version: change both, then open the downloaded file from disk.
- **Styles are kept by class name.** A rule whose class only appears after a script runs would be dropped from the download. Use a `data-` attribute for such states.
- **The saved details live in an IndexedDB database called `deck-local`.** Renaming it would lose people's work.
- **The server's `GITHUB_TOKEN` can see private work.** Pages are public and cached, so only a signed-in owner's own token may take a private path. Filter private repositories in every GraphQL query.
- **Screenshots taken mid-load mislead.** Wait for the fonts before judging a render.
- **Fork leftovers.** The upstream author's analytics and search-verification tags were removed. Do not bring them back from upstream. Keep LICENSE: the project is GPL-3.

## Before showing it

Render these four and look at each one: GitHub-only and filled-in, at 1440 and 390 wide. Use a fictional person for the filled state.

- [ ] Nothing wider than the viewport, clipped or doubled up (two rules in a row, box in box)
- [ ] A heading comes before its content on the phone
- [ ] Links and buttons at least 24px tall
- [ ] Details screen edited, reloaded, and the downloaded index.html opened on its own
- [ ] One other design opened to confirm it did not change
- [ ] `tsc --noEmit`, `eslint`, `node --test tests/*.mjs` and `next build` pass

If the local database is down, pages still work without caching and custom URLs.

Say what was not checked. Update `~/Brain/Now.md` and `~/Brain/Projects/Deck.md`.
