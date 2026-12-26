# v2 Projects: center-stage row and list switch — design

Status: approved in conversation 2026-12-25; spec awaiting review.
Scope: the v2 Projects page (`/v2/projects/`) only. Home keeps its current row until the Home redesign (a later, separate spec: three featured items — Ray Tracer, Visa, UC Berkeley). School is also a later spec.

## Goal

Make the scrolling project row the centerpiece of the Projects page. The page opens in **row mode**: one desktop screen, where scrolling only does something inside the row. A **Row / List** switch turns it into **list mode**: today's list and preview plus search, where the page grows and scrolls normally. Scroll is an extension of the current mode; there is no second copy of the list below the row.

## Row mode

- **Layout.** "Projects" title on the left, the Row / List switch on the right of the same line. The row is centred vertically in the remaining space; the footer sits at the bottom. At 1280×720 and larger, the whole page fits with no page scroll.
- **Items.** All 8 projects, in the same order as the list (Ray Tracer, Cloth Simulator, Fun With Diffusion Models, Neural Radiance Fields, (Auto)Stitching Photo Mosaics, Images of the Russian Empire, Filters & Frequencies, PhotoGENic). The row loops endlessly.
- **Center stage.** Every frame, each item is scaled and faded by its distance from the row's centre, measured in item slots: 0 slots → scale 1, opacity 1; 1 slot → scale .65, opacity .6; 2 or more slots → scale .45, opacity .3. Values between slots are interpolated linearly.
- **Focus.** The item nearest the centre is in focus. Under its title and subtitle, its one-line description fades in; when another item becomes nearest, the description hands over to it. Only the focused item shows a description.
- **Motion.** The row drifts continuously, as Home's row does today.
  - A mouse resting on a project (not in the gaps) pauses the drift.
  - A mouse wheel or trackpad gesture over the row moves the row sideways and does not scroll the page; the drift resumes after the same wait Home's row uses.
  - The wheel anywhere outside the row scrolls the page normally (which, at desktop sizes, does nothing because the page fits).
  - Phones: a sideways swipe moves the row; a vertical swipe scrolls the page.
  - Tab focuses projects in turn and brings the focused one to the centre. Arrow keys keep the meaning they have in Home's row today (the Ray Tracer moves its light, the cloth ripples); they do not step the row.
- **Click.** Clicking any project, including a smaller neighbour, opens its overlay, exactly as the Home row does.
- **Reduced motion.** With `prefers-reduced-motion`, there is no drift; the scaling still follows manual scrolling.
- **Sound.** A tick when Tab (`:focus-visible`) focuses a project, as in the list today. No sound on hover, drift or focus handover. The drawings make the same sounds they make in Home's row today, and no others.

### One-line descriptions (new `line` field)

Drafted from each project's write-up; Christopher to approve or edit.

| Project | `line` |
|---|---|
| Ray Tracer | Mirrored spheres lit by a path tracer I wrote in C++. |
| Cloth Simulator | A grid of masses and springs that bends, collides and drapes. |
| Fun With Diffusion Models | Turning pure noise into pictures, one denoising step at a time. |
| Neural Radiance Fields | A 3D scene learned from photos of my computer mouse. |
| (Auto)Stitching Photo Mosaics | Photos warped and blended into one wider view. |
| Images of the Russian Empire | Glass-plate photos aligned into color, channel by channel. |
| Filters & Frequencies | Splitting a photograph into its blurs and its edges. |
| PhotoGENic | A phone assistant that helps photographers fix a shot. |

## The switch

- Two buttons, Row and List; the active one is highlighted (`aria-pressed`). Switching changes the view in place, without a reload, and plays `tap`.
- The choice is saved in `localStorage` key `v2-projects-view` (`row` or `list`); a later visit opens in the saved mode. Default: row.
- `?view=row` or `?view=list` in the URL overrides the saved choice for that visit. Switching updates the URL with `history.replaceState` so a copied link keeps the mode.
- `?select=<id>` (used by "All projects") works in both modes: in row mode the row starts with that project centred; in list mode that row is highlighted and previewed, as today.
- Storage that throws is ignored (the mode just isn't remembered).

## List mode

- Today's list and preview, unchanged, with a search box above the list.
- Search filters as you type, case-insensitive, matching each project's title, subtitle and paragraphs. Every matching row stays; non-matching rows are hidden.
- No matches: the list shows "No projects match" and the preview is empty.
- Escape in the search box clears it. The search text is not saved and not put in the URL.
- Filter chips are out of scope (deferred; possibly behind a feature flag later).
- The page is as long as the list and scrolls normally.
- Without JavaScript: the list shows as it does today and the switch and search are hidden.

## The two new drawings

Both are live canvas drawings in the existing wireframe style, drawn by `projectArt` like the other six; they stop drawing when off screen and respect reduced motion.

- **Filters & Frequencies — Laplacian stack.** Built from the existing Filters photograph (the one the Sobel preview uses), in three offset layers: back, a blurred copy; middle, its outlines; front, the finest edges in blue. The layers slowly fan apart and close; when the item is in focus they spread further. (The mockup's mountain stood in for this photograph.)
- **PhotoGENic — viewfinder with a portrait.** Viewfinder corner marks around a wireframe head and shoulders over a faint background. Focus brackets hunt, then lock onto the face as it sharpens; when the item is in focus the frame flashes once, like a shutter.
- The overlays stay as they are: Filters keeps its Sobel slider study and PhotoGENic its photo with composition notes.
- The two drawings must not share a subject (no repeated landscape).

## Architecture

- **`row.js` (new):** Home's row scroller moves here from `features.js` (looping, drift, pausing on a project, waiting after input, focus handling). It gains an optional center-stage mode that, each frame, sets each item's scale and opacity from its distance to the centre and marks the nearest item as focused. Pure helpers for the maths (slot distance → scale/opacity, nearest index, loop wrap) are exported for node tests. Home calls it without center stage, so Home's behaviour is unchanged.
- **`projects.js`:** the two new drawings.
- **`site.js`:** a `line` field on each project.
- **Projects page (`src/pages/v2/projects/index.astro`), `list.js`, `style.css`:** the switch, row mode, the search box and the empty message. `list.js` owns mode switching, `?view`, storage and search.
- Script load order and the shared-globals rule (no duplicate top-level names across deferred scripts) stay as they are; `row.js` loads before `features.js` and the page script.

## Testing

- **Node:**
  - row maths: scale/opacity at 0, 0.5, 1, 1.5, 2 and 3 slots; nearest index; loop wrap.
  - search: matches title, subtitle and paragraph text case-insensitively; empty result.
  - the two new drawings draw a frame and stop when told they are off screen (existing `test-projects.mjs` harness).
- **Browser (`pages-check.mjs`):**
  - row mode at 1280×720: no page scroll, footer visible.
  - wheel over the row changes its `scrollLeft` and not the page's `scrollY`.
  - the focused item is the one nearest the centre and shows its `line`.
  - the switch changes mode, plays `tap`, persists across reload; `?view=list` overrides; `?select=nerf` centres NeRF in row mode and highlights it in list mode.
  - search filters, shows the empty message, and Escape clears it.
  - Home's row and every existing check still pass.

## Delivery

On its own branch off `dev`; merged into `dev` when it works. Not pushed.
