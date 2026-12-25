# v2 "Double Exposure" at /v2/: design

**Status:** approved section by section on 2026-12-24 · **Branch:** `v2-double-exposure` (from `main` at `14818e1`)

**Source:** `docs/hoang-gg-v3-deployment-handoff.md`. It's labeled "Version 3" but is the next v2. Its embedded archive was verified: the SHA-256 is `cb823206…9624`, and all 28 manifest hashes match.

## 1. Goal

Replace the current `/v2/` prototype with the handoff's "Double Exposure" homepage. Keep four earlier v2 decisions:

1. Host it at `/v2/`. `/` stays Mizuki until Christopher approves a switch.
2. Make the text and photo reveal smaller, while the saddle keeps its own larger radius.
3. Use the 8-blade aperture intro without the mint ray, and change the logo and favicon to 8 sides to match.
4. Set the saddle to 140% of the name's height on desktop.

Everything else follows the handoff's reference exactly: copy, layout, demos, dialogs, anchor physics, photos and résumé.

**Approach:** adopt the reference files unchanged and make targeted edits. Don't rewrite it as Astro components. This keeps it close to the browser-tested reference and keeps the handoff's saddle regression test usable.

## 2. Hosting and routing

| Path | Change |
|---|---|
| `src/pages/v2/index.astro` | Replace it with the reference `index.html`, adapted as `make_patch.py`'s `homepage()` does, with the differences below |
| `public/portfolio-v3/` | Add the 17 runtime files from `reference/` (local fonts, photos, artwork, CSS, JS). Leave out `frames/ray.webp` and `frames/cloth.webp`, which the handoff keeps in the reference only. Keep the fonts and `OFL.txt` together. |
| `docs/hoang-v3-assets.md` | Add the asset credits from the kit's `SOURCES.md` |
| `astro.config.mjs` | Add a Swup `ignore` rule so any visit to a path under `/v2/` is a full document load, including Back and Forward |
| `src/components/v2/*`, `src/layouts/V2Layout.astro` | Delete: replaced |
| `package.json` / `pnpm-lock.yaml` | Remove `@fontsource/montserrat` and `@fontsource/space-grotesk`. Only the deleted v2 files used them; the new page bundles its own fonts. |
| `docs/v2-future-improvements.md` | Point it at this spec, and mark the items this version supersedes |

**Page adaptation:**
- **Kept:** `<meta name="robots" content="noindex,nofollow">`.
- **Not added:** `canonical → https://hoang.gg/`.
- **Same as `homepage()`:**
  - Asset `src`/`href` and script-created image paths get the `/portfolio-v3/` prefix.
  - The 5 scripts become `<script is:inline src=… defer>`, in the order `intro.js` → `surface.js` → `studies.js` → `features.js` → `main.js`. They must stay classic scripts, because they share one global scope.
  - `<body data-no-swup>`.
  - The `<noscript>` navigation fallback and the `<style is:inline>` noscript rule.

**Not changed, because these only matter when replacing `/`:** `/`, the `[...page]` route move, `Pagination.astro`, `robots.txt.ts` and the sitemap filter (which already excludes `/v2/`).

## 3. The four v2 changes

All edits are to files in `public/portfolio-v3/`.

1. **Reveal radius (`main.js` `mask()`).** Change `const r=clamp(innerWidth*.094,75,155)` to `const r=clamp(innerWidth*.066,60,95)`. That is 60–95 px, or 95 px at 1440 wide.
   - This one radius clips the name and both Hakone photos.
   - `style.css` defines `--radius:clamp(76px,9.4vw,155px)` but never reads it. Change it to `clamp(60px,6.6vw,95px)` so the two stay in sync.
   - The saddle's blue accent radius in `surface.js` (`clamp(scale*1.04, 48|75, 159)`) doesn't change.
2. **Saddle height (`surface.js` `resize()`).** Change the desktop hero target from `.display-name` height × `1.20` to × `1.40`.
   - The `w*.89` width cap stays.
   - On small screens (`h*.87`) and in the compact view (`h*.84`), nothing changes.
   - If 140% makes the rest saddle overflow its canvas at any of the §4 sizes, add a height cap in the same `Math.min`: `(h*0.96)/(b-t)`.
