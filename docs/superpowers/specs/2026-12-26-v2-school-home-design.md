# v2 School page and Home's three featured items: first draft

Date: 2026-12-26. Status: first draft built on `v2-school-home` while Christopher was away. Every choice below is my pick (★); the alternatives can be switched on in the browser from the **Draft options** panel (top right on Home and School), which stores the choice in `localStorage` (`v2-draft`). Once the choices are final, the panel and the unused alternatives are deleted.

## Inputs

- Course list from Christopher (Fall 2024 – Fall 2026). Cumulative GPA 3.9. **No per-class grades are shown anywhere** (no letters and no P/NP); the transcript's grade and points columns were never copied into the repo.
- Earlier agreement: Home's row becomes three featured items: Ray Tracer on the left, Visa in the middle and bigger, UC Berkeley on the right. School is modelled on alidinov's (each school with a drawing, then Grades / Classes / Activities).

## School (`/v2/school/`)

- **Nav:** Work · **School** · Projects · Cities · About (alidinov's order).
- **One school, UC Berkeley:** B.S. Electrical Engineering and Computer Sciences · 2024 – 2027 · Berkeley, CA, with a live wireframe Campanile and a short paragraph built only from the course list.
- **Standing** (alidinov's "Grades" column): 3.9 GPA; Dean's List, College of Engineering · Spring 2025; Honors to Date · Spring 2025 and Fall 2025; Expected graduation · May 2027 (from the résumé).
- **Classes:** 17 classes, shortened codes (CS 61A, not COMPSCI 61A). Left out: the five directed group studies (CS 198 ×2, DESINV 98, LINGUIS 198, MATH 198), since their titles say nothing about their content. CS 47B appears as "CS 61B · Data Structures (completed through CS 47B)".
- **Activities:** Sky Computing Lab, FHL Vive Center, PhotoGENic, each opening its existing overlay.
- **Home's UC Berkeley link** lands here (`?select=berkeley`) with the school focused.

| Option | ★ Pick | Alternatives |
|---|---|---|
| `school`: page layout | Everything on the page (one school, so no click needed) | `stop`: a Work-style timeline stop; clicking it opens a School overlay with the three columns (alidinov's way) |
| `classes`: grouping | By subject: Graphics, vision and learning; Systems and networking; Foundations and theory; Web and interaction; Circuits and signals; Society and ethics | `semester`: by term, newest first, like the transcript |
| `gpa`: standing | GPA and honors | `hide`: honors only |
| `links`: class → project links | Shown: CS 184 → Ray Tracer, Cloth Simulator; CS 180 → the five vision projects; CS 160 → PhotoGENic | `off` |

The class → project links are my inference (they are the usual projects of those classes). They're the thing most likely to be wrong.

## Home

- The top stays as it is: name, keyboard, bio line, Previously strip.
- The project row is replaced by **Now**, three items each with a live drawing, a small label (Project / Work / School), a title and a subtitle:
  - **Ray Tracer** (Rendering · C++): the existing spheres; move across them or use the arrow keys to change the light.
  - **Visa** (Software Engineer Intern · 2026), bigger: a new wireframe payment card. At rest it sways; on hover it turns to face you, contactless rings ripple out and the card number lights up group by group.
  - **UC Berkeley** (EECS · 2024 – 2027): a new turning wireframe Campanile. On hover its clock hands sweep and rings spread from the belfry like bells.
- A click goes to the item's page with it highlighted: Projects with the Ray Tracer centred, Work with Visa focused, School with Berkeley focused. A drag (moving the light) is not a click.
- The Cloth, Diffusion, NeRF, Mosaics and Russian Empire drawings now live only on Projects.
- Home still fits one desktop screen with no page scroll.

| Option | ★ Pick | Alternatives |
|---|---|---|
| `trio`: layout | Middle bigger, all bright | `stage`: sides smaller and dimmed until hovered, echoing the Projects row · `even`: all three the same size |
| `visa`: drawing | Card | `catalog`: a storefront of six product tiles that fill in, one after another, like a bulk import (closer to the actual work) |
| `click`: what a click does | Goes to the item's page | `overlay`: Ray Tracer and Visa open their overlays in place; UC Berkeley still goes to School |
| `strip`: Previously strip | Shown | `off`: hidden, since Visa is now featured |

## Code

- `places.js` (new): `cardArt`, `catalogArt`, `campanileArt`, registered in `ROW_ART` so `projectArt` draws, breathes and plays them.
- `school.js` (new) and `src/pages/v2/school/index.astro` (new).
- `draft.js` (new, temporary): the options panel and `opt(name)`.
- `home.js`: wires the three items in place of `bindFeatures`. `row.js` is no longer loaded on Home.
- `V2Page.astro`: the School link, `draft.js`, and the no-JS nav fitting five links.
- `style.css`: Now, School, the draft panel.

## Testing

- Unit: `test-projects.mjs` runs card, catalog and campanile through the drawing harness (draws at rest, hover, reduced motion settles, breathing, silent).
- `pages-check.mjs`: School on every-page checks; Home's three items (order, links, middle biggest, they draw, each lands highlighted); every Home and School option loads cleanly and Home still fits one screen; no letter grades on School; activities and class links open overlays; `school=stop` opens the overlay with all 17 classes; dragging across the Ray Tracer doesn't follow its link; the old Home-row sound checks moved to the featured items or the Projects row.

## Round 2 (2026-12-27)

Christopher chose: middle bigger, the card, a click goes to the item's page, and keeping the previous companies. The other Home alternatives (sides dimmed, same size, storefront, open in place, strip hidden) are removed.

The previous companies now have their own draft option, `hero`. Every version except `current` drops "EECS at UC Berkeley" (the School item has it) and moves the contact icons beside HOANG.

| `hero` | What it does |
|---|---|
| `inline` ★ (Christopher's idea) | Software Engineer \| the logo scroller, with no Previously label |
| `words` | Software Engineer \| Visa · Boeing · NASA · Sky Lab · Vive Center, as still grey names |
| `foot` | Small still logos in the bottom line, between © and Replay intro |
| `current` | As before: the Previously strip under the bio line |

Noted for later: the Work page as a ruler-scroller timeline like Projects.

Chosen: `inline`. It is now the Home markup itself (`.bio-row`, with the contact icons inside `.name-box`); the other versions and Home's draft options are removed.
