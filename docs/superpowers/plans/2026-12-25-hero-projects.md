# Hero Projects Implementation Plan

**Goal:** Add the diffusion, NeRF, mosaics and Russian Empire projects to the /v2/ hero row, the Selected work list and project pages, with live icons.

**Spec:** docs/superpowers/specs/2026-12-25-hero-projects-design.md

## Global Constraints
- Branch `hero-projects`, merged into `dev` locally. Do not push. `/` stays Mizuki.

- [x] **Task 1: icons.** New `public/portfolio-v3/projects.js`: `PROJECT_ART` (diffusion, nerf, stitching, rgb) and `projectArt(kind,canvas,trigger,mode)` → `{on,set(v),destroy()}`; modes icon/preview/study; hover, focus-visible and touch hold; reduced motion draws once per change; pauses off screen, hidden or behind the dialog (except study). `tests/v2/test-projects.mjs` drives every kind × mode × motion setting and checks the teapot build.
- [x] **Task 2: hero row.** `index.astro`: four buttons, `projects.js` before `features.js`, no scroll prompt. `features.js`: icons wired, `featureScroller` (edge fades, focus keeps the icon clear), click handling for every `.feature`. `style.css`: sideways scroller, prompt styles removed.
- [x] **Task 3: list and pages.** `main.js`: four `items` entries, Projects order, Next chain, previews in `#art`, studies with a toggle button.
- [x] **Task 4: verification.** All three node tests, `pnpm build`, `pnpm check` (7 existing Mizuki errors), headless Chrome for the row, scroller, fades, hover, Tab, list, previews, pages, Next, reduced motion, 1440/1280/854/390/360 px, no errors; the keyboard checks again.
- [x] **Task 5: autoscroll.** `features.js`: copies, `featureScroller(row,toggle,players)` with the loop, pausing, outside-scroll hold, pause button and the 2 s cycle; `wireSpheres` returns `{play}`. `projects.js`: `play()` with a per-kind `cycle` length; eases snap to rest. `index.astro`: `.features-toggle`. `style.css`: toggle, no scroll snapping, copies hidden with reduced motion. Tests: `play()` in `test-projects.mjs`; headless glide, hover pause, button, wrap, copies, 2 s cycle, reduced motion.
- [x] **Task 6: idle breathing.** Remove the 2 s cycle (`play()`, timers, `cycle` lengths, ray sweep). `features.js`: ray sway, always animating. `surface.js`: icon-only breath at the cloth's middle. `projects.js`: `st.breath` per icon, idle hint/drift/turn/ray, continuous animation unless motion is reduced. Tests: breathing at rest and none with reduced motion, in node and headless.
