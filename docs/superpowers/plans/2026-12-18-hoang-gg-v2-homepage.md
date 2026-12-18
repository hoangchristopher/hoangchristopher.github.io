# hoang.gg v2 Homepage Prototype Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace `/` on the `v2` branch with a standalone homepage prototype: the nine-ray iris intro, the hero, the cursor color reveal and a "Selected work" list.

**Architecture:** A new `src/pages/index.astro` on its own minimal `V2Layout`. It uses no Mizuki layout, components or global CSS. Four small components (`Nav`, `HeroContent`/`Hero`, `WorkList`, `ApertureIntro`) live in `src/components/v2/`. The intro is a Canvas 2D overlay; the cursor reveal is a decorative duplicate layer clipped with CSS `clip-path`. Every other route is untouched.

**Tech Stack:** Astro 5 (static output), TypeScript in Astro `<script>` tags, Canvas 2D, CSS, `@fontsource/space-grotesk` and `@fontsource/montserrat`, pnpm 10.

**Spec:** `docs/superpowers/specs/2026-12-18-hoang-gg-v2-homepage-design.md`

## Global Constraints

- Work only on the local `v2` branch. Never push, merge into `main`, or deploy.
- Package manager is **pnpm** (`preinstall` blocks npm/yarn). The only new dependencies are `@fontsource/space-grotesk` and `@fontsource/montserrat`.
- No Mizuki layout, component or global stylesheet is imported by any v2 file.
- Colors: bg `#000000`, text `#F2F2F2`, support `#D0D0D0`, muted `#A7A7A7`, affiliations `#BDBDBD`, reveal `#619DFF`, hairline `#1F1F1F`.
- Fonts: display is Space Grotesk 700; text is Montserrat 400/500/700. The name is never set in Montserrat.
- Hero copy is exactly: "Christopher" / "Hoang." · "Software engineer." · "EECS at UC Berkeley." · "Previous affiliations" · "Visa · Boeing · NASA NCAS" · "Scroll to explore ↓".
- Intro timeline: 100 ms black, 450 ms converge (linear), 1250 ms open (smoothstep), 1800 ms total. 9 rays in the spec's color order.
- Intro plays once per session (`sessionStorage` key `hoang-v2-intro-seen`), is skipped for `prefers-reduced-motion`, and is forced by `?intro`.
- The Résumé placeholder and the "Replay intro" button exist only in dev (`import.meta.env.DEV`). Never invent a résumé URL.
- No unit-test framework is added. Each task is verified with build-output shell checks. Interactive behavior gets a browser checklist in Task 7.
- `pnpm astro check` has 7 errors before this work, in `src/config.ts`, `src/components/index.ts`, `src/components/organisms/navigation/Navbar.astro` (×2), `src/pages/reports/[...slug].astro` (×2) and `src/pages/reports/index.astro`. No new errors may appear.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## File map

| File | Status | Responsibility |
|---|---|---|
| `src/layouts/V2Layout.astro` | create | HTML shell, fonts, tokens, base CSS, pre-paint intro decision, `data-no-swup` |
| `src/pages/index.astro` | create | Composes the homepage; dev-only replay button |
| `src/components/v2/Nav.astro` | create | Sticky header and links |
| `src/components/v2/HeroContent.astro` | create | Hero text; `decorative` prop renders it without semantics |
| `src/components/v2/Hero.astro` | create | Stacks the real and decorative layers; pointer tracking |
| `src/components/v2/WorkList.astro` | create | Work rows from `projectsData`; footer |
| `src/components/v2/ApertureIntro.astro` | create | Canvas intro; timeline, skip, replay, session flag |
| `src/data/projects.ts` | modify | Fix two broken `visitUrl`s |
| `package.json`, `pnpm-lock.yaml` | modify | Add the two font packages |
| `src/pages/[...page].astro` | modify only if Task 1 Step 6 triggers | Fallback: move it to `src/pages/posts/page/[...page].astro` |

---

### Task 0: Discard the unapproved draft

Code was written on `v2` before the spec was approved. It is discarded so every file in this plan is created from scratch and reviewed task by task.

**Files:**
- Delete (untracked): `src/components/v2/`, `src/layouts/V2Layout.astro`, `src/pages/v2/`
- Restore: `package.json`, `pnpm-lock.yaml`

**Interfaces:** none.

- [ ] **Step 1: Confirm the branch and what will be discarded**

Run:
```bash
git branch --show-current
git status --short
```
Expected: branch `v2`. The status lists `M package.json`, `M pnpm-lock.yaml`, `?? src/components/v2/`, `?? src/layouts/V2Layout.astro`, `?? src/pages/v2/`, plus unrelated noise (`.DS_Store`, `.astro/*`, `docs/hoang-gg-v2-agent-handoff.md`, `public/deploy-version.txt`). Leave the noise alone.

- [ ] **Step 2: Discard the draft**

```bash
rm -r src/components/v2 src/pages/v2 src/layouts/V2Layout.astro
git restore package.json pnpm-lock.yaml
pnpm install --frozen-lockfile
```

- [ ] **Step 3: Verify**

Run: `git status --short | grep -E "package.json|pnpm-lock|v2|V2Layout" || echo CLEAN`
Expected: `CLEAN`

No commit is needed, because nothing tracked changed.

---

### Task 1: Fonts, `V2Layout`, and the new `/` route

**Files:**
- Modify: `package.json`, `pnpm-lock.yaml` (via `pnpm add`)
- Create: `src/layouts/V2Layout.astro`
- Create: `src/pages/index.astro`
- Fallback only: move `src/pages/[...page].astro` → `src/pages/posts/page/[...page].astro`

**Interfaces:**
- Produces:
  - `V2Layout` (default export) with props `{ title?: string; description?: string }` and a default `<slot />`.
  - CSS custom properties on `:root`: `--v2-bg`, `--v2-text`, `--v2-text-support`, `--v2-text-muted`, `--v2-text-affil`, `--v2-reveal`, `--v2-line`, `--v2-font-display`, `--v2-font-text`, `--v2-inset`, `--v2-nav-inset`.
  - `<html>` classes `intro-pending` (set pre-paint when the intro should play) and `intro-started` (set later by Task 6).
  - Global `window.__v2IntroStarted` (boolean), read by the head safety net.

