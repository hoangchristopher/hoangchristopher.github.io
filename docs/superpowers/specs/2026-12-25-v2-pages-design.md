# v2 pages: Home, Work, Projects, Cities, About

Date: 2026-12-25. Status: design approved in conversation; spec awaiting review.

## Goal

Split the single /v2/ page into separate pages with their own URLs, navigated from the top bar in the style of alidinov.dev. The home page keeps only the hero. Everything stays under /v2/; `/` remains the Mizuki site.

## Decisions

- Separate pages with real URLs (not in-page tabs).
- Nav: Home (the hoang.gg mark) · Work · Projects · Cities · About, plus the Résumé button. Cities ships now as a "coming soon" page; WIP pages are acceptable on /v2/.
- Work is an experience timeline.
- Photography is removed from the site for now. Its photos and code stay in the repo for the future Cities page.
- Project pages stay as overlays (no per-project URLs in this change).

## Pages

| URL | Content |
|---|---|
| `/v2/` | The hero only, unchanged: display name, keyboard, "Previously" strip, project row with autoscroll and breathing. Then the footer. Icons open project overlays; strip logos open job overlays. |
| `/v2/work/` | Vertical timeline, newest first: Visa (Software Engineer Intern, Summer 2026, Bellevue, WA), Sky Computing Lab (Undergraduate Researcher, Nov 2025 – Jan 2026), Boeing (Software Engineer Intern, Summer 2025, Seattle, WA), FHL Vive Center, NASA NCAS. Each entry: a dot on a thin line, the company mark where one exists (Visa, Boeing, Vive, NASA; Sky shows its name only), title, role, dates and place, and the existing description paragraphs from `items`. Clicking an entry opens its overlay with the existing Next chain. Vive and NASA show no dates until Christopher supplies them. |
| `/v2/projects/` | Heading "Projects". Today's Selected work list: eight rows in the existing order, the hover preview, click to open the overlay. The Projects/Experience toggle is removed. `/v2/projects/#<id>` opens that project's overlay. |
| `/v2/cities/` | Heading "Cities" and one line: "A map of the places I've lived and worked — coming soon." |
| `/v2/about/` | Today's About section unchanged: the big line, the San Jose / Berkeley paragraph, "View résumé". |

## Shared frame

- **Bar.** The hoang.gg mark (iris) links to `/v2/`. The links Work · Projects · Cities · About go to their pages; the current page's link is highlighted and has `aria-current="page"`. The Résumé button opens the résumé overlay on every page. The phone menu shows the same links.
- **Intro.** The aperture plays only on Home, once per visit, as now. "Replay intro" appears only on Home.
- **Footer.** On every page: "Get in touch" (Email, GitHub, LinkedIn), © Christopher Hoang, "Back to top".
- **Overlays.** Résumé on every page. The project/job overlay on Home, Work and Projects. Its Next chain crosses categories exactly as today.
- **Skip link.** "Skip to content", targeting each page's `<main>`.
- **Titles.** Each page has its own `<title>`, for example "Work · hoang.gg". Home keeps its current title.
- **Old links.** On `/v2/`, the hashes `#work`, `#photography` and `#about` forward with `location.replace` to `/v2/projects/`, `/v2/about/` and `/v2/about/`. A hash naming an item id (for example `#nerf`, `#visa`) still opens that overlay on whichever page has one.

## Code

- **Layout** `src/layouts/V2Page.astro`: `<head>` (fonts, style.css, shared scripts), bar, `<main>` slot, footer, `#detail` dialog, `#cv` template. Props: `title`, `current` (`home | work | projects | cities | about`), `scripts` (extra page scripts). It replaces the shell now inlined in `src/pages/v2/index.astro`.
- **Pages** `src/pages/v2/{index,work/index,projects/index,cities/index,about/index}.astro`, each using the layout.
- **Scripts.** `main.js` is split:
  - `site.js` (every page): `items`, `categories`, the overlay (`panel`, `shut`, `jump`, `pager`, `showProject`, `showResume`, `makeStudy` and its helpers), the bar and menu, and hash handling and forwarding.
  - `home.js`: the display-name mask, the affiliation strip, the hero (`keyboards`, `saddle`, `bindFeatures`), the aperture replay.
  - `list.js`: the Projects rows and preview (`populate`, `preview`).
  - `timeline.js`: builds the Work timeline from `items` and `categories.experience`.
  - The drawing files (`intro.js`, `surface.js`, `studies.js`, `keyboards.js`, `projects.js`, `features.js`) are unchanged. Every page loads intro.js. The pages that can open the project overlay also load `surface.js`, `studies.js` and `projects.js`, which the live demos need. Home also loads `keyboards.js` and `features.js`.
- **Styles.** `style.css` stays one file. Add: the current-link state, the timeline, the Cities placeholder. Remove: the `.choices` toggle and Photography (`#photography`, `.lens` and related) rules.
- **Removed from the page:** the Photography section and `setPhotoMode` and the photo-mask code (`mask`, `updateMasks`, the `.lens` handlers). The code stays in git history. `public/portfolio-v3/frames/*` stay in the repo.

## Accessibility and motion

- The current link uses `aria-current="page"`. The timeline is an ordered list of buttons. Focus returns to the opener when an overlay closes, as now.
- Reduced motion behaves as today: no aperture animation, no autoscroll or breathing, and still previews.

## Testing

- The existing node tests (`test-projects`, `test-keyboards`, `test-saddle`) pass unchanged.
- New headless check `pages-check.mjs`, run against `pnpm astro preview`:
  - each of the five pages loads with no console or page errors and no 404s
  - the correct link has `aria-current="page"`, and the page has the right title
  - Résumé opens on every page
  - Work: the timeline lists five entries in order, and an entry opens its overlay with Next going to the following job
  - Projects: eight rows in order; the preview draws; a row opens its overlay; `/v2/projects/#nerf` opens NeRF
  - Home: no Selected work, Photography or About sections; the hero icons open overlays
  - old links: `/v2/#work` and `/v2/#about` forward to the right pages
  - widths 1280 and 390, plus a reduced-motion pass
- `proj-check.mjs` and `kb-check.mjs` are updated so the list checks run on `/v2/projects/` and the hero checks on `/v2/`.
- `pnpm build` exits 0. `pnpm check` shows no errors beyond the existing 7.

## Out of scope

- Building the Cities page (timeline, pop-ups, photos).
- Per-project URLs.
- Dates for Vive and NASA, and any new copy beyond the Cities line and page titles.
- Changing `/` or pushing. Work is merged into `dev` locally only.
