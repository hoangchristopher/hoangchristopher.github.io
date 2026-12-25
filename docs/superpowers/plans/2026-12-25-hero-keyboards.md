# Hero keyboards Implementation Plan

**Goal:** Replace the /v2/ hero saddle with the approved keyboard sketch (boards-v5) and keep the cloth icon's saddle running on its own.

**Spec:** docs/superpowers/specs/2026-12-25-hero-keyboards-design.md

## Global Constraints
- Work on `hero-keyboards`, merge into `dev` locally. Do not push.
- `/` stays Mizuki; only /v2/ changes.

- [x] **Task 1: standalone cloth icon.** `surface.js` gains context `'icon'` (one compact view, anchors grabbable). `tests/v2/test-saddle.mjs` checks the icon alone: one compact view, grab, pull within the anchor limit, spring back, `impulse()`.
- [x] **Task 2: keyboards.** New `public/portfolio-v3/keyboards.js`: `keyboardLayouts()` (board data, parsed into keys) and `keyboards(canvas,caption)` (drawing and interaction). `tests/v2/test-keyboards.mjs` checks names/dates/order, key counts 66/68/68/84/61/109/106, main-block edges, no overlaps, footprint, dial and strip only on the AL68.
- [x] **Task 3: wiring.** `src/pages/v2/index.astro`: `#keyboard` canvas + `.kb-caption`, load `keyboards.js` before `main.js`. `main.js`: `saddle($('#cloth-icon'),'icon')`, `keyboards(...)`, `bindFeatures(clothIcon,…)`. `style.css`: caption styles.
- [x] **Task 4: verification.** `node tests/v2/test-saddle.mjs`, `node tests/v2/test-keyboards.mjs`, `pnpm build`, `pnpm check` (the 7 existing Mizuki errors only), headless Chrome: idle typing, hover pause/resume, click cycle 1→7→1, Enter, caption text and label, cloth icon, reduced motion, layout at 1440, 1280, 854, 390, 360 px, no page errors.