- [ ] **Step 1: Write the failing check**

```bash
pnpm astro build > /private/tmp/claude-501/s/813600116870/scratchpad/v2-build.log 2>&1; \
grep -q 'data-no-swup' dist/index.html && grep -q 'content="noindex"' dist/index.html && echo PASS || echo FAIL
```
Expected: `FAIL` (`/` is still Mizuki's post list).

- [ ] **Step 2: Add the font packages**

```bash
pnpm add @fontsource/space-grotesk @fontsource/montserrat
```
Expected: both appear under `dependencies` in `package.json`.

- [ ] **Step 3: Create `src/layouts/V2Layout.astro`**

```astro
---
/**
 * Standalone layout for the hoang.gg v2 prototype.
 * Deliberately independent of Mizuki's Layout/MainGridLayout and global styles.
 */
import "@fontsource/space-grotesk/700.css";
import "@fontsource/montserrat/400.css";
import "@fontsource/montserrat/500.css";
import "@fontsource/montserrat/700.css";

interface Props {
	title?: string;
	description?: string;
}

const {
	title = "Christopher Hoang",
	description = "Christopher Hoang — software engineer, EECS at UC Berkeley.",
} = Astro.props;
---

<!doctype html>
<html lang="en">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<meta name="description" content={description} />
		<!-- Prototype: keep out of search results until it ships. -->
		<meta name="robots" content="noindex" />
		<meta name="color-scheme" content="dark" />
		<meta name="theme-color" content="#000000" />
		<link rel="icon" href="/favicon/favicon.ico" />
		<title>{title}</title>

		<!--
			Decide before first paint whether the entrance plays, so the page never
			flashes before the black overlay. Once per browser session; skipped for
			prefers-reduced-motion; `?intro` forces it. Without JS nothing is added.
		-->
		<script is:inline>
			(function () {
				var root = document.documentElement;
				try {
					var force = new URLSearchParams(location.search).has("intro");
					var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
					var seen = sessionStorage.getItem("hoang-v2-intro-seen") === "1";
					if (force || (!reduced && !seen)) root.classList.add("intro-pending");
				} catch (e) {}
				// Safety net: if the intro script never starts, never trap the visitor.
				setTimeout(function () {
					if (!window.__v2IntroStarted) root.classList.remove("intro-pending");
				}, 3000);
			})();
		</script>
	</head>
	<!-- Mizuki injects Swup site-wide; opt out so links here are full page loads. -->
	<body data-no-swup>
		<slot />
	</body>
</html>

<style is:global>
	:root {
		--v2-bg: #000000;
		--v2-text: #f2f2f2;
		--v2-text-support: #d0d0d0;
		--v2-text-muted: #a7a7a7;
		--v2-text-affil: #bdbdbd;
		--v2-reveal: #619dff;
		--v2-line: #1f1f1f;

		--v2-font-display: "Space Grotesk", ui-sans-serif, system-ui, sans-serif;
		--v2-font-text: "Montserrat", ui-sans-serif, system-ui, sans-serif;

		/* 1440px reference: 116px content inset, 80px nav inset. */
		--v2-inset: clamp(1.5rem, 8.05vw, 7.25rem);
		--v2-nav-inset: clamp(1.25rem, 5.55vw, 5rem);

		color-scheme: dark;
	}

	*,
	*::before,
	*::after {
		box-sizing: border-box;
	}

	html,
	body {
		margin: 0;
		background: var(--v2-bg);
		color: var(--v2-text);
		font-family: var(--v2-font-text);
		-webkit-font-smoothing: antialiased;
		text-rendering: optimizeLegibility;
	}

	html {
		scroll-behavior: smooth;
	}

	@media (prefers-reduced-motion: reduce) {
		html {
			scroll-behavior: auto;
		}
	}

	html.intro-pending body {
		overflow: hidden;
	}

	a {
		color: inherit;
		text-decoration: none;
	}

	:focus-visible {
		outline: 2px solid var(--v2-text);
		outline-offset: 4px;
	}

	::selection {
		background: var(--v2-reveal);
		color: #000;
	}
</style>
```

- [ ] **Step 4: Create a minimal `src/pages/index.astro`**

```astro
---
/**
 * hoang.gg v2 homepage prototype (branch `v2`).
 * Spec: docs/superpowers/specs/2026-12-18-hoang-gg-v2-homepage-design.md
 */
import V2Layout from "../layouts/V2Layout.astro";
---

<V2Layout>
	<main>
		<h1>Christopher Hoang.</h1>
	</main>
</V2Layout>
```

- [ ] **Step 5: Run the check, and look for a route collision**

```bash
pnpm astro build > /private/tmp/claude-501/s/813600116870/scratchpad/v2-build.log 2>&1; echo "exit $?"; \
grep -q 'data-no-swup' dist/index.html && grep -q 'content="noindex"' dist/index.html && echo PASS || echo FAIL; \
grep -inE "collision|conflict" /private/tmp/claude-501/s/813600116870/scratchpad/v2-build.log || echo "NO COLLISION WARNING"
```
Expected: `exit 0`, `PASS`, `NO COLLISION WARNING`.
If all three hold, skip Step 6.

- [ ] **Step 6 (fallback; only if Step 5 shows a non-zero exit, FAIL, or a collision warning): move the post pagination off `/`**

```bash
mkdir -p src/pages/posts/page
git mv "src/pages/[...page].astro" "src/pages/posts/page/[...page].astro"
```
In the moved file, change its four relative imports to go up three levels (the `@components`/`@layouts` alias imports stay as they are). The result must read:
```ts
import { siteConfig } from "../../../config";
import { PAGE_SIZE } from "../../../constants/constants";
import { getSortedPosts } from "../../../utils/content-utils";
import { initPostIdMap } from "../../../utils/permalink-utils";
```
Re-run Step 5. Expected: `exit 0`, `PASS`, `NO COLLISION WARNING`, and `ls dist/posts/page/index.html` exists.

- [ ] **Step 7: Verify that other routes still build**

```bash
for p in about projects reports/raytracer reports/nerf reports/diffusion reports/cloth reports/stitching reports/rgb cs180/project2; do \
  test -f "dist/$p/index.html" && echo "ok  /$p/" || echo "MISSING /$p/"; done
```
Expected: every line starts with `ok`.

- [ ] **Step 8: Commit**

```bash
git add package.json pnpm-lock.yaml src/layouts/V2Layout.astro src/pages/index.astro
git add -A "src/pages/[...page].astro" src/pages/posts/page 2>/dev/null || true
git commit -m "Add standalone V2Layout and take over / with the v2 homepage

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Fix the broken project links

**Files:**
- Modify: `src/data/projects.ts` (the `visitUrl` of `cs184-clothsim` and of the Filters and Frequencies entry)

**Interfaces:**
- Produces: in `projectsData`, Cloth Simulator `visitUrl: "/reports/cloth/"` and Filters and Frequencies `visitUrl: "/cs180/project2/"`. Task 5 depends on these.

- [ ] **Step 1: Write the failing check**

```bash
grep -nE '"/reports/(clothsim|frequencies)/"' src/data/projects.ts && echo FAIL || echo PASS
```
Expected: two matching lines and `FAIL`.

- [ ] **Step 2: Edit `src/data/projects.ts`**

Replace `visitUrl: "/reports/clothsim/",` with `visitUrl: "/reports/cloth/",`.
Replace `visitUrl: "/reports/frequencies/",` with `visitUrl: "/cs180/project2/",`.

- [ ] **Step 3: Run the check and confirm that the targets exist**

```bash
grep -nE '"/reports/(clothsim|frequencies)/"' src/data/projects.ts && echo FAIL || echo PASS
test -f dist/reports/cloth/index.html && test -f dist/cs180/project2/index.html && echo "TARGETS OK"
```
Expected: `PASS`, `TARGETS OK`.

- [ ] **Step 4: Commit**

```bash
git add src/data/projects.ts
git commit -m "Fix 404 links for Cloth Simulator and Filters and Frequencies

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Nav and static hero

**Files:**
- Create: `src/components/v2/Nav.astro`
- Create: `src/components/v2/HeroContent.astro`
- Create: `src/components/v2/Hero.astro` (static version; Task 4 replaces it)
- Modify: `src/pages/index.astro`

**Interfaces:**
- Consumes: `V2Layout` and the `--v2-*` tokens (Task 1).
- Produces:
  - `HeroContent` with prop `{ decorative?: boolean }`. When `decorative` is set, it renders `div.name` instead of `h1.name` and `span.scroll` instead of `a.scroll[href="#work"]`, with identical classes and layout.
  - `Hero` (no props), with root `section.hero[data-reveal-stage]`.
  - `Nav` (no props).

- [ ] **Step 1: Write the failing check**

```bash
pnpm astro build > /private/tmp/claude-501/s/813600116870/scratchpad/v2-build.log 2>&1; \
grep -q 'NASA NCAS' dist/index.html && grep -q 'href="#work"' dist/index.html && grep -q 'href="/about/"' dist/index.html && echo PASS || echo FAIL
```
Expected: `FAIL`.

- [ ] **Step 2: Create `src/components/v2/Nav.astro`**

```astro
---
/**
 * Direct, persistent navigation. The Résumé link only renders once RESUME_URL
 * points at a real file; until then, dev builds show a marked placeholder and
 * production builds show nothing.
 */
const RESUME_URL: string | null = null;
const isDev = import.meta.env.DEV;
---

<header class="nav">
	<a class="wordmark" href="/" aria-label="hoang.gg — home">hoang.gg</a>
	<nav aria-label="Primary">
		<ul>
			<li><a href="#work">Work</a></li>
			<li><a href="/about/">About</a></li>
			{
				RESUME_URL ? (
					<li>
						<a href={RESUME_URL} target="_blank" rel="noopener">
							Résumé <span aria-hidden="true">↗</span>
						</a>
					</li>
				) : (
					isDev && (
						<li>
							<span class="placeholder" title="Dev placeholder: no résumé file in the repo yet">
								Résumé <span aria-hidden="true">↗</span>
							</span>
						</li>
					)
				)
			}
		</ul>
	</nav>
</header>

<style>
	.nav {
		position: sticky;
		top: 0;
		z-index: 10;
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: clamp(4rem, 7vw, 6.25rem);
		padding-inline: var(--v2-nav-inset);
		background: var(--v2-bg);
	}

	.wordmark {
		font-family: var(--v2-font-display);
		font-weight: 700;
		font-size: 1.125rem;
		letter-spacing: -0.02em;
	}

	ul {
		display: flex;
		gap: clamp(1.25rem, 3vw, 2.75rem);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	ul a,
	.placeholder {
		font-size: clamp(0.875rem, 1.1vw, 1rem);
		font-weight: 500;
		color: var(--v2-text-support);
		transition: color 160ms ease;
	}

	ul a:hover {
		color: var(--v2-text);
	}

	.placeholder {
		color: var(--v2-text-muted);
		text-decoration: underline dashed 1px;
		text-underline-offset: 4px;
		cursor: help;
	}
</style>
```

- [ ] **Step 3: Create `src/components/v2/HeroContent.astro`**

```astro
---
/**
 * Hero text. Hero.astro renders it twice: the real, accessible content and a
 * decorative color copy (no heading, no link). Both copies must keep identical layout.
 */
interface Props {
	decorative?: boolean;
}

const { decorative = false } = Astro.props;
const Heading = decorative ? "div" : "h1";
const ScrollTag = decorative ? "span" : "a";
---

<div class="hero-content">
	<div class="intro">
		<Heading class="name">Christopher<br />Hoang.</Heading>
		<p class="role">
			<span class="role-line">Software engineer.</span>
			<span class="edu-line">EECS at UC Berkeley.</span>
		</p>
	</div>

	<div class="bottom">
		<div class="affiliations">
			<p class="label">Previous affiliations</p>
			<p class="names">
				<span>Visa</span><span class="sep" aria-hidden="true">·</span><span>Boeing</span><span class="sep" aria-hidden="true">·</span><span>NASA NCAS</span>
			</p>
		</div>
		<ScrollTag class="scroll" {...decorative ? {} : { href: "#work" }}>
			Scroll to explore <span aria-hidden="true">↓</span>
		</ScrollTag>
	</div>
</div>

<style>
	.hero-content {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 3rem;
		min-height: 100%;
		padding: clamp(3rem, 12vh, 9rem) var(--v2-inset) clamp(2rem, 6vh, 3.5rem);
	}

	.name {
		margin: 0;
		font-family: var(--v2-font-display);
		font-weight: 700;
		/* 132px at 1440px wide; -8px tracking at that size. */
		font-size: clamp(2.75rem, 9.17vw, 8.25rem);
		line-height: 1;
		letter-spacing: -0.06em;
		color: var(--v2-text);
	}

	.role {
		display: flex;
		flex-direction: column;
		gap: 0.35em;
		margin: clamp(1.25rem, 2.6vw, 2.25rem) 0 0;
	}

	.role-line {
		font-size: clamp(1.125rem, 1.67vw, 1.5rem);
		font-weight: 500;
		color: var(--v2-text-support);
	}

	.edu-line {
		font-size: clamp(1rem, 1.46vw, 1.3125rem);
		font-weight: 400;
		color: var(--v2-text-muted);
	}

	.bottom {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 2rem;
		flex-wrap: wrap;
	}

	.label {
		margin: 0 0 0.75rem;
		font-size: 0.75rem;
		font-weight: 500;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: var(--v2-text-muted);
	}

	.names {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 0.6em;
		margin: 0;
		font-size: clamp(1.25rem, 2.08vw, 1.875rem);
		font-weight: 700;
		letter-spacing: 0.02em;
		text-transform: uppercase;
		color: var(--v2-text-affil);
	}

	.sep {
		color: var(--v2-text-muted);
		font-weight: 400;
	}

	.scroll {
		font-size: 0.875rem;
		font-weight: 500;
		color: var(--v2-text-muted);
		white-space: nowrap;
	}

	a.scroll:hover {
		color: var(--v2-text);
	}
</style>
```

- [ ] **Step 4: Create the static `src/components/v2/Hero.astro`**

```astro
---
import HeroContent from "./HeroContent.astro";
---

<section class="hero" data-reveal-stage aria-label="Introduction">
	<div class="layer base">
		<HeroContent />
	</div>
</section>

<style>
	.hero {
		display: grid;
		/* Full first viewport below the sticky nav. */
		min-height: calc(100svh - clamp(4rem, 7vw, 6.25rem));
	}

	.layer {
		grid-area: 1 / 1;
	}
</style>
```

- [ ] **Step 5: Update `src/pages/index.astro`**

```astro
---
/**
 * hoang.gg v2 homepage prototype (branch `v2`).
 * Spec: docs/superpowers/specs/2026-12-18-hoang-gg-v2-homepage-design.md
 */
import Hero from "../components/v2/Hero.astro";
import Nav from "../components/v2/Nav.astro";
import V2Layout from "../layouts/V2Layout.astro";
---

<V2Layout>
	<Nav />
	<main>
		<Hero />
	</main>
</V2Layout>
```

- [ ] **Step 6: Run the check and confirm the Résumé placeholder is absent from production**

```bash
pnpm astro build > /private/tmp/claude-501/s/813600116870/scratchpad/v2-build.log 2>&1; echo "exit $?"; \
grep -q 'NASA NCAS' dist/index.html && grep -q 'href="#work"' dist/index.html && grep -q 'href="/about/"' dist/index.html && echo PASS || echo FAIL; \
grep -c 'Résumé' dist/index.html
```
Expected: `exit 0`, `PASS`, `0`.

- [ ] **Step 7: Confirm the Résumé placeholder is present in dev**

```bash
pnpm astro dev --port 4399 > /private/tmp/claude-501/s/813600116870/scratchpad/v2-dev.log 2>&1 & DEV_PID=$!
for i in $(seq 1 30); do curl -s localhost:4399/ > /private/tmp/claude-501/s/813600116870/scratchpad/v2-dev.html && grep -q 'NASA NCAS' /private/tmp/claude-501/s/813600116870/scratchpad/v2-dev.html && break; sleep 1; done
grep -c 'Résumé' /private/tmp/claude-501/s/813600116870/scratchpad/v2-dev.html
kill $DEV_PID
```
Expected: `1` or more.

- [ ] **Step 8: Commit**

```bash
git add src/components/v2/Nav.astro src/components/v2/HeroContent.astro src/components/v2/Hero.astro src/pages/index.astro
git commit -m "Add v2 nav and static hero

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Cursor color reveal

**Files:**
- Modify (full replacement): `src/components/v2/Hero.astro`

**Interfaces:**
- Consumes: `HeroContent` with `{ decorative?: boolean }` (Task 3); `--v2-reveal` (Task 1).
- Produces:
  - `.layer.color[data-reveal-layer]`, which is `aria-hidden="true"` and `inert`.
  - The class `is-revealing` on `section.hero` while a fine pointer is inside it.
  - CSS variables `--rx`, `--ry` (px) on the color layer, and `--reveal-r` (registered `<length>`).

- [ ] **Step 1: Write the failing check**

```bash
pnpm astro build > /private/tmp/claude-501/s/813600116870/scratchpad/v2-build.log 2>&1; \
grep -q 'data-reveal-layer' dist/index.html && echo PASS || echo FAIL
```
Expected: `FAIL`.

- [ ] **Step 2: Replace `src/components/v2/Hero.astro`**

```astro
---
/**
 * Hero with cursor-driven selective color.
 *
 * Two identical copies of HeroContent are stacked in one grid cell. The top
 * copy is decorative (aria-hidden + inert), painted in the reveal color, and
 * clipped to a circle around the pointer. Only text inside the circle turns
 * blue; the black background is never touched.
 */
import HeroContent from "./HeroContent.astro";
---

<section class="hero" data-reveal-stage aria-label="Introduction">
	<div class="layer base">
		<HeroContent />
	</div>
	<div class="layer color" data-reveal-layer aria-hidden="true" inert>
		<HeroContent decorative />
	</div>
</section>

<style>
	@property --reveal-r {
		syntax: "<length>";
		inherits: false;
		initial-value: 0px;
	}

	.hero {
		display: grid;
		/* Full first viewport below the sticky nav. */
		min-height: calc(100svh - clamp(4rem, 7vw, 6.25rem));
	}

	.layer {
		grid-area: 1 / 1;
	}

	.color {
		/* 270px diameter at 1440px wide (Figma), scaled down on smaller screens. */
		--reveal-max: clamp(80px, 9.4vw, 135px);
		pointer-events: none;
		user-select: none;
		clip-path: circle(var(--reveal-r) at var(--rx, -999px) var(--ry, -999px));
		transition: --reveal-r 240ms cubic-bezier(0.2, 0.7, 0.2, 1);
	}

	.color,
	.color :global(*) {
		color: var(--v2-reveal) !important;
	}

	.hero:global(.is-revealing) .color {
		--reveal-r: var(--reveal-max);
	}

	@media (prefers-reduced-motion: reduce) {
		.color {
			transition: none;
		}
	}
</style>

<script>
	const stage = document.querySelector<HTMLElement>("[data-reveal-stage]");
	const layer = stage?.querySelector<HTMLElement>("[data-reveal-layer]");
	// Hover-capable fine pointers only; touch and keyboard get the plain hero.
	const canHover = matchMedia("(hover: hover) and (pointer: fine)").matches;

	if (stage && layer && canHover) {
		let x = 0;
		let y = 0;
		let queued = false;

		const apply = () => {
			queued = false;
			layer.style.setProperty("--rx", `${x}px`);
			layer.style.setProperty("--ry", `${y}px`);
		};

		// Returns false for touch so callers can ignore the event.
		const track = (e: PointerEvent): boolean => {
			if (e.pointerType === "touch") return false;
			// Measured per event so the mask stays correct after scroll/resize.
			const rect = stage.getBoundingClientRect();
			x = e.clientX - rect.left;
			y = e.clientY - rect.top;
			return true;
		};

		stage.addEventListener("pointerenter", (e) => {
			if (!track(e)) return;
			apply(); // position first so the circle grows in place
			stage.classList.add("is-revealing");
		});

		stage.addEventListener(
			"pointermove",
			(e) => {
				if (!track(e)) return;
				stage.classList.add("is-revealing");
				if (!queued) {
					queued = true;
					requestAnimationFrame(apply);
				}
			},
			{ passive: true },
		);

		stage.addEventListener("pointerleave", () => {
			stage.classList.remove("is-revealing");
		});
	}
</script>
```

- [ ] **Step 3: Run the check and verify the accessibility markup**

```bash
pnpm astro build > /private/tmp/claude-501/s/813600116870/scratchpad/v2-build.log 2>&1; echo "exit $?"; \
grep -q 'data-reveal-layer' dist/index.html && echo PASS || echo FAIL; \
echo "h1 count: $(grep -o '<h1' dist/index.html | wc -l | tr -d ' ')"; \
echo "NASA NCAS count: $(grep -o 'NASA NCAS' dist/index.html | wc -l | tr -d ' ')"; \
echo "#work links: $(grep -o 'href="#work"' dist/index.html | wc -l | tr -d ' ')"; \
grep -oE '<div[^>]*data-reveal-layer[^>]*>' dist/index.html
```
Expected:
- `exit 0` and `PASS`.
- `h1 count: 1` and `NASA NCAS count: 2` (the real copy and the color copy).
- `#work links: 2` (the nav Work link and the real scroll link; the decorative copy has none).
- The printed tag contains `aria-hidden="true"` and `inert`.

- [ ] **Step 4: Commit**

```bash
git add src/components/v2/Hero.astro
git commit -m "Add cursor color reveal to v2 hero

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Selected work list and footer

**Files:**
- Create: `src/components/v2/WorkList.astro`
- Modify: `src/pages/index.astro`

**Interfaces:**
- Consumes: `projectsData` and `Project` from `src/data/projects.ts` (fields `title: string`, `techStack: string[]`, `visitUrl?: string`), with the URLs fixed in Task 2.
- Produces: `section#work`, the target of the `#work` links from Tasks 3 and 4.

- [ ] **Step 1: Write the failing check**

```bash
pnpm astro build > /private/tmp/claude-501/s/813600116870/scratchpad/v2-build.log 2>&1; \
grep -q 'id="work"' dist/index.html && grep -q 'href="/reports/cloth/"' dist/index.html && echo PASS || echo FAIL
```
Expected: `FAIL`.

- [ ] **Step 2: Create `src/components/v2/WorkList.astro`**

```astro
---
/**
 * "Selected work": every project in projectsData that has a visitUrl, in file
 * order. Shared with Mizuki's /projects/ page, so there's one list to maintain.
 */
import { projectsData } from "../../data/projects";

const work = projectsData.filter((p) => Boolean(p.visitUrl));
const year = new Date().getFullYear();
---

<section id="work" class="work" aria-labelledby="work-heading">
	<h2 id="work-heading" class="label">Selected work</h2>
	<ul>
		{
			work.map((item) => (
				<li>
					<a href={item.visitUrl}>
						<span class="title">{item.title}</span>
						<span class="tags">{item.techStack.slice(0, 3).join(" · ")}</span>
						<span class="arrow" aria-hidden="true">→</span>
					</a>
				</li>
			))
		}
	</ul>
	<footer>
		<a href="https://github.com/hoangchristopher" target="_blank" rel="noopener">GitHub ↗</a>
		<span>© {year} Christopher Hoang</span>
	</footer>
</section>

<style>
	.work {
		padding: clamp(4rem, 12vh, 8rem) var(--v2-inset) 3rem;
	}

	.label {
		margin: 0 0 2rem;
		font-size: 0.75rem;
		font-weight: 500;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: var(--v2-text-muted);
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
		border-top: 1px solid var(--v2-line);
	}

	li a {
		display: grid;
		grid-template-columns: 1fr auto auto;
		align-items: baseline;
		gap: 1.5rem;
		padding: 1.4rem 0;
		border-bottom: 1px solid var(--v2-line);
	}

	.title {
		font-family: var(--v2-font-display);
		font-weight: 700;
		font-size: clamp(1.25rem, 2.2vw, 2rem);
		letter-spacing: -0.03em;
		color: var(--v2-text);
		transition: color 160ms ease;
	}

	.tags {
		font-size: 0.875rem;
		color: var(--v2-text-muted);
	}

	.arrow {
		color: var(--v2-text-muted);
		transition: transform 160ms ease, color 160ms ease;
	}

	li a:hover .title,
	li a:focus-visible .title {
		color: var(--v2-reveal);
	}

	li a:hover .arrow,
	li a:focus-visible .arrow {
		color: var(--v2-text);
		transform: translateX(4px);
	}

	footer {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		margin-top: clamp(4rem, 10vh, 6rem);
		font-size: 0.875rem;
		color: var(--v2-text-muted);
	}

	footer a:hover {
		color: var(--v2-text);
	}

	@media (max-width: 640px) {
		li a {
			grid-template-columns: 1fr auto;
			gap: 0.35rem 1rem;
		}

		.tags {
			grid-row: 2;
		}

		.arrow {
			grid-row: 1;
			grid-column: 2;
		}
	}
</style>
```

- [ ] **Step 3: Update `src/pages/index.astro`**

```astro
---
/**
 * hoang.gg v2 homepage prototype (branch `v2`).
 * Spec: docs/superpowers/specs/2026-12-18-hoang-gg-v2-homepage-design.md
 */
import Hero from "../components/v2/Hero.astro";
import Nav from "../components/v2/Nav.astro";
import WorkList from "../components/v2/WorkList.astro";
import V2Layout from "../layouts/V2Layout.astro";
---

<V2Layout>
	<Nav />
	<main>
		<Hero />
		<WorkList />
	</main>
</V2Layout>
```

- [ ] **Step 4: Run the check, and confirm every work link resolves to a built page**

```bash
pnpm astro build > /private/tmp/claude-501/s/813600116870/scratchpad/v2-build.log 2>&1; echo "exit $?"; \
grep -q 'id="work"' dist/index.html && grep -q 'href="/reports/cloth/"' dist/index.html && echo PASS || echo FAIL; \
for u in $(grep -oE 'href="/(reports|cs180)/[^"]+"' dist/index.html | sed 's/href="//;s/"$//'); do \
  test -f "dist${u}index.html" && echo "ok  $u" || echo "BROKEN $u"; done; \
grep -q 'github.com/hoangchristopher' dist/index.html && echo "GITHUB OK"
```
Expected: `exit 0`, `PASS`, seven `ok` lines and no `BROKEN`, then `GITHUB OK`.

- [ ] **Step 5: Commit**

```bash
git add src/components/v2/WorkList.astro src/pages/index.astro
git commit -m "Add v2 selected work list from projectsData

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Aperture intro and dev replay button

**Files:**
- Create: `src/components/v2/ApertureIntro.astro`
- Modify: `src/pages/index.astro`

**Interfaces:**
- Consumes:
  - the `<html>` class `intro-pending` and `window.__v2IntroStarted` (Task 1 head script),
  - the `sessionStorage` key `hoang-v2-intro-seen`.
- Produces:
  - `canvas#aperture-intro`,
  - the `<html>` class `intro-started`,
  - a window event listener for `v2:replay-intro` (a plain `Event`).

- [ ] **Step 1: Write the failing check**

```bash
pnpm astro build > /private/tmp/claude-501/s/813600116870/scratchpad/v2-build.log 2>&1; \
grep -q 'id="aperture-intro"' dist/index.html && echo PASS || echo FAIL
```
Expected: `FAIL`.

- [ ] **Step 2: Create `src/components/v2/ApertureIntro.astro`**

```astro
---
/**
 * Entrance: nine chromatic rays converge, then become the seams of an iris
 * that twists open to reveal the real page underneath.
 *
 * 0–100ms black · 100–550ms converge (linear, equal speed) · 550–1800ms open
 * (smoothstep) · then the overlay is removed. Page content stays in the DOM.
 * Whether it plays is decided pre-paint in V2Layout (class `intro-pending`).
 * Click or Esc skips. Replay: `?intro`, or the dev-only button (event `v2:replay-intro`).
 */
---

<canvas id="aperture-intro" aria-hidden="true"></canvas>

<style>
	#aperture-intro {
		position: fixed;
		inset: 0;
		z-index: 1000;
		display: none;
		width: 100%;
		height: 100%;
		cursor: pointer;
	}

	:global(html.intro-pending) #aperture-intro {
		display: block;
	}

	/* Solid black until the first canvas frame is drawn. */
	:global(html.intro-pending:not(.intro-started)) #aperture-intro {
		background: #000;
	}
</style>

<script>
	const N = 9;
	const RAY_COLORS = [
		"#ff4a55", "#ff9b42", "#ffe053",
		"#b3ec65", "#50e7a8", "#49d4ff",
		"#5985ff", "#8e65ff", "#dc67ef",
	];
	const T_BLACK = 100;
	const T_CONVERGE = 450;
	const T_OPEN = 1250;
	const T_TOTAL = T_BLACK + T_CONVERGE + T_OPEN;
	const FONT_WAIT_MAX = 500;
	const STORAGE_KEY = "hoang-v2-intro-seen";

	const clamp = (x: number) => Math.min(1, Math.max(0, x));
	const smoothstep = (x: number) => {
		x = clamp(x);
		return x * x * (3 - 2 * x);
	};

	const root = document.documentElement;
	const canvas = document.getElementById("aperture-intro") as HTMLCanvasElement | null;
	const ctx = canvas?.getContext("2d") ?? null;

	let raf = 0;
	let startTime = 0;
	let running = false;
	let w = 0;
	let h = 0;

	function resize() {
		if (!canvas || !ctx) return;
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		w = window.innerWidth;
		h = window.innerHeight;
		canvas.width = Math.round(w * dpr);
		canvas.height = Math.round(h * dpr);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	}

	function strokeRay(c: CanvasRenderingContext2D, color: string, x0: number, y0: number, x1: number, y1: number) {
		c.strokeStyle = color;
		c.shadowColor = color;
		c.beginPath();
		c.moveTo(x0, y0);
		c.lineTo(x1, y1);
		c.stroke();
	}

	function draw(t: number) {
		if (!ctx) return;
		ctx.clearRect(0, 0, w, h);
		ctx.fillStyle = "#000";

		if (t < T_BLACK) {
			ctx.fillRect(0, 0, w, h);
			return;
		}

		const cx = w / 2;
		const cy = h / 2;
		const distance = Math.hypot(cx, cy); // shared start radius (center to corner)
		const outer = Math.hypot(w, h); // seam endpoints well past the edges
		const q = clamp((t - T_BLACK) / T_CONVERGE);
		const p = smoothstep((t - T_BLACK - T_CONVERGE) / T_OPEN);
		const baseAngle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / N;
		const px = (a: number, r: number) => cx + Math.cos(a) * r;
		const py = (a: number, r: number) => cy + Math.sin(a) * r;

		ctx.lineWidth = 1.75;
		ctx.lineCap = "round";

		if (p <= 0) {
			// Convergence: every tip moves inward at the same absolute speed.
			ctx.fillRect(0, 0, w, h);
			ctx.shadowBlur = 10;
			const tip = distance * (1 - q);
			for (let i = 0; i < N; i++) {
				const a = baseAngle(i);
				strokeRay(ctx, RAY_COLORS[i], px(a, outer), py(a, outer), px(a, tip), py(a, tip));
			}
			ctx.shadowBlur = 0;
			return;
		}

		// Opening: black everywhere except a twisting 9-gon whose vertices are the ray tips.
		// At p = 1 its inradius (about 1.16 × distance) covers every corner.
		const radius = p * distance * 1.23;
		const twist = p * 1.05;
		const mask = new Path2D();
		mask.rect(0, 0, w, h);
		for (let i = 0; i < N; i++) {
			const a = baseAngle(i) + twist;
			if (i === 0) mask.moveTo(px(a, radius), py(a, radius));
			else mask.lineTo(px(a, radius), py(a, radius));
		}
		mask.closePath();
		ctx.shadowBlur = 0;
		ctx.fill(mask, "evenodd");

		const alpha = 1 - smoothstep((p - 0.55) / 0.45);
		if (alpha > 0) {
			ctx.save();
			ctx.clip(mask, "evenodd");
			ctx.globalAlpha = alpha;
			ctx.shadowBlur = 10;
			for (let i = 0; i < N; i++) {
				const a = baseAngle(i);
				const ai = a + twist;
				strokeRay(ctx, RAY_COLORS[i], px(ai, radius), py(ai, radius), px(a, outer), py(a, outer));
			}
			ctx.restore();
		}
	}

	function frame(now: number) {
		const t = now - startTime;
		draw(t);
		if (t >= T_TOTAL) finish();
		else raf = requestAnimationFrame(frame);
	}

	function onKey(e: KeyboardEvent) {
		if (e.key === "Escape") finish();
	}

	function finish() {
		cancelAnimationFrame(raf);
		running = false;
		window.removeEventListener("resize", resize);
		window.removeEventListener("keydown", onKey);
		ctx?.clearRect(0, 0, w, h);
		root.classList.remove("intro-pending", "intro-started");
		try {
			sessionStorage.setItem(STORAGE_KEY, "1");
		} catch {}
	}

	async function play() {
		if (!canvas || !ctx) {
			root.classList.remove("intro-pending");
			return;
		}
		if (running) return;
		running = true;
		(window as unknown as { __v2IntroStarted?: boolean }).__v2IntroStarted = true;
		root.classList.add("intro-pending");
		resize();
		window.addEventListener("resize", resize);
		window.addEventListener("keydown", onKey);

		// Give webfonts a brief chance so the reveal shows final type; never wait long.
		await Promise.race([
			document.fonts ? document.fonts.ready : Promise.resolve(),
			new Promise((r) => setTimeout(r, FONT_WAIT_MAX)),
		]);
		if (!running) return; // skipped while waiting

		root.classList.add("intro-started");
		startTime = performance.now();
		raf = requestAnimationFrame(frame);
	}

	canvas?.addEventListener("click", finish);
	window.addEventListener("v2:replay-intro", () => {
		if (running) finish();
		play();
	});

	if (root.classList.contains("intro-pending")) play();
</script>
```

- [ ] **Step 3: Update `src/pages/index.astro` (final version)**

```astro
---
/**
 * hoang.gg v2 homepage prototype (branch `v2`).
 * Spec: docs/superpowers/specs/2026-12-18-hoang-gg-v2-homepage-design.md
 */
import ApertureIntro from "../components/v2/ApertureIntro.astro";
import Hero from "../components/v2/Hero.astro";
import Nav from "../components/v2/Nav.astro";
import WorkList from "../components/v2/WorkList.astro";
import V2Layout from "../layouts/V2Layout.astro";

const isDev = import.meta.env.DEV;
---

<V2Layout>
	<ApertureIntro />
	<Nav />
	<main>
		<Hero />
		<WorkList />
	</main>

	{
		isDev && (
			<button
				type="button"
				class="dev-replay"
				onclick="window.dispatchEvent(new Event('v2:replay-intro'))"
			>
				Replay intro
			</button>
		)
	}
</V2Layout>

<style>
	.dev-replay {
		position: fixed;
		left: 1rem;
		bottom: 1rem;
		z-index: 50;
		padding: 0.45rem 0.8rem;
		border: 1px dashed #444;
		border-radius: 0;
		background: #000;
		color: #a7a7a7;
		font: 500 0.75rem var(--v2-font-text);
		cursor: pointer;
	}

	.dev-replay:hover {
		color: #f2f2f2;
		border-color: #888;
	}
</style>
```

- [ ] **Step 4: Run the check, and confirm the dev-only button is absent from production**

```bash
pnpm astro build > /private/tmp/claude-501/s/813600116870/scratchpad/v2-build.log 2>&1; echo "exit $?"; \
grep -q 'id="aperture-intro"' dist/index.html && echo PASS || echo FAIL; \
grep -q 'hoang-v2-intro-seen' dist/index.html && echo "HEAD SCRIPT OK"; \
echo "replay in prod: $(grep -c 'Replay intro' dist/index.html)"
```
Expected: `exit 0`, `PASS`, `HEAD SCRIPT OK`, `replay in prod: 0`.

- [ ] **Step 5: Confirm the button is present in dev**

```bash
pnpm astro dev --port 4399 > /private/tmp/claude-501/s/813600116870/scratchpad/v2-dev.log 2>&1 & DEV_PID=$!
for i in $(seq 1 30); do curl -s localhost:4399/ > /private/tmp/claude-501/s/813600116870/scratchpad/v2-dev.html && grep -q 'aperture-intro' /private/tmp/claude-501/s/813600116870/scratchpad/v2-dev.html && break; sleep 1; done
grep -c 'Replay intro' /private/tmp/claude-501/s/813600116870/scratchpad/v2-dev.html
kill $DEV_PID
```
Expected: `1`.

- [ ] **Step 6: Commit**

```bash
git add src/components/v2/ApertureIntro.astro src/pages/index.astro
git commit -m "Add nine-ray aperture intro and dev replay control

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Full verification and handoff to Christopher

**Files:** none changed, unless a check fails. If one fails, fix it in the file that owns the behavior and commit that fix separately.

**Interfaces:** Consumes everything above.

- [ ] **Step 1: Full production build (the same command CI runs)**

Run: `pnpm build > /private/tmp/claude-501/s/813600116870/scratchpad/v2-full.log 2>&1; echo "exit $?"`
Expected: `exit 0`.

- [ ] **Step 2: Type check, with no new errors**

```bash
pnpm astro check 2>&1 | grep -E " - .*error" | sed 's/\x1b\[[0-9;]*m//g' | cut -d: -f1 | sort | uniq -c
```
Expected: exactly these files and counts: `src/config.ts` 1, `src/components/index.ts` 1, `src/components/organisms/navigation/Navbar.astro` 2, `src/pages/reports/[...slug].astro` 2, `src/pages/reports/index.astro` 1. Nothing under `src/components/v2/`, `src/layouts/V2Layout.astro`, `src/pages/index.astro` or `src/data/projects.ts`.

- [ ] **Step 3: Route and output checks**

```bash
for p in "" about projects reports/raytracer reports/nerf reports/diffusion reports/cloth reports/stitching reports/rgb cs180/project2; do \
  test -f "dist/$p/index.html" && echo "ok  /$p" || echo "MISSING /$p"; done
grep -q 'data-no-swup' dist/index.html && echo "HOME IS V2"
echo "dev-only leaks: $(grep -cE 'Replay intro|Résumé' dist/index.html)"
```
Expected: all `ok`, `HOME IS V2`, `dev-only leaks: 0`.

- [ ] **Step 4: Browser checklist**

Start the dev server with `pnpm dev` and open the printed localhost URL. Run these in Chrome, using the Claude-in-Chrome tools if Christopher allows browser access; otherwise hand him this list:

1. **First load in a new tab:** pure black, then nine colored rays converge and the iris twists open over about 1.8 s. The page underneath doesn't move, and nothing is left on screen afterward. Links are clickable right after.
2. **Reload:** no intro (session flag). Load `/?intro`: the intro plays.
3. **Skip:** during the intro, a click skips it and so does Esc.
4. **Replay intro** button (dev): plays the intro again.
5. **Reduced motion:** turn on "Emulate CSS prefers-reduced-motion: reduce" in DevTools → Rendering, then open a new tab. There's no intro, and the cursor circle appears without growing.
6. **JavaScript off:** disable it in DevTools and reload. The page appears immediately and every link works.
7. **Cursor reveal:**
   - Moving over the name turns only the letters inside the circle blue; the background stays black.
   - Fast movement keeps up.
   - Scroll partway and resize the window, and the circle stays under the pointer.
   - Leaving the hero shrinks the circle away.
8. **Touch:** in DevTools device mode on an iPhone preset, tapping or dragging doesn't produce the blue circle.
9. **Keyboard:** Tab goes hoang.gg → Work → About → (dev: no stop on the Résumé placeholder) → Scroll to explore → seven work rows → GitHub, each with a visible focus outline. There are no stops inside the decorative copy.
10. **Layout:** no horizontal scrollbar at 1440×900, 1280×800, 768×1024 or 375×812. The name never overflows.
11. **Links:** Work scrolls to the list; About goes to `/about/` as a full page load (Mizuki styling is expected there). Cloth Simulator and Filters & Frequencies open real pages.

- [ ] **Step 5: Final git review (no push)**

```bash
git log --oneline main..v2
git status --short
```
Expected: the spec commit, the plan commit and the Task 1–6 commits. Only the pre-existing noise is uncommitted.

- [ ] **Step 6: Report to Christopher**

Report:
- the branch, the commits and the preview command (`pnpm dev`),
- the build and check results,
- the browser checklist results, including anything that failed,
- whether Task 1's fallback was used,
- the open decisions from the spec: right-side centerpiece, intro copy, logos, résumé file, Photography/Lab pages.

Don't merge, push or deploy.