3. **8-blade intro (`intro.js` `draw()`).** Replace the 9-ray geometry with the 8-blade aperture from `src/components/v2/ApertureIntro.astro` on `main`:
   - `N = 8` and the palette `#ff4a55 #ff9b42 #ffe053 #b3ec65 #49d4ff #5985ff #8e65ff #dc67ef`, without mint `#50e7a8`.
   - `OPEN_RADIUS 1.3` and `MAX_TWIST 1.05`.
   - Blade quads drawn with an even-odd mask. Blade grays `[14, 22]` fade to black by p≈0.85.
   - Colored rays run along the blade edges, with `lineWidth 1.75` and `shadowBlur 10`. Their alpha is `1 − smooth((p−.55)/.45)`.
   - The converge phase moves the rays along the edge angles.

   Keep v3's timing (100 ms lead-in, 450 ms converge, 1,250 ms open, closing at 1,800 ms). Also keep its triggers unchanged: `apertureShown` once per session, `?intro=1`, skipping on deep links, keys, pointer and wheel, reduced motion, `document.hidden`, and `#replay`.
4. **Logo and favicon (`intro.js` `symbol()`).** Change `n = 9` to `n = 8`. Nothing else changes. This updates every `.iris` canvas, and the favicon taken from it.

## 4. Testing

- **Saddle regression test:** copy `tools/test-saddle.mjs` to `tests/v2/test-saddle.mjs`, reading `../../public/portfolio-v3/surface.js`. Run it with `node tests/v2/test-saddle.mjs`, and it must pass after change 2. The test exercises all 4 anchors in both cameras, the coupled motion, the travel limit and the release.
- **`verify.py` is not used.** It's built for a release at `/` (it requires the canonical tag, no `noindex`, and unchanged bytes). The checks below replace it.
- **Build:**
  - `pnpm build` exits 0.
  - `pnpm astro check` reports only the 7 errors that already exist (`src/config.ts` 1, `src/components/index.ts` 1, `Navbar.astro` 2, `reports/[...slug].astro` 2, `reports/index.astro` 1).
- **Static checks on `dist`:**
  - `v2/index.html` has `noindex,nofollow`, no canonical tag pointing at `/`, and the 5 `is:inline` scripts in order.
  - Every `/portfolio-v3/` file it references exists in `dist`.
  - `dist/index.html` is still Mizuki.
  - The sitemap has no `/v2/`.
- **Headless Chrome against `astro preview`**, at 1440×900, 1280×680, 854×820, 390×844 and 360×640:
  - No horizontal scroll.
  - On desktop, the rest saddle height is 140% ± 2% of `.display-name` (or capped), doesn't overlap the name, and stays inside `#mesh`.
  - On phones, the order is identity, role, affiliations, mesh, icons.
  - The reveal clip radius is 95 px at 1440 wide. It stays aligned after scrolling and resizing, and the photos use the same radius.
  - Intro frames at 450, 800 and 1,150 ms show 8 blades and no mint pixels.
  - The intro plays once per session; `?intro=1`, deep-link, input and reduced-motion skips all work.
  - The `.iris` logo and the favicon have 8 sides.
  - Dragging an anchor moves both cloth views, stays bounded and returns.
  - Clicking a demo opens the correct dialog; Escape closes it and returns focus.
  - Going from `/about/` to `/v2/` and using Back/Forward gives one header and one running simulation.
  - No new console or network errors.
- **Routes:** each of these returns 200 in the preview: `/`, `/about/`, `/projects/`, `/timeline/`, `/archive/`, `/reports/`, `/cs180/project2/`, `/reports/raytracer/`, `/reports/cloth/`, `/reports/diffusion/`, `/reports/nerf/`, `/reports/stitching/`, `/reports/rgb/`.

## 5. Release

- Screenshots go to Christopher, including intro frames.
- List the public copy the handoff asks him to confirm: the FHL Vive Center wording, the résumé content and graduation timing, the email/GitHub/LinkedIn links, the photos and the program logos.
- Push nothing until he approves. Merging into `main` and pushing updates hoang.gg/v2/ only.
- The `saddle-mesh` branch is superseded. Leave it unmerged and don't delete it.

## 6. Out of scope

- Replacing `/`, and every root-only patch step.
- Any other changes to copy or design.
- "Read the full report" links in the dialogs (optional in the handoff).
- Rewriting the scripts as Astro components.
