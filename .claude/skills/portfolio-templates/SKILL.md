---
name: portfolio-templates
description: Rules for building, redesigning or reviewing the portfolio templates in this repo (Deck, Console, Poster, Trail, Mosaic, Orbital, Liquid, Paper), the details screen, resume import and HTML export. Use together with product-design-rules for any change under templates/, components/portfolio/ or the [username] page.
---

# Portfolio templates

`product-design-rules` is written mostly for app screens. This file says what differs for a personal portfolio page, and records what has already gone wrong here. Where the two conflict, this file wins inside this repo. Do not edit the installed `product-design-rules` folder: local edits stop its daily update.

**The product is for anyone.** Never design, write or fill in a template for one named person, including the owner. Test with fictional people, a full profile, a GitHub-only profile, and one with long names and no photo.

## Before designing

1. Say which template is changing. Change one at a time and leave the others visually untouched. Deck comes first; the owner reviews it before the rest.
2. Give a short plan before a redesign. For a small named change ("add a backdrop"), just do it.
3. Read the owner's saved design bookmarks when asked to use them: `~/Documents/Codex/2026-12-24/new-chat/outputs/x-bookmarks-projects/06-design-ui-and-portfolios.md` and `07-creative-media-motion-and-games.md`. Use techniques, never copy an existing person's portfolio.
4. Render the page with the real GitHub-only profile first. That is the state most people see, and the emptiest.

## The five new designs (`templates/five/`)

Each makes one argument, and that argument decides the first screen and the reading order. Finishing a design must not change its argument.

| Design | Argument | First screen |
|---|---|---|
| Feature | Judge me by one piece of work | The lead project, person as byline |
| Hello | Meet me before you read about me | Large photo beside the person's own words |
| Path | See how I got here | Chart of their years, to scale |
| Proof | Every skill I list, I have used | Skills as display type, evidence beside them |
| Walkthrough | Let me take you through it | Booklet turned page by page |

