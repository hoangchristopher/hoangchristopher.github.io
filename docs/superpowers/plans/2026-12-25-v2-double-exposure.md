# v2 Double Exposure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the `/v2/` prototype with the handoff's "Double Exposure" homepage, with four v2 changes: hosted at `/v2/`, a 60–95 px text and photo reveal, a 140% saddle, and an 8-blade intro with an 8-sided logo.

**Architecture:**
- Copy the handoff's reference files into `public/portfolio-v3/`.
- Generate `src/pages/v2/index.astro` from the reference `index.html`, the same way the kit's `make_patch.py` does, minus the root-only metadata.
- Make the four changes as targeted edits to `main.js`, `style.css`, `surface.js` and `intro.js`.
- Delete the old v2 Astro components.

**Tech Stack:** Astro 6.0.4 (static), plain deferred JS and CSS, Node 24, pnpm 10.22.0, Python 3 (one-off import script), puppeteer-core with system Chrome (checks only).

**Spec:** `docs/superpowers/specs/2026-12-24-v2-double-exposure-design.md`. Source kit: `docs/hoang-gg-v3-deployment-handoff.md`.

## Global Constraints

- Work on the local branch `v2-double-exposure`, created from `main` at `14818e1`.
- **Never push, merge or deploy** without Christopher's explicit approval. Pushing `main` updates hoang.gg/v2/.
- **`/` stays Mizuki.** Don't move `[...page]`, don't change `Pagination.astro` or `robots.txt.ts`, and don't add a canonical tag pointing at `https://hoang.gg/`.
- **`/v2/` stays out of search:** it keeps `<meta name="robots" content="noindex,nofollow">`, and the sitemap already excludes `/v2/`.
- **Script order:** the 5 scripts stay classic deferred scripts in this order: `intro.js` → `surface.js` → `studies.js` → `features.js` → `main.js`. They share one global scope; never turn them into modules.
- **No other changes:** apart from the four approved changes, the reference's copy, layout and behavior don't change.
- **Reveal radius** (name and both photos): `clamp(innerWidth*.066, 60, 95)` px. The saddle's own accent radius in `surface.js` doesn't change.
- **Saddle:** desktop target is `.display-name` height × **1.40**, with the existing width cap.
- **Intro:**
  - 8 blades
  - palette `#ff4a55 #ff9b42 #ffe053 #b3ec65 #49d4ff #5985ff #8e65ff #dc67ef`, without mint `#50e7a8`
  - `OPEN_RADIUS 1.3`, `MAX_TWIST 1.05`, blade grays `[14, 22]`
  - `lineWidth 1.75`, `shadowBlur 10`
  - timing: 100 ms lead-in, 450 ms converge, 1,250 ms open, closing at 1,800 ms
  - keep the reference's triggers
- **Logo:** the `.iris` polygon `n = 8`.
- **`pnpm astro check`** must report exactly the 7 errors that already exist: `src/config.ts` 1, `src/components/index.ts` 1, `src/components/organisms/navigation/Navbar.astro` 2, `src/pages/reports/[...slug].astro` 2, `src/pages/reports/index.astro` 1.
- **Shorthand used in the commands:**
  - `$S` = `/private/tmp/claude-501/s/813600116870/scratchpad`
  - `$KIT` = `$S/v3kit/hoang-v3`, the verified, extracted kit
  - `$PUP` = `$PWD/node_modules/.pnpm/puppeteer-core@24.40.0/node_modules/puppeteer-core`
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## File map

| File | Status | Responsibility |
|---|---|---|
| `src/pages/v2/index.astro` | replace | Adapted reference page |
| `public/portfolio-v3/**` (17 files) | create | Runtime CSS, JS, fonts, marks, photos |
| `public/portfolio-v3/main.js` | edit (Task 3) | Reveal radius |
| `public/portfolio-v3/style.css` | edit (Task 3) | `--radius` token, kept in sync but unused |
| `public/portfolio-v3/surface.js` | edit (Task 2) | 140% saddle |
| `public/portfolio-v3/intro.js` | edit (Task 4) | 8-blade intro, 8-sided logo |
| `docs/hoang-v3-assets.md` | create | Asset credits (`SOURCES.md`) |
| `astro.config.mjs` | edit | Swup `ignore` rule for `/v2/` |
| `src/components/v2/*`, `src/layouts/V2Layout.astro` | delete | Old prototype |
| `package.json`, `pnpm-lock.yaml` | edit | Remove `@fontsource/montserrat` and `@fontsource/space-grotesk` |
| `docs/v2-future-improvements.md` | edit | Superseded note |
| `tests/v2/test-saddle.mjs` | create | Kit's saddle regression test, pointed at our `surface.js` |
| `docs/superpowers/specs/2026-12-24-v2-double-exposure-design.md` | edit (Task 3) | Correct §3.1: the radius lives in `main.js` |
| `$S/import-v3.py`, `$S/v2de-dist.mjs`, `$S/v2de-check.mjs` | throwaway | Import script, dist checks, headless checks |

---

### Task 1: Import the reference at /v2/

**Files:**
- Replace `src/pages/v2/index.astro`.
- Create `public/portfolio-v3/**` and `docs/hoang-v3-assets.md`.
- Modify `astro.config.mjs`, `package.json`, `pnpm-lock.yaml` and `docs/v2-future-improvements.md`.
- Delete `src/components/v2/` and `src/layouts/V2Layout.astro`.
- Throwaway: `$S/import-v3.py`, `$S/v2de-dist.mjs` and `$S/v2de-check.mjs`.

**Interfaces:**
- Produces:
  - the page at `/v2/` with `<body data-no-swup data-hoang-v2="double-exposure">`
  - assets at `/portfolio-v3/…`
  - `$S/v2de-check.mjs <pupDir> <origin> <groups>` with groups `nav,saddle,reveal,intro,session,full`, used by Tasks 2–5

- [ ] **Step 1: Make sure the verified kit exists**

```bash
S=/private/tmp/claude-501/s/813600116870/scratchpad
test -f $S/v3kit/hoang-v3/MANIFEST.sha256 && echo "kit present" || echo "MISSING"
```
If `MISSING`, re-run the extractor from §1 of `docs/hoang-gg-v3-deployment-handoff.md` inside `$S/v3kit`, using a copy of the doc. It checks the archive SHA-256 `cb823206…9624` and all 28 manifest hashes. Expected: `kit present`.

- [ ] **Step 2: Write the dist checker `$S/v2de-dist.mjs`**

```js
// Usage: node v2de-dist.mjs <dist dir>
import fs from "node:fs";
import path from "node:path";

const dist = path.resolve(process.argv[2] ?? "dist");
const ORDER = ["intro.js", "surface.js", "studies.js", "features.js", "main.js"];
const results = [];
const record = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`); };
const read = (p) => (fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "");
const walk = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)])) : []);

