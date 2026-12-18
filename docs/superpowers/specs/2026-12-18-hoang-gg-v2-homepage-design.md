# hoang.gg v2 homepage prototype — design

**Date:** 2026-12-18
**Status:** Design approved section by section in chat; this spec is awaiting review.
**Source brief:** `docs/hoang-gg-v2-agent-handoff.md` (the visual direction, timings and colors come from there).
**Branch:** `v2` (local). Nothing is merged into `main` or deployed.

## 1. Goal

Build a working full-screen prototype of the new homepage at `/` on the `v2` branch, so Christopher can judge the opening animation, the cursor color reveal and the overall feel at real screen sizes before any other page is redesigned.

The prototype consists of:

- the nine-ray iris opening animation,
- the hero (name, role, affiliations, scroll prompt),
- the cursor color reveal on the hero,
- a minimal "Selected work" list below the fold.

## 2. Decisions

| Topic | Decision |
|---|---|
| Where | Branch `v2`; the new homepage replaces `/` on that branch. |
| Scope | The handoff's prototype scope (above). Other pages stay on Mizuki; the style jump when navigating away is accepted. |
| Approach | Standalone `src/pages/index.astro` on a new minimal `V2Layout`; no Mizuki layout, components or global styles. |
| Intro playback | Once per browser session; skipped for reduced motion; `?intro` forces it. |
| Résumé link | Shown in development only, as a visibly marked placeholder; left out of production builds until a real PDF exists. |
| Work nav link | Scrolls to the homepage's `#work` list. |
| About nav link | Existing `/about/`. |
| Work list data | Read from `src/data/projects.ts`; fix its two broken links there. |
| Rendering tech | Canvas 2D for the intro, CSS `clip-path` for the cursor reveal, `@fontsource` packages for fonts. No other new dependencies. |

## 3. Structure

### Routing

- New `src/pages/index.astro` serves `/`.
- Mizuki's `src/pages/[...page].astro` currently also produces `/` (page 1 of the post list). The first implementation step verifies with a build that the static `index.astro` wins, and that the build has no collision error or wrong output.
- **Fallback if it doesn't win:** move the post pagination so it no longer produces `/` (for example under `/posts/page/N/`). Today the post list only holds template example posts.
- All other routes are unchanged: `/about/`, `/projects/`, `/reports/*`, `/cs180/*`, and the rest.

### New files

| File | Responsibility |
|---|---|
| `src/layouts/V2Layout.astro` | HTML shell: meta tags (including `noindex`), font imports, design tokens, base styles, and the head script that decides whether the intro plays. `<body data-no-swup>`. |
| `src/components/v2/Nav.astro` | Sticky header: `hoang.gg` wordmark → `/`; Work → `#work`; About → `/about/`; Résumé placeholder (dev only). |
| `src/components/v2/HeroContent.astro` | Hero text. A `decorative` prop renders the same layout without semantics: a `div` instead of `h1`, and a `span` instead of the scroll link. |
| `src/components/v2/Hero.astro` | Stacks the real `HeroContent` and a decorative color copy in one grid cell; runs the pointer-tracking script. |
| `src/components/v2/ApertureIntro.astro` | Canvas overlay, animation timeline, skip, replay and session logic. |
| `src/components/v2/WorkList.astro` | "Selected work" list built from `projects.ts`, plus the footer. |

### Changed files

- `src/data/projects.ts`: Cloth Simulator `visitUrl` `/reports/clothsim/` → `/reports/cloth/`; Filters and Frequencies `visitUrl` `/reports/frequencies/` → `/cs180/project2/`. Both old paths 404 on the live site.
- `package.json` and `pnpm-lock.yaml`: add `@fontsource/space-grotesk` (700) and `@fontsource/montserrat` (400, 500, 700).

### Page composition

`index.astro` renders `ApertureIntro`, `Nav`, then `<main>` with `Hero` and `WorkList`. In development it also renders the "Replay intro" button.

The intro and the cursor reveal don't depend on each other. If either script fails, all content stays readable and usable.

## 4. Design tokens

| Token | Value |
|---|---|
| Background | `#000000` |
| Primary text | `#F2F2F2` |
| Supporting text (role) | `#D0D0D0` |
| Muted text (education, labels, scroll prompt, tags) | `#A7A7A7` |
| Affiliation names | `#BDBDBD` |
| Reveal blue | `#619DFF` (a working color, not a final brand color) |
| Hairline | `#1F1F1F` |
| Display font | Space Grotesk Bold |
| Text font | Montserrat Regular / Medium / Bold |
| Content inset | `clamp(1.5rem, 8.05vw, 7.25rem)` (116 px at 1440 px wide) |
| Nav inset | `clamp(1.25rem, 5.55vw, 5rem)` (80 px at 1440 px wide) |

## 5. Opening animation

### Timeline