**Hello is finished; keep its identity.** One yellow ground (#ffc83d) ending in ink (#161616), Hedvig Letters Serif with its Sans, one weight, and one motif: printed dots. The photo arrives out of dots, one edge stays dissolved, and the foot of the page dissolves into ink without covering the face. No second colour, card or ornament.

**Feature is finished; keep its identity.** White page, ink #141414, Familjen Grotesk, and one system: every tool has one shape and one ink (`forms.tsx`), printed over each other so overlaps make a third colour. The same mark means the same tool in the poster, the rows and the skills. No other colour or ornament, and never a shape that stands for nothing.

**Path is finished; keep its identity.** Deep green #0e3b2e with Gabarito, and three bar colours: orange experience, mint work, lilac education. Everything dated is drawn to scale; the bars open in date order and a slim copy stays pinned to mark the year being read. A repository ends at its last push, never at `updated_at`, which moves with every star.

**Proof is finished; keep its identity.** Pink #ff9ec7 and ink, Archivo in its narrow width, and one rule: white means proven. The chosen skill gets a white marker stroke wherever it was used, and its evidence sits on a white sheet, where the stroke is pink. A skill nothing else mentions is only listed under "Also used"; never invent evidence for it.

**Walkthrough is finished; keep its identity.** A booklet set in Besley, one coloured paper per part (red cover and contact, sky about and records, white jobs, navy work), the name printed across the fold, and pages that turn around it. The coloured page edges are the index. One screen tall, no page scroll. Page Up and Page Down work because presentation remotes send them. Tailwind's reset forces `[hidden]` to `display: none !important`, so spreads use `data-away`.

A finished design is connected in three places: `catalog.ts`, `index.tsx` (through `five/live.tsx`, which loads the saved details), and a cover in `gallery.tsx`.

They all read one `Person` from `person.ts`, which already removes hidden projects and unshared contact details. Review them at `/layout-drafts/<id>?person=full|github|long|sparse` (fictional people in `samples.ts`; remove the route when the designs reach the gallery).

## What the owner has rejected

- "Very generic", "vibe-coded", "AI slop".
- "Looking very empty". Emptiness here is missing content, not missing decoration. Fix it with a project description, a live link, dates or a better photo prompt before adding shapes.
- Rebuilding things that were not asked for, such as turning the portfolio generator into a resume generator.

## Deck identity (keep)

- Cobalt ground, warm ivory cards, yellow, coral and mint inks, near-navy text on cards.
- Stacked printed cards at slight angles, line-drawn geometric prints per project, the card fan in the footer.
- The backdrop is grain plus contour lines, asked for by the owner. It is the exception to rule 6.2 on gradients. Add no further background effects.
- One card language: ivory card, no box inside a box.

## Where product-design-rules bends here

| Rule | In this repo |
|---|---|
| 1.10 two screens | Review the full page in four states instead (below) |
| 2.1 almost no floating text | A portfolio is reading matter. About, jobs and project descriptions stay visible |
| 3.3 neutral text | Deck uses navy on ivory and ivory on cobalt |
| 4.1 no Lucide | The repo already uses Lucide. Do not mix a second set into one template; swapping sets is its own task |
| 5.1 no initials avatars | Use the uploaded photo, then the GitHub avatar |
| 10.11, 10.12 kits | For the editor and dialogs only, not the portfolio page |

## Content rules

- Never invent experience, numbers, skills or descriptions. Hide an empty section.
- Join facts with commas, not middle dots. No all-caps labels.
- Read jobs, projects, education and awards from `draft.entries`, not the plain-text fields. Those exist only for Deck.
- Show email and location only when `draft.share` lists them. Use `draft.order`, `draft.hidden` and `draft.notes` for GitHub projects.
- Owner tools (Templates, Edit, Export) must never reach the exported file.
- Imported files stay in the browser. The original resume PDF is off by default because it holds private contact details.

## Traps already hit

- **Shared styles leak.** `templates.css` styles `.design #work` and similar for every template. Override with the same or higher specificity, then check another template.
- **Third-party chart sizing.** The contribution calendar runs oldest to newest, so clipping hides the newest weeks. Check that the current month is visible at both widths.
- **PDF text has no blank lines.** Entries are split by date ranges in `splitEntries`. Add a test with the failing text before changing it.
- **PDF words arrive in pieces.** Add a space only when there is a real gap, or "MAI-AMAN" becomes "MAI - AMAN" and links break.
- **"Languages:" under Skills is a skill group**, not a new section.
- **Date ranges look like phone numbers.** Strip dates before any phone filter.
- **The export is a second product.** It has its own carousel script and embedded font in `deck-export.ts`. Any change to the project deck must be repeated there and the exported file opened.
- **Full-page screenshots show a false seam** at one viewport height, because the backdrop is fixed. Confirm by scrolling before calling it a bug.
- **The server's `GITHUB_TOKEN` can see private work.** Pages are public and cached, so only a signed-in owner's own token may take a private path. Filter private repositories in every GraphQL query.
- **Screenshots taken mid-load mislead.** Wait for the calendar and fonts before judging a render.
- **Fork leftovers.** The upstream author's analytics and search-verification tags were removed. Do not bring them back from upstream. Keep LICENSE: the project is GPL-3.

## Before showing it

Render these four and look at each one: GitHub-only and filled-in, at 1440 and 390 wide. Use a fictional person for the filled state.

- [ ] Nothing wider than the viewport, clipped or doubled up (two rules in a row, box in box)
- [ ] A heading comes before its content on the phone
- [ ] Links and buttons at least 24px tall
- [ ] Details screen edited, reloaded, and the exported HTML opened on its own
- [ ] One other template opened to confirm it did not change
- [ ] `tsc --noEmit`, `eslint`, `node --test tests/*.mjs` and `next build` pass

If the local database is down, pages still work without caching and custom URLs.

Say what was not checked. Update `~/Brain/Now.md` and `~/Brain/Projects/Deck.md`.
