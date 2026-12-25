# hoang.gg v2: future improvements

A running log of ideas and deferred decisions for the v2 site. **Nothing here is approved for building.** Each item goes through design → plan → approval before any code is written.

Related: [design spec](superpowers/specs/2026-12-18-hoang-gg-v2-homepage-design.md) · [implementation plan](superpowers/plans/2026-12-18-hoang-gg-v2-homepage.md) · [original handoff](hoang-gg-v2-agent-handoff.md)

> **Superseded on 2026-12-24.** `/v2/` now serves the "Double Exposure" design. See the [spec](superpowers/specs/2026-12-24-v2-double-exposure-design.md) and [plan](superpowers/plans/2026-12-25-v2-double-exposure.md). Items below that refer to `src/components/v2/*` (Nav, Hero, WorkList, ApertureIntro) describe the retired prototype. Carry an item forward only after re-checking it against the new page.

## Christopher's ideas

### ✅ Aperture opening should look like a real camera aperture
*Logged 2026-12-18 · **Done 2026-12-18:** 8 blades, palette minus mint `#50e7a8`; see spec section 5.*

The opening should read as a camera iris with visible straight sides, like a hexagon or octagon, rather than "a circle that gets bigger."

**Notes for when we pick this up:**
- The current code already opens a 9-sided polygon (one vertex per ray). Nine sides that grow quickly, with seams that fade, can read as roughly circular. Fewer sides alone may not be enough to fix that.
- What makes a real aperture recognizable:
  - visible overlapping blades with edges, not just a polygon cut out of black,
  - blades that rotate as they retract,
  - a polygon that stays crisp while the blade edges are still visible.
- **Conflict with the approved concept:** the handoff ties the shape to nine rays ("the spectral rays themselves form the iris"). A 6- or 8-sided aperture means one of these:
  - change to 6 or 8 rays,
  - keep 9 rays but separate them from the blades,
  - keep 9 blades (a nonagon) and make the blade edges far more visible.
  This needs a decision.
- Look at it first at full size in the running prototype (`/?intro`) before redesigning, so the change responds to what's actually on screen.

## Deferred from the v1 prototype spec

- **Right-side centerpiece:** a computational object (wireframe optics, a ray-traced object, a light-field visual), one of Christopher's own photos (grayscale that turns to color under the cursor), or a typographic-only treatment.
- **Intro copy:** decide what identity text ages well after graduation. "I build software and explore the intersection of computation, creativity, and human experience" is only a suggestion.
- **Affiliation logos:** real monochrome marks that show brand color under the cursor and link to experience entries. Needs official assets; NASA NCAS must stay labeled as a program, not employment.
- **Résumé:** add a real PDF (with personal details removed) and set `RESUME_URL` in `src/components/v2/Nav.astro`.
- **Photography and Lab pages:** decide whether they belong in the nav now or later.
- **Cursor reveal scope:** should it extend beyond the hero text (work list, images, logos)?
- **Restyle the remaining pages** (About, Projects, the reports) so navigating away from the homepage doesn't jump back to Mizuki styling. Merge Projects and Reports into one Work section with a case-study page per project.
- **Remove Mizuki leftovers** (banner, widgets, music player, archive, and so on) while keeping licenses and attribution.

## Content fixes (from the handoff audit)

- "Third-year student" copy is out of date; graduation is expected Spring 2027.
- The Visa summer 2026 internship (Bellevue) is missing from the timeline.
- The BeeSure timeline entry has the Boeing description; the NASA NCAS entry has a blog-project description.
- The top-nav GitHub link points to the Mizuki repo instead of https://github.com/hoangchristopher.
- Projects lists featured items twice.
- The empty archive says "0 posts".

## Found in the browser checklist (2026-12-18)

- **Stray separator on phones:** at 375 px wide the affiliations wrap after "BOEING ·", leaving a "·" at the end of the line. Possible fixes: hide separators at line ends, or stack the names on narrow screens.
- **Existing 404s on Mizuki's `/about/` (also on live hoang.gg):** `/fonts/ZenMaruGothic-Medium.woff2`, `/fonts/loli.woff2`, `/assets/desktop-banner/1.webp`, `/assets/mobile-banner/1.webp`. These go away when About is rebuilt, or can be fixed in the Mizuki config before then.

## Before merging `v2` into `main`

- Remove the `noindex` meta tag in `src/layouts/V2Layout.astro`.
- Check that the sitemap and feeds handle the new `/` and the moved `/posts/page/`.
- Finish the browser checklist from Task 7 of the plan.