| Time | Phase |
|---|---|
| 0–100 ms | Solid black |
| 100–550 ms | Nine rays converge (linear progress) |
| 550–1800 ms | Iris opens (smoothstep progress) |
| ≥ 1800 ms | Overlay removed |

### Geometry

> **Revised 2026-12-18:** the opening was changed from a 9-sided cut-out to 8 aperture blades, so it reads like a real camera iris. Christopher picked this from a side-by-side comparison of the 9-gon and 6-, 8- and 9-blade versions. The text below describes the 8-blade version.

`N = 8` rays and blades. The colors are the approved 9-color palette minus mint `#50e7a8`, clockwise:

`#ff4a55 #ff9b42 #ffe053 #b3ec65 #49d4ff #5985ff #8e65ff #dc67ef`

Values used below:

- `distance = hypot(w/2, h/2)` (center to a viewport corner)
- `outer = 2·hypot(w, h)` (far past every screen edge)
- `q = clamp((t − 100) / 450)`
- `p = smoothstep((t − 550) / 1250)`
- `twist = p·1.05`
- vertex angle `θ_k = −π/2 + k·2π/8 + twist`
- blade edge `k` runs along the polygon side `v_k → v_{k+1}`, at angle `(θ_k + θ_{k+1})/2 + π/2` (tangent to the opening)

**Convergence (p = 0):**

- Fill the screen black.
- Ray `k` comes in along its future blade-edge angle, from `outer` to `distance·(1 − q)` from the center.
- Every tip moves inward at the same absolute speed. Rays may appear at the screen edge at slightly different moments; that comes from the rectangular viewport and is not stagger.

**Opening (p > 0):**

- `radius = p·distance·1.3`. The opening is the 8-gon with vertices `v_k = center + radius·(cos θ_k, sin θ_k)`.
- Everything outside the opening is filled black (even-odd clip). On top, blade `k` fills the quad `v_{k+1}`, `v_{k+2}`, then the far points along edges `k+1` and `k`. Blades alternate between rgb 14 and rgb 22 grays, scaled by `1 − smoothstep((p − 0.35) / 0.5)`, so they're pure black by `p ≈ 0.85`.
- Each colored edge is stroked from `v_k` through `v_{k+1}` and on to `outer`, with opacity `1 − smoothstep((p − 0.55) / 0.45)`.
- At `p = 1` the 8-gon's inradius (`1.3·cos(π/8)` ≈ 1.2 × `distance`) covers every corner, so the page is fully revealed before the overlay is removed.
- At `p → 0` every edge line passes through the center, where the converged ray tips already are, so the hand-off between phases is seamless.

**Stroke:** 1.75 CSS px, round caps, a 10 px glow (`shadowBlur`) in the ray's own color. Blade fills have no glow.

### Implementation rules

- A `<canvas id="aperture-intro" aria-hidden="true">`, `position: fixed; inset: 0`, above everything.
- Real content stays in the DOM. The canvas never draws page content.
- Timing comes from `performance.now()` in `requestAnimationFrame`, not from frame counts.
- Pixel density is capped at 2×. The canvas resizes on window resize while the animation runs.
- Before the first frame, wait for `document.fonts.ready` or 500 ms, whichever comes first.
- When finished: cancel the animation frame, remove listeners, clear the canvas, remove the `intro-pending` and `intro-started` classes (the canvas becomes `display: none`), and set the session flag.
- While the intro plays, the page doesn't scroll.

### Playback rules

- **Head script (before first paint):** add `intro-pending` to `<html>` if the URL has `?intro`, OR if reduced motion is off and `sessionStorage["hoang-v2-intro-seen"]` isn't set.
- **Until the first frame:** while `intro-pending` is set and `intro-started` is not, the canvas has a solid black CSS background, so the page never flashes.
- **Without JavaScript:** the class is never added, so there's no overlay.
- **Safety net:** if the intro script hasn't started within 3 s, the head script removes `intro-pending`.
- **Skip:** clicking the canvas or pressing Esc finishes the intro immediately.
- **Replay:** a dev-only "Replay intro" button dispatches a `v2:replay-intro` window event. `?intro` works in any build.

## 6. Hero

### Layout

- **Name:** "Christopher" / "Hoang." on two lines, as an `<h1>` in Space Grotesk Bold, `font-size: clamp(2.75rem, 9.17vw, 8.25rem)`, `line-height: 1`, `letter-spacing: −0.06em`, left-aligned.
- **Role:** "Software engineer." (Montserrat Medium, 24 px at 1440 px wide, `#D0D0D0`) above "EECS at UC Berkeley." (Montserrat Regular, 21 px, `#A7A7A7`). This copy is provisional.
- **Bottom left:** a "PREVIOUS AFFILIATIONS" label (12 px, uppercase, wide letter-spacing, muted) above "VISA · BOEING · NASA NCAS" (30 px at 1440 px wide, bold, `#BDBDBD`). Plain text, not logos.
- **Bottom right:** "Scroll to explore ↓" (14 px Medium, muted), linking to `#work`.
- The hero is at least `100svh` minus the nav height. Name and role sit in the upper middle, and the affiliations and scroll prompt sit on the bottom row.
- The right side stays empty on purpose.
- **Narrow screens:** the bottom row wraps, and nothing overflows horizontally down to 375 px wide.