const html = read(path.join(dist, "v2/index.html"));
record("v2 page exists", html.length > 0);
record("v2 keeps noindex,nofollow", /<meta name="robots" content="noindex,nofollow">/.test(html));
record("v2 has no canonical link", !/rel="canonical"/.test(html));
record("v2 body opts out of Swup", /<body[^>]*data-no-swup[^>]*data-hoang-v2="double-exposure"/.test(html));
record("old v2 prototype markup gone", !html.includes("data-reveal-stage"));
// Astro also injects the site-wide Swup client (/assets/page.*.js); only the page's own scripts are ordered.
const scripts = [...html.matchAll(/<script[^>]*src="([^"]+)"[^>]*>/g)].map((m) => m[1]).filter((s) => s.startsWith("/portfolio-v3/"));
record("5 scripts in dependency order", JSON.stringify(scripts) === JSON.stringify(ORDER.map((n) => "/portfolio-v3/" + n)), JSON.stringify(scripts));

const assetDir = path.join(dist, "portfolio-v3");
const files = walk(assetDir);
record("17 runtime files under /portfolio-v3/", files.length === 17, String(files.length));
const refs = new Set([...html.matchAll(/(?:src|href)="(\/portfolio-v3\/[^"]+)"/g)].map((m) => m[1]));
for (const js of files.filter((f) => f.endsWith(".js"))) for (const m of read(js).matchAll(/'(\/portfolio-v3\/[^']+)'/g)) refs.add(m[1]);
for (const css of files.filter((f) => f.endsWith(".css")))
	for (const m of read(css).matchAll(/url\(["']?([^"')]+)["']?\)/g))
		if (!m[1].startsWith("data:")) refs.add("/" + path.relative(dist, path.resolve(path.dirname(css), m[1])).split(path.sep).join("/"));
const missing = [...refs].filter((r) => !fs.existsSync(path.join(dist, r)));
record("every referenced /portfolio-v3/ asset exists", refs.size > 0 && missing.length === 0, `${refs.size} refs, missing ${JSON.stringify(missing)}`);

const home = read(path.join(dist, "index.html"));
record("/ is still the Mizuki page", home.length > 0 && !home.includes("data-hoang-v2") && !home.includes("display-name"));
const sitemaps = walk(dist).filter((f) => /sitemap.*\.xml$/.test(path.basename(f)));
record("sitemap excludes /v2/", sitemaps.length > 0 && sitemaps.every((f) => !read(f).includes("/v2/")));
const routes = ["about", "projects", "timeline", "archive", "reports", "cs180/project2", "reports/raytracer", "reports/cloth", "reports/diffusion", "reports/nerf", "reports/stitching", "reports/rgb"];
const absent = routes.filter((r) => !fs.existsSync(path.join(dist, r, "index.html")));
record("existing routes still built", absent.length === 0, JSON.stringify(absent));

console.log(`\n${results.filter(Boolean).length}/${results.length} dist checks passed`);
process.exitCode = results.every(Boolean) ? 0 : 1;
```

- [ ] **Step 3: Run it against the current build and confirm it fails**

```bash
S=/private/tmp/claude-501/s/813600116870/scratchpad
pnpm build > $S/de-build.log 2>&1; echo "build exit $?"
node $S/v2de-dist.mjs dist | grep -E "^FAIL|dist checks passed"
```
Expected: `build exit 0`, plus FAIL lines for script order, the 17 runtime files, the body attribute and the "old prototype gone" check.

- [ ] **Step 4: Write the import script `$S/import-v3.py`**

```python
#!/usr/bin/env python3
"""Import the Double Exposure reference into /v2/. Adapted from the kit's make_patch.py.

Usage: python3 -I import-v3.py <kit dir> <repo dir>
Differences from make_patch.homepage(): keeps noindex, adds no canonical/og:url,
and marks the body data-hoang-v2 instead of data-hoang-home.
"""
import re
import sys
from pathlib import Path

KIT = Path(sys.argv[1]).resolve()
REPO = Path(sys.argv[2]).resolve()
REF = KIT / "reference"
PREFIX = "/portfolio-v3/"
ORDER = ["intro.js", "surface.js", "studies.js", "features.js", "main.js"]
UNUSED = {"frames/ray.webp", "frames/cloth.webp"}
ROBOTS = '<meta name="robots" content="noindex,nofollow">'


def assets():
    for path in sorted(REF.rglob("*")):
        name = path.relative_to(REF).as_posix()
        if not path.is_file() or name == "index.html" or name in UNUSED:
            continue
        data = path.read_bytes()
        if name in ("style.css", "intro.js", "type/OFL.txt"):
            data = b"\n".join(line.rstrip() for line in data.rstrip().splitlines()) + b"\n"
        if name in ORDER:
            # Images constructed by JS resolve against the document rather than the JS file.
            data = data.replace(b"'frames/", b"'/portfolio-v3/frames/")
        yield name, data


def page():
    src = (REF / "index.html").read_text(encoding="utf-8")
    if re.findall(r'<script src="([^"]+)" defer>', src) != ORDER:
        raise SystemExit("Unexpected script order. Review reference/index.html.")
    if src.count(ROBOTS) != 1 or src.count("<body>") != 1:
        raise SystemExit("Unexpected head/body markup")
    src = src.replace(ROBOTS, ROBOTS + '\n  <meta name="color-scheme" content="dark">')
    src = src.replace("<body>", '<body data-no-swup data-hoang-v2="double-exposure">')
    for prefix in ("type/", "marks/", "frames/", "style.css", *ORDER):
        for attr in ("src", "href"):
            src = src.replace(attr + '="' + prefix, attr + '="' + PREFIX + prefix)
    src = src.replace("<script src=", "<script is:inline src=")
    # No is:inline on <link>: Astro leaves public-path stylesheets alone, and astro check rejects it there.
    src = src.replace("<noscript><style>", "<noscript><style is:inline>")
    src = src.replace('      <div class="hero-bottom">', '''      <noscript>
        <p><a href="/projects/">Projects</a> · <a href="/reports/">Reports</a> · <a href="/timeline/">Experience</a></p>
      </noscript>
      <div class="hero-bottom">''')
    src = src.replace("#work,.resume-link,.choices,#replay,#menuButton", '#work,.hero-bottom,.affiliations,#sculpture,nav a[href="#work"],.skip,.resume-link,.choices,#replay,#menuButton')
    if ROBOTS not in src or "canonical" in src or src.count("<script is:inline") != 5:
        raise SystemExit("Unexpected metadata or scripts after adaptation")
    return src


files = list(assets())
if len(files) != 17:
    raise SystemExit(f"Expected 17 runtime files, got {len(files)}")
for name, data in files:
    out = REPO / "public" / "portfolio-v3" / name
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(data)
(REPO / "src" / "pages" / "v2" / "index.astro").write_text(page(), encoding="utf-8")
(REPO / "docs" / "hoang-v3-assets.md").write_bytes((KIT / "SOURCES.md").read_bytes())
print("Imported", len(files), "assets, the /v2/ page and asset credits")
```

- [ ] **Step 5: Run the import, then delete the old prototype and its font packages**

```bash
S=/private/tmp/claude-501/s/813600116870/scratchpad
python3 -I $S/import-v3.py $S/v3kit/hoang-v3 "$PWD"
git rm -rq src/components/v2 src/layouts/V2Layout.astro
grep -rln "fontsource/montserrat\|fontsource/space-grotesk" src || echo "no remaining imports"
pnpm remove @fontsource/montserrat @fontsource/space-grotesk > $S/de-remove.log 2>&1; echo "remove exit $?"
git status --short | grep -v "\.astro/\|DS_Store\|deploy-version\|hoang-gg-v3-deployment-handoff"
```
Expected:
- `Imported 17 assets, the /v2/ page and asset credits`
- `no remaining imports`
- `remove exit 0`
- status lists the new `public/portfolio-v3/`, `docs/hoang-v3-assets.md`, a modified `src/pages/v2/index.astro`, `package.json` and `pnpm-lock.yaml`, and the deleted v2 files.

- [ ] **Step 6: Point the future-improvements log at the new version**

In `docs/v2-future-improvements.md`, insert this after the `Related:` line (line 5), with one blank line before it:

```markdown
> **Superseded on 2026-12-24.** `/v2/` now serves the "Double Exposure" design. See the [spec](superpowers/specs/2026-12-24-v2-double-exposure-design.md) and [plan](superpowers/plans/2026-12-25-v2-double-exposure.md). Items below that refer to `src/components/v2/*` (Nav, Hero, WorkList, ApertureIntro) describe the retired prototype. Carry an item forward only after re-checking it against the new page.
```

- [ ] **Step 7: Write the headless checker `$S/v2de-check.mjs`**

Usage: `SHOTS=<dir> node v2de-check.mjs <pupDir> <origin> <comma-separated groups>`

```js
import { createRequire } from "node:module";
import path from "node:path";

const [pupDir, ORIGIN, GROUPS = "nav,saddle,reveal,intro,session,full"] = process.argv.slice(2);
const want = new Set(GROUPS.split(","));
const SHOTS = process.env.SHOTS ?? ".";
const puppeteer = createRequire(path.join(pupDir, "package.json"))(pupDir);
const results = [];
const record = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const SIZES = [[1440, 900], [1280, 680], [854, 820], [390, 844], [360, 640]];
const KNOWN_MIZUKI_404 = ["/fonts/ZenMaruGothic-Medium.woff2", "/fonts/loli.woff2", "/assets/desktop-banner/1.webp", "/assets/mobile-banner/1.webp"];
const allErrors = [];

async function open({ width = 1440, height = 900, reduced = false, seen = true, fake = false, url = "/v2/", wait = "networkidle0" } = {}) {
	const ctx = await browser.createBrowserContext();
	const page = await ctx.newPage();
	page.on("pageerror", (e) => allErrors.push(`pageerror ${url}: ${e}`));
	page.on("response", (r) => {
		const u = new URL(r.url());
		if (u.origin === ORIGIN && r.status() >= 400 && !KNOWN_MIZUKI_404.includes(u.pathname)) allErrors.push(`${r.status()} ${u.pathname}`);
	});
	await page.setViewport(width < 700 ? { width, height, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width, height });
	if (reduced) await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
	if (seen) await page.evaluateOnNewDocument(() => { try { sessionStorage.setItem("apertureShown", "1"); } catch {} });
	if (fake) await page.evaluateOnNewDocument(() => {
		let now = 0;
		const queue = [];
		performance.now = () => now;
		window.requestAnimationFrame = (cb) => { queue.push(cb); return queue.length; };
		window.cancelAnimationFrame = () => {};
		window.__advance = (ms) => { now = ms; for (const cb of queue.splice(0)) cb(now); };
	});
	await page.goto(ORIGIN + url, { waitUntil: wait });
	return { ctx, page };
}

// Was #aperture visible at any point during the next `ms` milliseconds?
const sawAperture = (page, ms) => page.evaluate((ms) => new Promise((done) => {
	const end = performance.now() + ms;
	let seen = false;
	(function tick() {
		const a = document.getElementById("aperture");
		if (a && !a.hidden) seen = true;
		if (performance.now() >= end) done(seen); else setTimeout(tick, 30);
	})();
}), ms);

// Drawn-pixel bounds of the hero saddle (#mesh) and the name, in viewport px.
const measureSaddle = (page) => page.evaluate(() => {
	const c = document.getElementById("mesh");
	const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
	let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
	for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
		if (d[(y * c.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
	}
	const r = c.getBoundingClientRect(), k = r.width / c.width;
	const name = document.querySelector(".display-name:not(.colored)");
	const range = document.createRange(); range.selectNodeContents(name);
	const t = range.getBoundingClientRect();
	return {
		mesh: { left: r.left + x0 * k, top: r.top + y0 * k, right: r.left + (x1 + 1) * k, bottom: r.top + (y1 + 1) * k, width: (x1 - x0 + 1) * k, height: (y1 - y0 + 1) * k },
		canvas: { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height },
		nameHeight: name.getBoundingClientRect().height,
		nameText: { left: t.left, top: t.top, right: t.right, bottom: t.bottom },
	};
});
const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

// Parse "ellipse(RXpx RYpx at Xpx Ypx)" from an element's clip-path; returns the radius in CSS px.
const readClip = (page, selector) => page.evaluate((selector) => {
	const el = document.querySelector(selector);
	const m = /ellipse\(([\d.]+)px ([\d.]+)px at ([\d.-]+)px ([\d.-]+)px\)/.exec(el.style.clipPath);
	if (!m) return null;
	const b = el.getBoundingClientRect(), sx = el.offsetWidth / (b.width || 1), sy = el.offsetHeight / (b.height || 1);
	return { r: +m[1] / sx, x: b.left + +m[3] / sx, y: b.top + +m[4] / sy };
}, selector);
const textCenter = (page) => page.evaluate(() => {
	const range = document.createRange(); range.selectNodeContents(document.querySelector(".display-name:not(.colored)"));
	const t = range.getBoundingClientRect(); return { x: (t.left + t.right) / 2, y: (t.top + t.bottom) / 2 };
});

// Pixel classes on the intro canvas.
const PALETTE = ["#ff4a55", "#ff9b42", "#ffe053", "#b3ec65", "#49d4ff", "#5985ff", "#8e65ff", "#dc67ef"];
const introPixels = (page) => page.evaluate((palette) => {
	const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
	const near = (d, i, c) => Math.abs(d[i] - c[0]) <= 30 && Math.abs(d[i + 1] - c[1]) <= 30 && Math.abs(d[i + 2] - c[2]) <= 30 && d[i + 3] > 200;
	const c = document.getElementById("aperture");
	const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
	const mint = hex("#50e7a8"), cols = palette.map(hex), counts = cols.map(() => 0);
	let mintCount = 0, blade = 0;
	for (let i = 0; i < d.length; i += 4) {
		if (near(d, i, mint)) mintCount++;
		cols.forEach((col, k) => { if (near(d, i, col)) counts[k]++; });
		if (d[i + 3] > 200 && d[i] === d[i + 1] && d[i + 1] === d[i + 2] && d[i] >= 8 && d[i] <= 26) blade++;
	}
	return { mint: mintCount, counts, bladeShare: blade / (d.length / 4) };
}, PALETTE);

try {
	if (want.has("nav")) {
		// Swup must never take over a visit to /v2/: forward, Back and Forward all load the full document.
		const { ctx, page } = await open({ url: "/about/" });
		const isV2 = () => page.evaluate(() => ({
			path: location.pathname,
			v2: document.body.dataset.hoangV2 === "double-exposure",
			bars: document.querySelectorAll("#bar").length,
			meshes: document.querySelectorAll("canvas#mesh").length,
		}));
		await Promise.all([
			page.waitForNavigation({ waitUntil: "networkidle0", timeout: 8000 }).catch(() => null),
			page.evaluate(() => { const a = document.createElement("a"); a.href = "/v2/"; document.querySelector("main").append(a); a.click(); }),
		]);
		await sleep(500);
		let s = await isV2();
		record("Mizuki → /v2/ link loads the full v2 document", s.path === "/v2/" && s.v2 && s.bars === 1 && s.meshes === 1, JSON.stringify(s));
		await page.goBack({ waitUntil: "networkidle0" }); await sleep(300);
		s = await isV2();
		record("Back returns to the Mizuki page", s.path === "/about/" && !s.v2, JSON.stringify(s));
		await page.goForward({ waitUntil: "networkidle0" }); await sleep(500);
		s = await isV2();
		record("Forward reloads one v2 document (one header, one mesh)", s.path === "/v2/" && s.v2 && s.bars === 1 && s.meshes === 1, JSON.stringify(s));
		await ctx.close();
	}

	if (want.has("saddle")) {
		for (const [w, h] of SIZES.filter(([w]) => w >= 700)) {
			const { ctx, page } = await open({ width: w, height: h });
			await sleep(4000); // past the post-load accent sweep
			const m = await measureSaddle(page);
			const ratio = m.mesh.height / m.nameHeight;
			const capped = m.mesh.width >= 0.87 * m.canvas.width || m.mesh.height >= 0.94 * m.canvas.height;
			record(`${w}×${h}: saddle 140% ± 2% of name (or capped)`, (ratio >= 1.372 && ratio <= 1.428) || (capped && ratio < 1.372), `ratio ${ratio.toFixed(3)}${capped ? " (capped)" : ""}`);
			const inside = m.mesh.left >= m.canvas.left + 1 && m.mesh.right <= m.canvas.right - 1 && m.mesh.top >= m.canvas.top + 1 && m.mesh.bottom <= m.canvas.bottom - 1;
			record(`${w}×${h}: saddle inside #mesh, clear of the name`, inside && !overlaps(m.mesh, m.nameText), JSON.stringify({ mesh: m.mesh, canvas: m.canvas }));
			await page.screenshot({ path: `${SHOTS}/de-saddle-${w}.png` });
			await ctx.close();
		}
	}

	if (want.has("reveal")) {
		const { ctx, page } = await open({ width: 1440, height: 900 });
		let c = await textCenter(page);
		await page.mouse.move(c.x, c.y, { steps: 4 }); await sleep(200);
		let clip = await readClip(page, ".display-name.colored");
		record("1440: name reveal radius 95px, centered on pointer", clip && Math.abs(clip.r - 95) < 0.6 && Math.hypot(clip.x - c.x, clip.y - c.y) < 1.5, JSON.stringify(clip));
		await page.screenshot({ path: `${SHOTS}/de-reveal-1440.png` });
		await page.evaluate(() => window.scrollTo(0, 120));
		await page.setViewport({ width: 1280, height: 800 }); await sleep(400);
		c = await textCenter(page);
		await page.mouse.move(c.x + 1, c.y + 1); await page.mouse.move(c.x, c.y); await sleep(200);
		clip = await readClip(page, ".display-name.colored");
		record("after scroll + resize to 1280: radius 84.5px, still aligned", clip && Math.abs(clip.r - 84.48) < 0.6 && Math.hypot(clip.x - c.x, clip.y - c.y) < 1.5, JSON.stringify(clip));
		await page.evaluate(() => document.querySelector(".lens.wide").scrollIntoView({ block: "center" })); await sleep(800);
		const p = await page.evaluate(() => { const b = document.querySelector(".lens.wide").getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
		await page.mouse.move(p.x, p.y, { steps: 4 }); await sleep(200);
		clip = await readClip(page, ".lens.wide .color-layer");
		record("photo reveal uses the same radius (84.5px at 1280)", clip && Math.abs(clip.r - 84.48) < 0.6, JSON.stringify(clip));
		await page.screenshot({ path: `${SHOTS}/de-reveal-photo.png` });
		await ctx.close();
	}

	if (want.has("intro")) {
		const { ctx, page } = await open({ width: 1440, height: 900, fake: true, url: "/v2/?intro=1" });
		let mint = 0;
		for (const t of [450, 800, 1150]) {
			await page.evaluate((t) => window.__advance(t), t);
			const px = await introPixels(page);
			mint += px.mint;
			if (t === 450) record("450ms: all 8 ray colors present", px.counts.every((n) => n >= 20), JSON.stringify(px.counts));
			else record(`${t}ms: gray blades visible`, px.bladeShare >= 0.02, `blade share ${(px.bladeShare * 100).toFixed(1)}%`);
			await page.screenshot({ path: `${SHOTS}/de-intro-${t}.png` });
		}
		record("no mint #50e7a8 pixels in any frame", mint === 0, `mint px ${mint}`);
		await page.evaluate(() => window.__advance(1800));
		record("intro closes at 1800ms", await page.evaluate(() => document.getElementById("aperture").hidden));
		const icon = await page.evaluate(() => document.querySelector('link[rel="icon"]')?.href.slice(0, 22));
		record("favicon generated from the .iris logo", icon === "data:image/png;base64,", String(icon));
		await page.evaluate(() => document.querySelector("#replay").scrollIntoView({ block: "center" }));
		await page.screenshot({ path: `${SHOTS}/de-logo-footer.png` });
		await ctx.close();
	}

	if (want.has("session")) {
		{
			const { ctx, page } = await open({ seen: false, wait: "domcontentloaded" });
			const played = await sawAperture(page, 600); await sleep(2200);
			const closed = await page.evaluate(() => document.getElementById("aperture").hidden);
			record("fresh session plays the intro, then clears", played && closed);
			await page.reload({ waitUntil: "domcontentloaded" });
			record("reload in the same session skips it", !(await sawAperture(page, 600)));
			await page.goto(ORIGIN + "/v2/?intro=1", { waitUntil: "domcontentloaded" });
			record("?intro=1 forces it", await sawAperture(page, 600));
			await sleep(2200);
			await page.evaluate(() => document.querySelector("#replay").scrollIntoView({ block: "center" }));
			await page.click("#replay");
			record("footer replay plays it", await sawAperture(page, 400));
			await ctx.close();
		}
		{
			const { ctx, page } = await open({ seen: false, url: "/v2/#work", wait: "domcontentloaded" });
			record("deep link (#work) skips it", !(await sawAperture(page, 600)));
			await ctx.close();
		}
		{
			const { ctx, page } = await open({ seen: false, reduced: true, wait: "domcontentloaded" });
			record("reduced motion skips it and hides replay", !(await sawAperture(page, 600)) && (await page.evaluate(() => document.getElementById("replay").hidden)));
			await ctx.close();
		}
		{
			const { ctx, page } = await open({ seen: false, wait: "domcontentloaded" });
			await page.waitForFunction(() => !document.getElementById("aperture").hidden, { timeout: 2000 });
			await page.keyboard.press("Shift"); await sleep(100);
			record("a key press skips it", await page.evaluate(() => document.getElementById("aperture").hidden));
			await ctx.close();
		}
	}

	if (want.has("full")) {
		for (const [w, h] of SIZES) {
			const { ctx, page } = await open({ width: w, height: h });
			await sleep(1500);
			const s = await page.evaluate(() => {
				const top = (sel) => document.querySelector(sel).getBoundingClientRect().top;
				return {
					overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
					order: [".display-name:not(.colored)", ".bio-line", ".affiliations", "#sculpture", ".features"].map(top),
				};
			});
			record(`${w}×${h}: no horizontal scroll`, !s.overflow);
			if (w < 700) record(`${w}×${h}: order identity, role, affiliations, mesh, icons`, s.order.every((v, i, a) => i === 0 || v > a[i - 1]), JSON.stringify(s.order.map(Math.round)));
			await page.screenshot({ path: `${SHOTS}/de-${w}x${h}.png` });
			await ctx.close();
		}
		const { ctx, page } = await open({ width: 1440, height: 900 });
		await sleep(1500);
		const dialog = () => page.evaluate(() => ({ open: document.getElementById("detail").open, text: document.getElementById("detail").textContent.replace(/\s+/g, " ").slice(0, 400) }));
		for (const [sel, expect] of [['.feature[data-project="ray"]', "Ray Tracer"], ['.feature[data-project="cloth"]', "Cloth"], ['[data-org="visa"]', "Visa"], ["nav .resume-link", "Print / Save PDF"]]) {
			await page.click(sel); await sleep(500);
			const d = await dialog();
			record(`${sel} opens its dialog`, d.open && d.text.includes(expect), d.text.slice(0, 80));
			if (sel === '.feature[data-project="ray"]') await page.screenshot({ path: `${SHOTS}/de-dialog-ray.png` });
			await page.keyboard.press("Escape"); await sleep(400);
			const after = await page.evaluate((sel) => ({ open: document.getElementById("detail").open, focus: document.activeElement === document.querySelector(sel) }), sel);
			record(`Escape closes ${sel} and restores focus`, !after.open && after.focus, JSON.stringify(after));
		}
		for (const sel of ["#mesh", "#cloth-icon"]) {
			const b = await page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
			await page.mouse.move(b.x, b.y); await page.mouse.down();
			await page.mouse.move(b.x + 40, b.y + 20, { steps: 10 }); await page.mouse.up(); await sleep(400);
			record(`dragging ${sel} keeps the homepage open`, !(await dialog()).open);
		}
		await ctx.close();
		record("no page errors or failed same-origin requests", allErrors.length === 0, JSON.stringify(allErrors.slice(0, 5)));
	}
} catch (e) {
	console.log("SCRIPT ERROR:", e);
	results.push(false);
} finally {
	await browser.close();
	console.log(`\n${results.filter(Boolean).length}/${results.length} checks passed`);
}
```

- [ ] **Step 8: Build and run the dist checks and the `nav` group, before adding the Swup rule**

```bash
S=/private/tmp/claude-501/s/813600116870/scratchpad; PUP="$PWD/node_modules/.pnpm/puppeteer-core@24.40.0/node_modules/puppeteer-core"
pnpm build > $S/de-build.log 2>&1; echo "build exit $?"
node $S/v2de-dist.mjs dist | grep -E "^FAIL|dist checks passed"
(pnpm astro preview --port 4398 > $S/de-preview.log 2>&1 & echo $! > $S/preview.pid); for i in $(seq 1 30); do curl -s -o /dev/null localhost:4398/v2/ && break; sleep 1; done
SHOTS=$S/shots node $S/v2de-check.mjs "$PUP" http://localhost:4398 nav | cut -c1-200
pkill -P $(cat $S/preview.pid); kill $(cat $S/preview.pid); sleep 1
```
Expected:
- `build exit 0` and `11/11 dist checks passed`.
- At least one `nav` check FAILs. Without the rule, Swup swaps only `<main>`, so `data-hoang-v2` is missing or there are two headers.

If the `nav` group already passes at this point, note it in the report and continue: the rule is still required by the spec.

- [ ] **Step 9: Add the Swup rule in `astro.config.mjs`**

Replace:
```js
			globalInstance: true,
```
with:
```js
			globalInstance: true,
			// /v2/ is a standalone document with its own header and scripts; always load it fully.
			ignore: (url) => new URL(url, location.href).pathname.startsWith("/v2/"),
```

- [ ] **Step 10: Rebuild and rerun; type-check**

```bash
S=/private/tmp/claude-501/s/813600116870/scratchpad; PUP="$PWD/node_modules/.pnpm/puppeteer-core@24.40.0/node_modules/puppeteer-core"
pnpm build > $S/de-build.log 2>&1; echo "build exit $?"
node $S/v2de-dist.mjs dist | grep -E "^FAIL|dist checks passed"
(pnpm astro preview --port 4398 > $S/de-preview.log 2>&1 & echo $! > $S/preview.pid); for i in $(seq 1 30); do curl -s -o /dev/null localhost:4398/v2/ && break; sleep 1; done
SHOTS=$S/shots node $S/v2de-check.mjs "$PUP" http://localhost:4398 nav | cut -c1-200
pkill -P $(cat $S/preview.pid); kill $(cat $S/preview.pid); sleep 1
pnpm astro check 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E " - error" | cut -d: -f1 | sort | uniq -c
```
Expected:
- `build exit 0`
- `11/11 dist checks passed`
- `3/3 checks passed`
- exactly the 7 errors listed in Global Constraints

- [ ] **Step 11: Commit**

```bash
git add src/pages/v2/index.astro public/portfolio-v3 docs/hoang-v3-assets.md astro.config.mjs package.json pnpm-lock.yaml docs/v2-future-improvements.md
git add -u src/components/v2 src/layouts/V2Layout.astro
git status --short | grep -v "\.astro/\|DS_Store\|deploy-version\|hoang-gg-v3-deployment-handoff"
git commit -m "Serve the Double Exposure design at /v2/

Imports the verified handoff reference into public/portfolio-v3/ and
adapts its page for /v2/ (noindex, no canonical). Retires the old v2
prototype components and their font packages, and makes Swup load /v2/
as a full document.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Saddle regression test and the 140% saddle

**Files:**
- Create: `tests/v2/test-saddle.mjs`
- Modify: `public/portfolio-v3/surface.js` (the `resize()` target)

**Interfaces:**
- Consumes `$S/v2de-check.mjs` (group `saddle`) from Task 1.
- Produces `node tests/v2/test-saddle.mjs`, which Task 5 reruns.

- [ ] **Step 1: Copy the kit's test and point it at our file**

```bash
S=/private/tmp/claude-501/s/813600116870/scratchpad
mkdir -p tests/v2
sed "s#new URL('../reference/surface.js',import.meta.url)#new URL('../../public/portfolio-v3/surface.js',import.meta.url)#" $S/v3kit/hoang-v3/tools/test-saddle.mjs > tests/v2/test-saddle.mjs
grep -c "public/portfolio-v3/surface.js" tests/v2/test-saddle.mjs
node tests/v2/test-saddle.mjs > $S/de-saddle-test.log 2>&1; echo "saddle test exit $?"; tail -3 $S/de-saddle-test.log
```
Expected: `1`, then `saddle test exit 0` with its result table. This is the unedited baseline.

- [ ] **Step 2: Run the browser `saddle` group and confirm it fails at 120%**

```bash
S=/private/tmp/claude-501/s/813600116870/scratchpad; PUP="$PWD/node_modules/.pnpm/puppeteer-core@24.40.0/node_modules/puppeteer-core"
(pnpm astro preview --port 4398 > $S/de-preview.log 2>&1 & echo $! > $S/preview.pid); for i in $(seq 1 30); do curl -s -o /dev/null localhost:4398/v2/ && break; sleep 1; done
SHOTS=$S/shots node $S/v2de-check.mjs "$PUP" http://localhost:4398 saddle | cut -c1-160
pkill -P $(cat $S/preview.pid); kill $(cat $S/preview.pid); sleep 1
```
Expected: the `140% ± 2%` lines FAIL with a ratio of about `1.20`.

- [ ] **Step 3: Change the target in `public/portfolio-v3/surface.js`**

Replace (one occurrence):
```js
$('.display-name').getBoundingClientRect().height*1.20
```
with:
```js
$('.display-name').getBoundingClientRect().height*1.40
```

- [ ] **Step 4: Rebuild and rerun the `saddle` group**

```bash
S=/private/tmp/claude-501/s/813600116870/scratchpad; PUP="$PWD/node_modules/.pnpm/puppeteer-core@24.40.0/node_modules/puppeteer-core"
pnpm build > $S/de-build.log 2>&1; echo "build exit $?"
(pnpm astro preview --port 4398 > $S/de-preview.log 2>&1 & echo $! > $S/preview.pid); for i in $(seq 1 30); do curl -s -o /dev/null localhost:4398/v2/ && break; sleep 1; done
SHOTS=$S/shots node $S/v2de-check.mjs "$PUP" http://localhost:4398 saddle | cut -c1-200
pkill -P $(cat $S/preview.pid); kill $(cat $S/preview.pid); sleep 1
```
Expected: `6/6 checks passed`, two checks at each of 1440×900, 1280×680 and 854×820.

**Only if** an "inside #mesh" check fails because the saddle reaches the canvas edge, add the height cap from spec §3.2. In `surface.js`, replace:
```js
view.scale=Math.min(target/(b-t),w*.89/(r-l));
```
with:
```js
view.scale=Math.min(target/(b-t),w*.89/(r-l),h*.96/(b-t));
```
Then repeat this step. The ratio check accepts `(capped)` sizes. Record which sizes were capped for the report.

- [ ] **Step 5: Rerun the regression test**

```bash
node tests/v2/test-saddle.mjs > /private/tmp/claude-501/s/813600116870/scratchpad/de-saddle-test.log 2>&1; echo "saddle test exit $?"
```
Expected: `saddle test exit 0`.

- [ ] **Step 6: Look at the result**

Read `$S/shots/de-saddle-1440.png`. The saddle should be larger than in the reference, clear of `CHRISTOPHER` / `HOANG.`, and not clipped.

- [ ] **Step 7: Commit**

```bash
git add tests/v2/test-saddle.mjs public/portfolio-v3/surface.js
git commit -m "Enlarge the v2 saddle to 140% of the name and add the saddle regression test

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Smaller text and photo reveal

**Files:**
- Modify: `public/portfolio-v3/main.js` (`mask()`)
- Modify: `public/portfolio-v3/style.css` (`--radius`)
- Modify: `docs/superpowers/specs/2026-12-24-v2-double-exposure-design.md` (§3.1)

- [ ] **Step 1: Run the `reveal` group and confirm it fails**

```bash
S=/private/tmp/claude-501/s/813600116870/scratchpad; PUP="$PWD/node_modules/.pnpm/puppeteer-core@24.40.0/node_modules/puppeteer-core"
(pnpm astro preview --port 4398 > $S/de-preview.log 2>&1 & echo $! > $S/preview.pid); for i in $(seq 1 30); do curl -s -o /dev/null localhost:4398/v2/ && break; sleep 1; done
SHOTS=$S/shots node $S/v2de-check.mjs "$PUP" http://localhost:4398 reveal | cut -c1-160
pkill -P $(cat $S/preview.pid); kill $(cat $S/preview.pid); sleep 1
```
Expected: all three checks FAIL, with radius `135.36` at 1440 and `120.32` at 1280.

- [ ] **Step 2: Change the radius in `public/portfolio-v3/main.js`**

Replace (one occurrence):
```js
const r=clamp(innerWidth*.094,75,155);
```
with:
```js
const r=clamp(innerWidth*.066,60,95);
```

- [ ] **Step 3: Keep the unused CSS token in sync in `public/portfolio-v3/style.css`**

Replace (one occurrence) `--radius:clamp(76px,9.4vw,155px)` with `--radius:clamp(60px,6.6vw,95px)`.

- [ ] **Step 4: Correct spec §3.1**

In `docs/superpowers/specs/2026-12-24-v2-double-exposure-design.md`, replace the item 1 bullet under "## 3. The four v2 changes" with:

```markdown
1. **Reveal radius (`main.js` `mask()`).** Change `const r=clamp(innerWidth*.094,75,155)` to `const r=clamp(innerWidth*.066,60,95)`. That is 60–95 px, or 95 px at 1440 wide.
   - This one radius clips the name and both Hakone photos.
   - `style.css` defines `--radius:clamp(76px,9.4vw,155px)` but never reads it. Change it to `clamp(60px,6.6vw,95px)` so the two stay in sync.
   - The saddle's blue accent radius in `surface.js` (`clamp(scale*1.04, 48|75, 159)`) doesn't change.
```

- [ ] **Step 5: Rebuild and rerun**

```bash
S=/private/tmp/claude-501/s/813600116870/scratchpad; PUP="$PWD/node_modules/.pnpm/puppeteer-core@24.40.0/node_modules/puppeteer-core"
pnpm build > $S/de-build.log 2>&1; echo "build exit $?"
(pnpm astro preview --port 4398 > $S/de-preview.log 2>&1 & echo $! > $S/preview.pid); for i in $(seq 1 30); do curl -s -o /dev/null localhost:4398/v2/ && break; sleep 1; done
SHOTS=$S/shots node $S/v2de-check.mjs "$PUP" http://localhost:4398 reveal | cut -c1-200
pkill -P $(cat $S/preview.pid); kill $(cat $S/preview.pid); sleep 1
```
Expected: `build exit 0` and `3/3 checks passed`. Read `$S/shots/de-reveal-1440.png`: a small blue patch inside the outlined letters, with black space staying black.

- [ ] **Step 6: Commit**

```bash
git add public/portfolio-v3/main.js public/portfolio-v3/style.css docs/superpowers/specs/2026-12-24-v2-double-exposure-design.md
git commit -m "Shrink the v2 name and photo reveal to 60-95px

The radius is computed in main.js mask(); the CSS --radius token was
unused and is kept in sync. Spec 3.1 corrected accordingly.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: 8-blade intro and 8-sided logo

**Files:**
- Modify: `public/portfolio-v3/intro.js` (`symbol()` polygon count; the palette and `draw()` inside `playIntro()`)

- [ ] **Step 1: Run the `intro` and `session` groups and confirm `intro` fails**

```bash
S=/private/tmp/claude-501/s/813600116870/scratchpad; PUP="$PWD/node_modules/.pnpm/puppeteer-core@24.40.0/node_modules/puppeteer-core"
(pnpm astro preview --port 4398 > $S/de-preview.log 2>&1 & echo $! > $S/preview.pid); for i in $(seq 1 30); do curl -s -o /dev/null localhost:4398/v2/ && break; sleep 1; done
SHOTS=$S/shots node $S/v2de-check.mjs "$PUP" http://localhost:4398 intro,session | cut -c1-160
pkill -P $(cat $S/preview.pid); kill $(cat $S/preview.pid); sleep 1
```
Expected:
- `intro`: the "gray blades visible" and "no mint" checks FAIL. The 9-ray version has no blades and draws a mint ray.
- `session`: all 7 checks PASS. They check the reference's triggers, which must keep working unchanged.

- [ ] **Step 2: Change the logo to 8 sides**

In `public/portfolio-v3/intro.js`, replace (one occurrence):
```js
  const n=9;
```
with:
```js
  const n=8;
```

- [ ] **Step 3: Replace the palette and `draw()` with the 8-blade aperture**

In `public/portfolio-v3/intro.js`, replace this exact block, from `  const palette=` through `  draw(start)`:

```js
  const palette=['#ff4a55','#ff9b42','#ffe053','#b3ec65','#50e7a8','#49d4ff','#5985ff','#8e65ff','#dc67ef'];
  const start=performance.now();previousIntro=start;
  function draw(time){
    const t=time-start;
    if(t>=1800||motion.matches||document.hidden){closeAperture();return}
    const w=innerWidth,h=innerHeight,d=screenRatio();
    if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){
      c.width=Math.round(w*d);c.height=Math.round(h*d);g.setTransform(d,0,0,d,0,0)
    }
    const dist=Math.hypot(w,h)/2,q=clamp((t-100)/450),p=smooth((t-550)/1250);
    const r=p>0?p*dist*1.23:dist*(1-q);
    const vertices=palette.map((_,i)=>{
      const a=-PI/2+i*TAU/9;
      return [w/2+r*Math.cos(a+p*1.05),h/2+r*Math.sin(a+p*1.05),w/2+2.1*dist*Math.cos(a),h/2+2.1*dist*Math.sin(a)]
    });
    g.clearRect(0,0,w,h);g.save();g.beginPath();g.rect(0,0,w,h);
    if(p>0){g.moveTo(...vertices[0].slice(0,2));vertices.forEach(([x,y])=>g.lineTo(x,y));g.closePath()}
    g.clip('evenodd');g.fillStyle='#000';g.fillRect(0,0,w,h);
    g.lineWidth=1.55;g.globalAlpha=(1-smooth((p-.56)/.44));
    vertices.forEach(([x,y,X,Y],i)=>{g.strokeStyle=palette[i];g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()});
    g.restore();running=requestAnimationFrame(draw)
  }
  draw(start)
```

with:

```js
  // 8-blade camera aperture (ported from the retired v2 ApertureIntro). Mint #50e7a8 dropped.
  const palette=['#ff4a55','#ff9b42','#ffe053','#b3ec65','#49d4ff','#5985ff','#8e65ff','#dc67ef'];
  const N=palette.length,OPEN_RADIUS=1.3,MAX_TWIST=1.05,BLADE_GRAYS=[14,22];
  const start=performance.now();previousIntro=start;
  function strokeRay(color,x0,y0,x1,y1){g.strokeStyle=color;g.shadowColor=color;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()}
  function draw(time){
    const t=time-start;
    if(t>=1800||motion.matches||document.hidden){closeAperture();return}
    const w=innerWidth,h=innerHeight,d=screenRatio();
    if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){
      c.width=Math.round(w*d);c.height=Math.round(h*d);g.setTransform(d,0,0,d,0,0)
    }
    g.clearRect(0,0,w,h);g.fillStyle='#000';
    if(t<100){g.fillRect(0,0,w,h);running=requestAnimationFrame(draw);return}
    const cx=w/2,cy=h/2,dist=Math.hypot(cx,cy),outer=2*Math.hypot(w,h);
    const q=clamp((t-100)/450),p=smooth((t-550)/1250),twist=p*MAX_TWIST;
    const vertexAngle=k=>-PI/2+k*TAU/N+twist;
    // Blade edge k runs along the opening's side v_k -> v_{k+1}; at radius 0 every edge
    // passes through the center, where the converging rays arrive.
    const edgeAngle=k=>(vertexAngle(k)+vertexAngle(k+1))/2+PI/2;
    g.lineWidth=1.75;g.lineCap='round';
    if(p<=0){
      // Converge: each ray tip moves inward along its future blade edge.
      g.fillRect(0,0,w,h);g.shadowBlur=10;
      const tip=dist*(1-q);
      for(let k=0;k<N;k++){const a=edgeAngle(k);strokeRay(palette[k],cx+Math.cos(a)*outer,cy+Math.sin(a)*outer,cx+Math.cos(a)*tip,cy+Math.sin(a)*tip)}
      g.shadowBlur=0;running=requestAnimationFrame(draw);return
    }
    // Open: an 8-gon grows and twists; blades fill everything outside it.
    const radius=p*dist*OPEN_RADIUS;
    const vertex=k=>{const a=vertexAngle(((k%N)+N)%N);return [cx+Math.cos(a)*radius,cy+Math.sin(a)*radius]};
    const along=(pt,k)=>{const a=edgeAngle(k);return [pt[0]+Math.cos(a)*outer,pt[1]+Math.sin(a)*outer]};
    g.save();g.beginPath();g.rect(0,0,w,h);
    for(let k=0;k<N;k++){const [x,y]=vertex(k);if(k)g.lineTo(x,y);else g.moveTo(x,y)}
    g.closePath();g.clip('evenodd');g.shadowBlur=0;g.fillRect(0,0,w,h);
    const shade=1-smooth((p-.35)/.5); // gray early, pure black by p ~ .85
    for(let k=0;k<N;k++){
      const a=vertex(k+1),b=vertex(k+2),fa=along(a,k),fb=along(b,k+1),v=Math.round(BLADE_GRAYS[k%2]*shade);
      g.fillStyle='rgb('+v+','+v+','+v+')';
      g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(fb[0],fb[1]);g.lineTo(fa[0],fa[1]);g.closePath();g.fill()
    }
    const alpha=1-smooth((p-.55)/.45);
    if(alpha>0){
      g.globalAlpha=alpha;g.shadowBlur=10;
      for(let k=0;k<N;k++){const a=vertex(k),f=along(vertex(k+1),k);strokeRay(palette[k],a[0],a[1],f[0],f[1])}
    }
    g.restore();running=requestAnimationFrame(draw)
  }
  draw(start)
```

Do the replacement with a short Python script that asserts the old block occurs exactly once, rather than with `sed`.

- [ ] **Step 4: Static check, rebuild, rerun both groups**

```bash
S=/private/tmp/claude-501/s/813600116870/scratchpad; PUP="$PWD/node_modules/.pnpm/puppeteer-core@24.40.0/node_modules/puppeteer-core"
grep -c "const n=8;" public/portfolio-v3/intro.js; grep -c "50e7a8" public/portfolio-v3/intro.js
node --check public/portfolio-v3/intro.js && echo "syntax ok"
pnpm build > $S/de-build.log 2>&1; echo "build exit $?"
(pnpm astro preview --port 4398 > $S/de-preview.log 2>&1 & echo $! > $S/preview.pid); for i in $(seq 1 30); do curl -s -o /dev/null localhost:4398/v2/ && break; sleep 1; done
SHOTS=$S/shots node $S/v2de-check.mjs "$PUP" http://localhost:4398 intro,session | cut -c1-200
pkill -P $(cat $S/preview.pid); kill $(cat $S/preview.pid); sleep 1
```
Expected:
- `1`, then `1`. The remaining mint match is the comment.
- `syntax ok`
- `build exit 0`
- `13/13 checks passed`: 6 intro checks and 7 session checks.

- [ ] **Step 5: Look at the frames**

Read `$S/shots/de-intro-450.png`, `de-intro-800.png`, `de-intro-1150.png` and `de-logo-footer.png`. Check that:
- 8 colored rays converge
- 8 gray blades open with a twist, matching the retired v2 intro
- the footer and nav logo is an 8-sided aperture

- [ ] **Step 6: Commit**

```bash
git add public/portfolio-v3/intro.js
git commit -m "Use the 8-blade aperture intro and an 8-sided logo on v2

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Full verification and report

**Files:** none changed. If a check fails, fix it in the file that owns the behavior, rerun, and commit the fix separately.

- [ ] **Step 1: Tests, build, dist checks, type check**

```bash
S=/private/tmp/claude-501/s/813600116870/scratchpad
node tests/v2/test-saddle.mjs > $S/de-saddle-test.log 2>&1; echo "saddle test exit $?"
pnpm build > $S/de-build.log 2>&1; echo "build exit $?"
node $S/v2de-dist.mjs dist | grep -E "^FAIL|dist checks passed"
pnpm astro check 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E " - error" | cut -d: -f1 | sort | uniq -c
```
Expected:
- `saddle test exit 0`
- `build exit 0`
- `11/11 dist checks passed`
- exactly the 7 errors listed in Global Constraints

- [ ] **Step 2: Every headless group, plus the routes**

```bash
S=/private/tmp/claude-501/s/813600116870/scratchpad; PUP="$PWD/node_modules/.pnpm/puppeteer-core@24.40.0/node_modules/puppeteer-core"
rm -f $S/shots/de-*.png
(pnpm astro preview --port 4398 > $S/de-preview.log 2>&1 & echo $! > $S/preview.pid); for i in $(seq 1 30); do curl -s -o /dev/null localhost:4398/v2/ && break; sleep 1; done
SHOTS=$S/shots node $S/v2de-check.mjs "$PUP" http://localhost:4398 nav,saddle,reveal,intro,session,full | grep -E "^FAIL|SCRIPT ERROR|checks passed"
for r in / /about/ /projects/ /timeline/ /archive/ /v2/ /reports/ /cs180/project2/ /reports/raytracer/ /reports/cloth/ /reports/diffusion/ /reports/nerf/ /reports/stitching/ /reports/rgb/; do printf "%s %s\n" "$(curl -s -o /dev/null -w '%{http_code}' localhost:4398$r)" "$r"; done | grep -v "^200" || echo "all 14 routes 200"
pkill -P $(cat $S/preview.pid); kill $(cat $S/preview.pid); sleep 1; lsof -ti tcp:4398 || echo "preview stopped"
```
Expected:
- `43/43 checks passed`: nav 3, saddle 6, reveal 3, intro 6, session 7, and full 18. The full group's 18 are 5 overflow checks, 2 phone-order checks, 4 dialog-open checks, 4 Escape/focus checks, 2 drag checks and 1 console check.
- `all 14 routes 200`.

- [ ] **Step 3: Look at the screenshots**

Read these:
- `de-1440x900.png`
- `de-390x844.png`
- `de-360x640.png`
- `de-saddle-1440.png`
- `de-reveal-1440.png`
- `de-dialog-ray.png`
- `de-intro-1150.png`

Check that:
- nothing overlaps
- on phones the order is identity, role, affiliations, mesh, icons
- the saddle sits clear of the name

- [ ] **Step 4: Review git state (no push)**

```bash
git log --oneline main..v2-double-exposure
git status --short
```
Expected:
- commits: the spec, the plan, then Tasks 1–4
- uncommitted: only `.DS_Store`, `.astro/*`, `public/deploy-version.txt` and the untracked handoff doc
- no " 2" iCloud copies of new files

- [ ] **Step 5: Report to Christopher**

Report:
- the branch and commits
- the check results, including which sizes, if any, hit the saddle height cap
- the screenshots
- the local preview command: `pnpm dev`, then `/v2/?intro=1`

List the public copy to confirm:
- the FHL Vive Center wording
- the résumé content, including "Expected May 2027" and the internship and research dates
- the email, GitHub and LinkedIn links
- the two Hakone Gardens photos
- the Visa, Boeing, NASA and Vive marks

Ask whether to merge into `main` and push, which updates hoang.gg/v2/ only. Don't push without a yes.