### Cursor color reveal

- `Hero` stacks two `HeroContent` layers in the same grid cell:
  - the real one,
  - a decorative copy with `aria-hidden="true"`, `inert`, `pointer-events: none` and `user-select: none`, with all its text set to `#619DFF`.
- The copy is clipped by `clip-path: circle(var(--reveal-r) at var(--rx) var(--ry))`.
- `--reveal-r` is registered with `@property` so it can animate:
  - 0 when the pointer is outside the hero,
  - `clamp(80px, 9.4vw, 135px)` when it's inside,
  - 240 ms transition, which becomes instant with reduced motion.
- **Tracking:**
  - Listen for `pointerenter`, `pointermove` (passive) and `pointerleave` on the hero, ignoring touch.
  - Calculate the pointer position against the hero's bounding box on every event, so the circle stays aligned after scrolling or resizing.
  - Write `--rx` and `--ry` at most once per animation frame.
  - On enter, set the position before the circle starts growing.
- **Only enabled when** `(hover: hover) and (pointer: fine)` matches. Otherwise the copy stays clipped to nothing.
- Only text changes color; the background stays black. No content or navigation depends on the effect.

## 7. Selected work

- `<section id="work">` with a small "Selected work" label.
- Every project in `projectsData` that has a `visitUrl`, in file order.
- **Each row** is one link containing:
  - the title (Space Grotesk Bold, `clamp(1.25rem, 2.2vw, 2rem)`),
  - the first three `techStack` items joined with " · " (14 px, muted),
  - a "→" arrow.
- Rows are separated by 1 px `#1F1F1F` lines.
- **Hover and focus:** the title turns `#619DFF` and the arrow moves 4 px right.
- **Below 640 px wide:** the tags wrap under the title.
- **Footer:** "GitHub ↗" → `https://github.com/hoangchristopher` (new tab) and "© {current year} Christopher Hoang".

## 8. Navigation details

- Sticky header with a black background; height `clamp(4rem, 7vw, 6.25rem)`.
- Links are 16 px Montserrat Medium at 1440 px wide, `#D0D0D0`, brightening to `#F2F2F2` on hover.
- **Résumé:** a constant `RESUME_URL = null`.
  - If it's set, the link opens in a new tab.
  - If it's null and the build is a development build, show a muted span with a dashed underline and a tooltip that says it's a placeholder.
  - In production, show nothing.
- `data-no-swup` on `<body>` turns off Mizuki's site-wide Swup transitions for this page, so links do full page loads.
- Visible focus outlines for all links.

## 9. Testing and verification

1. `pnpm build` passes.
2. `pnpm astro check` reports no errors in the new or changed files. The 7 errors it reports today predate this work and are recorded as such.
3. **Built output:**
   - `dist/index.html` is the new homepage.
   - `dist/about/`, `dist/projects/`, every `dist/reports/*/` and `dist/cs180/project2/` exist.
   - `/reports/cloth/` and `/cs180/project2/` resolve.
   - The production HTML doesn't contain "Replay intro" or the Résumé placeholder.
4. **Browser checks** (Christopher runs these unless he allows browser access):
   - The intro plays once per session.
   - `?intro`, click-to-skip and Esc work.
   - Reduced motion skips the intro.
   - With JavaScript off, the page appears immediately.
   - The reveal tracks fast pointer movement, stays aligned after scroll and resize, and is absent on touch.
   - Tab order reaches every link exactly once.
   - No horizontal overflow at 1440×900, 1280×800, 768×1024 or 375×812.
5. No unit-test framework is added. This work is mainly visual and is verified by looking at it.

## 10. Out of scope

- Right-side centerpiece (computational, photographic or typographic).
- New intro copy.
- Brand logos.
- Restyled About and Projects pages.
- Fixes to the timeline and About text.
- A real résumé file.
- Removing Mizuki modules.
- Merging into `main`, pushing, or deploying.

## 11. Git and rollback

- Work in reviewable commits on the local `v2` branch.
- The GitHub Actions deploy only runs on pushes to `main`, so `v2` can't affect hoang.gg.
- **Rollback:** delete the new files and revert the `projects.ts` and dependency changes; `[...page].astro` serves `/` again.
- **Earlier work:** code written on `v2` before this spec was approved (uncommitted at the time of writing) isn't authoritative. The implementation plan decides whether it's reused, changed or discarded against this spec.
