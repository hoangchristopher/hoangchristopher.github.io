import { createRequire } from "node:module";
import path from "node:path";
const [pupDir, base] = process.argv.slice(2);
const puppeteer = createRequire(path.join(pupDir, "package.json"))(pupDir);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const results = [];
const record = (name, ok, info = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${info ? " — " + info : ""}`); };
async function open(url, { width = 1280, height = 900, reduced = false } = {}) {
  const page = await browser.newPage(); const errs = [];
  page.on("pageerror", (e) => errs.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
  page.on("response", (r) => { if (r.status() >= 400 && !r.url().endsWith("favicon.ico")) errs.push(r.status() + " " + r.url()); });
  await page.setViewport({ width, height });
  if (reduced) await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await page.evaluateOnNewDocument(() => { try { sessionStorage.setItem("apertureShown", "1"); } catch {} });
  await page.evaluateOnNewDocument(() => {
    window.__sfxLog = [];
    const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} });
    const node = () => ({ connect(n) { return n; }, disconnect() {}, gain: param(), frequency: param(), Q: param(), type: "", buffer: null, start() {}, stop() {} });
    window.AudioContext = class { constructor() { this.state = "running"; this.currentTime = 0; this.sampleRate = 8000; this.destination = node(); }
      resume() { return Promise.resolve(); } createOscillator() { return node(); } createGain() { return node(); } createBiquadFilter() { return node(); } createBufferSource() { return node(); }
      createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; } };
  });
  await page.goto(base + url, { waitUntil: "networkidle0" }); await sleep(400);
  return { page, errs };
}
const log = (page) => page.evaluate(() => window.__sfxLog.slice());
const clearLog = (page) => page.evaluate(() => { window.__sfxLog.length = 0; });
const PAGES = [["/", "home", "Christopher Hoang · Software Engineer"], ["/projects/", "projects", "Projects · hoang.gg"], ["/work/", "work", "Work · hoang.gg"], ["/school/", "school", "School · hoang.gg"], ["/cities/", "cities", "Cities · hoang.gg"], ["/about/", "about", "About · hoang.gg"]];
// Shared frame on every page.
for (const [url, key, title] of PAGES) for (const width of [1280, 390]) {
  const { page, errs } = await open(url, { width });
  const info = await page.evaluate(() => ({
    title: document.title,
    current: [...document.querySelectorAll('#bar [aria-current="page"]')].map((a) => a.getAttribute("href")),
    links: [...document.querySelectorAll("#bar nav a")].map((a) => a.getAttribute("href")).join(" "),
    page: document.body.dataset.page,
  }));
  record(`${key}@${width}: title`, info.title === title, info.title);
  record(`${key}@${width}: nav links`, info.links === "/work/ /school/ /projects/ /about/", info.links);
  record(`${key}@${width}: current link`, key === "home" ? info.current.join() === "/" : key === "cities" ? info.current.join() === "" : info.current.join() === `/${key}/`, info.current.join());
  if (key !== "home") {
    const ft = await page.evaluate(() => { const f = document.querySelector(".site-foot"), row = f.querySelector(".bottom-row"), cs = getComputedStyle(f);
      return { top: Math.abs(parseFloat(cs.paddingTop) - Math.min(40, Math.max(18, innerHeight * 0.03))) < 0.1, bottom: cs.paddingBottom, line: getComputedStyle(row).paddingTop, short: document.documentElement.scrollHeight <= innerHeight, gap: Math.round(innerHeight - row.getBoundingClientRect().bottom) }; });
    record(`${key}@${width}: the standard footer, at the bottom of a short page`, ft.bottom === "30px" && ft.line === "22px" && ft.top && (!ft.short || ft.gap === 30), JSON.stringify(ft));
  }
  if (key !== "home") {
    const tt = await page.evaluate(() => { const t = document.querySelector(".to-top"), cs = getComputedStyle(t);
      return { shown: cs.visibility !== "hidden" && cs.display !== "none", long: document.documentElement.scrollHeight - innerHeight > innerHeight / 2 }; });
    record(`${key}@${width}: Back to top only on a long page`, tt.shown === tt.long, JSON.stringify(tt));
  }
  record(`${key}@${width}: no résumé`, await page.evaluate(() => !document.querySelector(".resume-link, #cv") && !/résumé/i.test(document.body.textContent)));
  record(`${key}@${width}: no errors`, errs.length === 0, errs.join(" | "));
  await page.close();
}
// Home fits one screen on desktop and tablet; the other pages keep the full footer.
for (const [w, hgt] of [[1440, 900], [1280, 800], [1024, 768]]) {
  const { page } = await open("/", { width: w, height: hgt });
  const over = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  record(`home@${w}x${hgt}: no scroll`, over <= 0, String(over));
  await page.close();
}
for (const key of ["work", "school", "projects", "cities", "about"]) {
  const { page } = await open(`/${key}/`);
  record(`${key}: footer with the contact icons`, await page.$$eval(".site-foot .foot-links a", (l) => l.length === 3 && l.every((a) => a.querySelector("svg") && a.getAttribute("aria-label"))) && !(await page.$(".site-foot .connections")));
  record(`${key}: no Replay intro`, !(await page.$("#replay")));
  await page.close();
}
// Home's Now: the featured project, job and school, the middle one bigger; each goes to its page, highlighted.
{
  const { page, errs } = await open("/", { width: 1440, height: 900 });
  const t = await page.$$eval(".trio .pick", (l) => l.map((a) => ({ id: a.dataset.pick, href: a.getAttribute("href"), h: a.querySelector("canvas").getBoundingClientRect().height, drawn: a.querySelector("canvas").width > 0 })));
  record("home: three featured items in order", t.map((x) => x.id).join() === "ray,visa,berkeley", JSON.stringify(t));
  record("home: they link to their pages, highlighted", t.map((x) => x.href).join() === "/projects/?select=ray,/work/?select=visa,/school/?select=berkeley");
  record("home: the middle one is the biggest", t[1].h > t[0].h * 1.15 && t[1].h > t[2].h * 1.15, t.map((x) => Math.round(x.h)).join());
  record("home: every item draws", t.every((x) => x.drawn));
  record("home: no project row", !(await page.$(".features")));
  await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.click('.pick[data-pick="visa"]')]); await sleep(400);
  const v = await page.evaluate(() => ({ path: location.pathname, open: document.querySelector("#detail").open, focus: (({ dataset: d } = {}) => d?.id || d?.project)(document.activeElement?.closest("[data-id],[data-project]")) }));
  record("home → Visa: Work with Visa focused", v.path === "/work/" && !v.open && v.focus === "visa", JSON.stringify(v));
  await page.goto(base + "/", { waitUntil: "networkidle0" }); await sleep(300);
  await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.click('.pick[data-pick="berkeley"]')]); await sleep(400);
  const b = await page.evaluate(() => ({ path: location.pathname, focus: document.activeElement?.closest("[data-id]")?.dataset.id }));
  record("home → UC Berkeley: School with Berkeley focused", b.path === "/school/" && b.focus === "berkeley", JSON.stringify(b));
  await page.goto(base + "/", { waitUntil: "networkidle0" }); await sleep(300);
  await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.click('.pick[data-pick="ray"]')]); await sleep(700);
  const r = await page.evaluate(() => ({ path: location.pathname, focus: document.querySelector("#stage .feature.focus")?.dataset.project }));
  record("home → Ray Tracer: Projects with it centred", r.path === "/projects/" && r.focus === "ray", JSON.stringify(r));
  record("home: featured items, no errors", errs.length === 0, errs.join(" | "));
  await page.close();
}
// The previous companies: Software Engineer | the scroller, no Previously label; the contact icons beside HOANG.
{
  const { page, errs } = await open("/");
  record("home: no draft panel", !(await page.$("#draft")));
  for (const w of [[1440, 900], [1280, 800], [1024, 768], [390, 844]]) {
    await page.setViewport({ width: w[0], height: w[1] }); await sleep(250);
    const h = await page.evaluate(() => {
      const name = document.querySelector(".display-name:not(.colored) span:last-child"), r = document.createRange(); r.selectNodeContents(name);
      const n = r.getBoundingClientRect(), l = document.querySelector(".name-box>.bio-links").getBoundingClientRect(), k = document.querySelector("#keyboard").getBoundingClientRect();
      const e = document.querySelector(".bio-line span").getBoundingClientRect(), o = document.querySelector(".bio-row .orgs").getBoundingClientRect();
      return { school: /EECS/.test(document.querySelector(".intro").textContent), label: /Previously/i.test(document.querySelector(".intro").textContent),
        beside: l.left > n.right && l.top < n.bottom && l.bottom > n.top, clear: innerWidth <= 700 || l.right < k.left + 40,
        sameLine: Math.abs((e.top + e.bottom) / 2 - (o.top + o.bottom) / 2) < 12 && o.left > e.right,
        over: document.documentElement.scrollHeight - innerHeight, wide: document.documentElement.scrollWidth - innerWidth };
    });
    record(`home@${w.join("x")}: Software Engineer | the scroller, icons beside HOANG, fits`, !h.school && !h.label && h.beside && h.clear && h.sameLine && h.over <= 0 && h.wide <= 0, JSON.stringify(h));
  }
  record("home layout: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
}
// School, on one screen: UC Berkeley with its drawing, GPA and expected graduation in the subtitle,
// classes by subject (no Society and ethics) and activities; no honors, no per-class grades.
{
  const { page, errs } = await open("/school/");
  const s = await page.evaluate(() => ({
    schools: [...document.querySelectorAll("#schools .school")].map((e) => e.dataset.id).join(),
    drawn: (() => { const c = document.querySelector(".school-art canvas"); return c.width > 0 && c.getContext("2d").getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v > 0); })(),
    sub: document.querySelector(".school-sub")?.textContent,
    page: document.querySelector("#school").innerText,
    groups: [...document.querySelectorAll(".class-group h4")].map((h) => h.textContent),
    classes: document.querySelectorAll(".class-group .code").length,
    classText: document.querySelector(".classes").innerText,
    acts: [...document.querySelectorAll(".act")].map((b) => b.textContent).join(),
    panel: !!document.querySelector("#draft"),
  }));
  record("school: one school, UC Berkeley", s.schools === "berkeley", s.schools);
  record("school: the Campanile draws", s.drawn);
  record("school: GPA and expected graduation in the subtitle", s.sub === "3.9 GPA · Expected graduation May 2027 · Berkeley, CA", s.sub);
  record("school: no honors", !/Dean|Honors/i.test(s.page));
  record("school: five subjects, fourteen classes, no Society and ethics", s.groups.length === 5 && s.classes === 14 && !s.groups.includes("Society and ethics"), s.groups.join("|") + " " + s.classes);
  record("school: no letter grades or passes", !/(^|\s)[ABCDP][+-]?(\s|$)/m.test(s.classText) && !/\bPass\b/.test(s.classText));
  record("school: activities", s.acts === "Sky Computing Lab,FHL Vive Center,Eta Kappa Nu (HKN)", s.acts);
  record("school: no draft panel", !s.panel);
  await page.click(".act"); await sleep(300);
  record("school: an activity opens its overlay", await page.$eval("#detailTitle", (t) => t.textContent) === "Sky Computing Lab");
  await page.keyboard.press("Escape"); await sleep(200);
  await page.click(".class-projects .text-link"); await sleep(300);
  record("school: a class's project opens its overlay", await page.$eval("#detailTitle", (t) => t.textContent) === "Ray Tracer");
  await page.keyboard.press("Escape"); await sleep(200);
  for (const w of [[1920, 1080], [1440, 900], [1280, 800]]) {
    await page.setViewport({ width: w[0], height: w[1] }); await sleep(250);
    const f = await page.evaluate(() => ({ over: document.documentElement.scrollHeight - innerHeight, wide: document.documentElement.scrollWidth - innerWidth }));
    record(`school@${w.join("x")}: one screen, footer included`, f.over <= 0 && f.wide <= 0, JSON.stringify(f));
  }
  record("school: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
}
// Home: the hero only.
{
  const { page, errs } = await open("/");
  const h = await page.evaluate(() => ({
    sections: [...document.querySelectorAll("main > section")].map((s) => s.id).join(),
    replay: !!document.querySelector("#replay"),
  }));
  record("home: only the hero section", h.sections === "home", h.sections);
  record("home: replay intro present", h.replay);
  const links = await page.$$eval(".bio-links a", (l) => l.map((a) => a.getAttribute("aria-label") + "=" + a.getAttribute("href")).join());
  record("home: contact links are icons", await page.$$eval(".bio-links a", (l) => l.every((a) => a.querySelector("svg") && !a.textContent.trim())));
  record("home: contact links in the bio line", links === "Email=mailto:hoangchristopher@berkeley.edu,GitHub=https://github.com/hoangchristopher,LinkedIn=https://www.linkedin.com/in/hoangchristopher", links);
  record("home: no blue copy of the name", !(await page.$(".display-name.colored")));
  record("home: no full footer", !(await page.$(".site-foot")));
  await page.click("#replay"); await sleep(200);
  record("home: Replay intro plays the intro", await page.$eval("#aperture", (c) => !c.hidden));
  await page.evaluate(() => document.querySelector('[data-org="boeing"]').click()); await sleep(300);
  record("home: a strip logo opens its job", await page.$eval("#detailTitle", (t) => t.textContent) === "Boeing");
  record("home: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
}
// Old in-page links forward.
for (const [hash, dest] of [["#work", "/projects/"], ["#about", "/about/"], ["#photography", "/about/"]]) {
  const page = await browser.newPage();
  await page.goto(base + "/" + hash, { waitUntil: "networkidle0" });
  record(`old link /${hash} → ${dest}`, new URL(page.url()).pathname === dest, page.url());
  await page.close();
}
{
  const { page, errs } = await open("/projects/?view=list");
  const rows = await page.$$eval("#rows .item", (r) => r.map((x) => x.dataset.id).join());
  record("projects: eight rows in order", rows === "ray,cloth,diffusion,nerf,stitching,rgb,filters,photo", rows);
  record("projects: no category toggle", !(await page.$("[data-category]")));
  await page.hover('#rows .item[data-id="rgb"]'); await sleep(400);
  record("projects: preview draws", await page.$eval("#art canvas", (c) => c.width > 0));
  // Centre the row first: Puppeteer's default scroll parks it under the sticky nav now the list is taller.
  await page.$eval('#rows .item[data-id="cloth"]', (r) => r.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.click('#rows .item[data-id="cloth"]'); await sleep(300);
  record("projects: a row opens its overlay", await page.$eval("#detail", (d) => d.open));
  await page.evaluate(() => [...document.querySelectorAll(".project-foot button")][0].click()); await sleep(200);
  record("projects: All projects closes and selects the row", await page.evaluate(() => !document.querySelector("#detail").open && document.querySelector(".item.active")?.dataset.id === "cloth"));
  record("projects: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
  const deep = await open("/projects/#nerf"); await sleep(300);
  record("projects: #nerf opens NeRF", await deep.page.$eval("#detail", (d) => d.open));
  await deep.page.close();
}
{
  const { page, errs } = await open("/work/");
  const W = '#stage .feature:not(.copy)';
  const order = await page.$$eval(W, (l) => l.map((x) => x.dataset.project).join());
  record("work: five stops, oldest on the left", order === "nasa,vive,boeing,sky,visa", order);
  record("work: opens on Visa at the centre", await page.$eval("#stage .feature.focus", (b) => b.dataset.project) === "visa");
  record("work: a company mark in each stop", await page.$$eval(W, (l) => l.every((b) => b.querySelector(".work-art .wordmark"))));
  record("work: dates shown", await page.$eval(`${W}[data-project="sky"] .line`, (e) => e.textContent.includes("Nov 2025")));
  record("work: Vive and NASA dated", await page.$$eval(`${W}[data-project="vive"] .line, ${W}[data-project="nasa"] .line`, (e) => e.map((x) => x.textContent.split(" · ")[0]).join() === "2024,2024 – 2025"));
  record("work: still timeline, no copies or pause", (await page.$$("#stage .feature.copy")).length === 0 && !(await page.$("#stage button.features-toggle")));
  record("work: NASA is the NCAS specialist role", await page.$eval('#stage .feature[data-project="nasa"] small', (s) => s.textContent === "NCAS Software and Systems Specialist"));
  record("work: no headings inside the stop buttons", await page.$$eval("#stage button :is(h1,h2,h3)", (l) => l.length === 0));
  record("work: no draft panel or story", !(await page.$("#draft")) && !(await page.$("#story")));
  const still = await page.evaluate(() => { const r = document.querySelector("#stage .stage-row"), a = r.scrollLeft; return new Promise((ok) => setTimeout(() => ok(r.scrollLeft === a), 1200)); });
  record("work: the timeline stays still", still);
  // It always comes to rest with a stop on the centre mark: after a part-way wheel scroll, and after a part-way ruler drag.
  const rest = () => page.evaluate(() => { const m = document.querySelector("#stage .ruler").getBoundingClientRect(), mark = m.left + m.width / 2;
    const all = [...document.querySelectorAll("#stage .feature")].map((f) => { const b = f.offsetLeft + f.offsetWidth / 2 - f.parentElement.scrollLeft - f.parentElement.clientWidth / 2; return { id: f.dataset.project, off: Math.round(b) }; });
    return all.sort((a, b) => Math.abs(a.off) - Math.abs(b.off))[0]; });
  const box = await page.$eval("#stage .stage-row", (r) => { const b = r.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
  await page.mouse.move(box.x, box.y); await page.mouse.wheel({ deltaY: -250 }); await sleep(1500);
  const afterWheel = await rest();
  record("work: a part-way scroll settles on a stop", afterWheel.id === "sky" && Math.abs(afterWheel.off) <= 1, JSON.stringify(afterWheel));
  const rb = await page.$eval("#stage .ruler", (r) => { const b = r.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
  await page.mouse.move(rb.x, rb.y); await page.mouse.down(); await page.mouse.move(rb.x + 70, rb.y, { steps: 5 });
  const held = await rest(); await sleep(400);
  const stillHeld = await rest(); await page.mouse.up(); await sleep(1500);
  const afterDrag = await rest();
  record("work: the ruler follows a held drag, then settles on the nearest stop", Math.abs(held.off) > 20 && held.off === stillHeld.off && afterDrag.id === "boeing" && Math.abs(afterDrag.off) <= 1, JSON.stringify({ held, stillHeld, afterDrag }));
  await page.mouse.move(5, 5);
  await page.click(`${W}[data-project="sky"]`); await sleep(1200);
  record("work: a side stop comes to the centre, without opening", await page.$eval("#stage .feature.focus", (b) => b.dataset.project) === "sky" && !(await page.$eval("#detail", (d) => d.open)));
  await page.click(`${W}[data-project="sky"]`); await sleep(300);
  record("work: the centre stop opens its overlay", await page.$eval("#detailTitle", (t) => t.textContent) === "Sky Computing Lab");
  await page.click("#dismiss"); await sleep(200);
  await page.evaluate((W) => document.querySelector(`${W}[data-project="visa"]`).click(), W); await sleep(300);
  record("work: entry opens its overlay", await page.$eval("#detailTitle", (t) => t.textContent) === "Visa");
  record("work: no résumé link in the overlay", await page.$eval("#detail", (d) => !/résumé/i.test(d.textContent)));
  await page.evaluate(() => [...document.querySelectorAll(".project-foot button")][1].click()); await sleep(300);
  record("work: Next goes to the following job", await page.$eval("#detailTitle", (t) => t.textContent) === "Sky Computing Lab");
  const chain = ["Sky Computing Lab"];
  for (let i = 0; i < 4; i++) {
    await page.evaluate(() => [...document.querySelectorAll(".project-foot button")][1].click()); await sleep(300);
    chain.push(await page.$eval("#detailTitle", (t) => t.textContent));
  }
  record("work: Next follows the timeline", chain.join() === "Sky Computing Lab,Boeing,FHL Vive Center,NASA,Visa", chain.join());
  record("work: description is the professional one", await page.$eval('meta[name="description"]', (m) => m.content.includes("Sky Computing Lab") && !m.content.includes("photography")));
  record("work: og tags", await page.$eval('meta[property="og:title"]', (m) => m.content === document.title) && !!(await page.$('meta[property="og:description"]')));
  record("work: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
  // Desktop and phone: opens on Visa, right over the centre mark, fits the screen; the ruler is wider than Projects'.
  for (const [w, h] of [[1280, 800], [1440, 900], [390, 844]]) {
    const { page, errs } = await open("/work/", { width: w, height: h }); await sleep(500);
    const r = await page.evaluate(() => { const f = document.querySelector("#stage .feature.focus"), b = f.getBoundingClientRect(), m = document.querySelector("#stage .ruler").getBoundingClientRect();
      return { focus: f.dataset.project, off: Math.round(b.left + b.width / 2 - (m.left + m.width / 2)), ruler: Math.round(m.width), over: document.documentElement.scrollHeight - innerHeight }; });
    record(`work@${w}: opens on Visa over the centre mark`, r.focus === "visa" && Math.abs(r.off) <= 1, JSON.stringify(r));
    if (w > 700) {
      record(`work@${w}: fits the screen`, r.over <= 0, String(r.over));
      record(`work@${w}: the ruler is wider than Projects' (560px)`, r.ruler >= 900, String(r.ruler));
    }
    record(`work@${w}: no errors`, errs.length === 0, errs.join(" | "));
    await page.close();
  }
  // ?select centres that stop.
  {
    const { page } = await open("/work/?select=boeing"); await sleep(900);
    record("work ?select=boeing: Boeing centred and focused", await page.evaluate(() => document.querySelector("#stage .feature.focus")?.dataset.project === "boeing" && document.activeElement?.dataset.project === "boeing" && !document.querySelector(":focus-visible")));
    await page.close();
  }
}
{
  const a = await open("/about/");
  record("about: bio present", await a.page.$eval("main", (m) => m.textContent.includes("As an engineer at heart")));
  record("about: no photography", !(await a.page.$(".lens")));
  record("about: no résumé link", !(await a.page.$(".resume-link")));
  record("about: the photo loads", await a.page.$eval(".about-photo", (i) => i.complete && i.naturalWidth === 800 && i.alt === "Christopher Hoang"));
  record("about: paragraphs in Lora, the heading in Montserrat", await a.page.evaluate(async () => { await document.fonts.ready; const f = (e) => getComputedStyle(e).fontFamily.split(",")[0].replace(/['"]/g, "");
    return [...document.querySelectorAll(".about-columns p")].every((p) => f(p) === "Lora") && f(document.querySelector(".page-title")) === "Montserrat" && document.fonts.check("16px Lora"); }));
  await a.page.close();
  const c = await open("/cities/");
  record("cities: behind its flag, so no tab in the build", !(await c.page.$('#bar nav a[href="/cities/"]')));
  record("cities: coming-soon line", await c.page.$eval("main", (m) => m.textContent.includes("coming soon")));
  await c.page.close();
}
// Reduced motion: every page loads without errors.
for (const [url, key] of PAGES) {
  const { page, errs } = await open(url, { reduced: true });
  record(`${key}: reduced motion, no errors`, errs.length === 0, errs.join(" | "));
  await page.close();
}
// Cross-page "All projects" / "All experience" lands on the list without reopening the overlay.
{
  const { page } = await open("/#nerf"); await sleep(400);
  await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.evaluate(() => document.querySelector(".project-foot button").click())]);
  await sleep(500);
  const r = await page.evaluate(() => ({ path: location.pathname, open: document.querySelector("#detail").open, view: document.body.dataset.view, focus: document.querySelector("#stage .feature.focus")?.dataset.project }));
  record("home → All projects: lands on /projects/ with NeRF centred, overlay closed", r.path === "/projects/" && !r.open && r.view === "row" && r.focus === "nerf", JSON.stringify(r));
  await page.close();
  const w = await open("/");
  await w.page.evaluate(() => document.querySelector('[data-org="boeing"]').click()); await sleep(300);
  await Promise.all([w.page.waitForNavigation({ waitUntil: "networkidle0" }), w.page.evaluate(() => document.querySelector(".project-foot button").click())]);
  await sleep(500);
  const q = await w.page.evaluate(() => ({ path: location.pathname, open: document.querySelector("#detail").open, focus: (({ dataset: d } = {}) => d?.id || d?.project)(document.activeElement?.closest("[data-id],[data-project]")) }));
  record("home → All experience: lands on /work/ with Boeing focused, overlay closed", q.path === "/work/" && !q.open && q.focus === "boeing", JSON.stringify(q));
  await w.page.close();
}
// Bad hashes do not break the page.
{
  const { page, errs } = await open("/projects/#%E0%A4%A");
  record("projects: malformed hash is ignored", errs.length === 0 && !(await page.$eval("#detail", (d) => d.open)), errs.join(" | "));
  await page.close();
  const p2 = await open("/projects/#constructor");
  record("projects: #constructor is ignored", p2.errs.length === 0 && !(await p2.page.$eval("#detail", (d) => d.open)), p2.errs.join(" | "));
  await p2.page.close();
}
// No JavaScript: nav and skip link stay, empty containers hidden.
{
  const page = await browser.newPage(); await page.setJavaScriptEnabled(false); await page.setViewport({ width: 390, height: 800 });
  await page.goto(base + "/projects/", { waitUntil: "networkidle0" });
  const v = await page.evaluate(() => {
    const vis = (e) => e && getComputedStyle(e).display !== "none";
    const links = [...document.querySelectorAll("#bar nav a")];
    return { nav: links.length === 4 && links.every((a) => a.getBoundingClientRect().width > 0 && a.getBoundingClientRect().right <= innerWidth), skip: vis(document.querySelector(".skip")), rows: vis(document.querySelector("#rows")), art: vis(document.querySelector("#art")), menu: vis(document.querySelector("#menuButton")) };
  });
  record("no-JS phone: nav visible, skip link kept, empty lists hidden", v.nav && v.skip && !v.rows && !v.art && !v.menu, JSON.stringify(v));
  await page.close();
}
// Sound: the switch, taps and overlay open and close.
{
  const { page, errs } = await open("/work/");
  await page.mouse.click(5, 5); await clearLog(page);
  const sw = await page.$eval("#sound", (b) => [b.getAttribute("aria-pressed"), b.getAttribute("aria-label"), b.title].join());
  record("sound: switch in the bar, on by default", sw === "true,Sound,Sound on", sw);
  await page.click('#stage .feature:not(.copy)[data-project="visa"]'); await sleep(300);
  record("sound: opening an overlay plays open, without a tap", (await log(page)).join() === "open", (await log(page)).join());
  await clearLog(page); await sleep(200);
  await page.evaluate(() => [...document.querySelectorAll(".project-foot button")][1].click()); await sleep(200);
  record("sound: Next taps", (await log(page)).join() === "tap", (await log(page)).join());
  await clearLog(page); await sleep(200);
  await page.click("#dismiss"); await sleep(200);
  record("sound: Close plays close, without a tap", (await log(page)).join() === "close", (await log(page)).join());
  await page.click('#stage .feature:not(.copy)[data-project="visa"]'); await sleep(300); await clearLog(page); await sleep(200);
  await page.keyboard.press("Escape"); await sleep(200);
  record("sound: Escape plays close", (await log(page)).join() === "close", (await log(page)).join());
  await clearLog(page); await sleep(200);
  await page.click("#sound"); await sleep(100);
  const off = await page.$eval("#sound", (b) => [b.getAttribute("aria-pressed"), b.title].join());
  record("sound: switch turns off, silently", off === "false,Sound off" && (await log(page)).length === 0, off + " " + (await log(page)).join());
  await page.click('#stage .feature:not(.copy)[data-project="visa"]'); await sleep(300); await page.click("#dismiss"); await sleep(200);
  record("sound: off means silent", (await log(page)).length === 0, (await log(page)).join());
  await page.reload({ waitUntil: "networkidle0" }); await sleep(300);
  record("sound: off holds after a reload", await page.$eval("#sound", (b) => b.getAttribute("aria-pressed")) === "false");
  await page.goto(base + "/about/", { waitUntil: "networkidle0" }); await sleep(300);
  record("sound: off holds on another page", await page.$eval("#sound", (b) => b.getAttribute("aria-pressed")) === "false");
  await page.mouse.click(5, 5); await clearLog(page);
  await page.click("#sound"); await sleep(100);
  record("sound: turning on plays one tap", (await log(page)).join() === "tap" && await page.$eval("#sound", (b) => b.getAttribute("aria-pressed")) === "true", (await log(page)).join());
  // Back to top shows only on a long page: the Projects list.
  await page.goto(base + "/projects/?view=list", { waitUntil: "networkidle0" }); await page.setViewport({ width: 1280, height: 800 }); await sleep(300);
  await page.mouse.click(5, 5); await clearLog(page); await sleep(200);
  await page.click(".site-foot .to-top"); await sleep(100);
  record("sound: a plain link taps", (await log(page)).join() === "tap", (await log(page)).join());
  record("sound: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
  const phone = await open("/work/", { width: 390, height: 844 });
  await phone.page.click("#menuButton"); await sleep(200);
  record("sound: switch in the phone menu", await phone.page.$eval("#sound", (b) => b.getBoundingClientRect().width > 0 && getComputedStyle(b).visibility !== "hidden"));
  await phone.page.close();
}

// Sound: hero toys.
{
  const { page, errs } = await open("/", { width: 1440, height: 900 });
  await page.mouse.click(5, 5); await clearLog(page);
  const heard = async (fn, ms = 300) => { await clearLog(page); await sleep(120); await fn(); await sleep(ms); return (await log(page)).filter((s) => s !== "tap"); };
  let s = await heard(async () => { await page.focus('.pick[data-pick="ray"]'); await page.keyboard.press("ArrowRight"); });
  record("sound: ray tracer arrow ticks", s.includes("tick"), s.join());
  {
    const pr = await open("/projects/", { width: 1440, height: 900 });
    await pr.page.click("#stage .features-toggle"); await sleep(100); await clearLog(pr.page);
    await pr.page.focus('#stage .feature[data-project="cloth"]:not(.copy)'); await pr.page.keyboard.press("ArrowLeft"); await sleep(300);
    const w = (await log(pr.page)).filter((x) => x !== "tap");
    record("sound: cloth arrow whumps (Projects row)", w.includes("whump"), w.join());
    await pr.page.close();
  }
  s = await heard(async () => {
    for (const k of ["visa", "berkeley"]) { await page.hover(`.pick[data-pick="${k}"]`); await sleep(2500); }
    const r = await page.$eval('.pick[data-pick="ray"] canvas', (c) => { const b = c.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; });
    for (let i = 0; i <= 10; i++) await page.mouse.move(r[0] + r[2] * i / 10, r[1] + r[3] / 2);
  }, 2000);
  record("sound: hovering the hero drawings is silent", s.length === 0, s.join());
  await page.mouse.move(5, 5); await sleep(2200);
  s = await heard(async () => { await page.focus("#keyboard"); await page.keyboard.press("Enter"); });
  record("sound: keyboard press thocks, without a key click", s.includes("thock") && !s.includes("key"), s.join());
  s = await heard(async () => { await page.focus("#keyboard"); await page.keyboard.press("KeyA"); });
  record("sound: real typing clicks keys", s.includes("key"), s.join());
  {
    await page.mouse.move(5, 5); await sleep(2200); await clearLog(page);
    const c = await page.$eval('.pick[data-pick="ray"] canvas', (b) => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await page.mouse.move(...c); await page.mouse.down(); await page.mouse.move(c[0] + 30, c[1] + 10, { steps: 5 }); await page.mouse.up(); await sleep(300);
    const d = await log(page);
    record("sound: dragging a hero icon does not tap", !d.includes("tap"), d.join());
    record("home: dragging across the Ray Tracer does not follow its link", new URL(page.url()).pathname === "/", page.url());
  }
  {
    const demo = async (k, ms) => {
      await page.mouse.move(5, 5); await page.evaluate((k) => showProject(k), k); await sleep(400);
      await clearLog(page); await sleep(120);
      await page.evaluate(() => [...document.querySelectorAll("#inside .switch")].find((b) => b.hasAttribute("aria-pressed")).click()); await sleep(ms);
      const heard = (await log(page)).filter((x) => x !== "tap"); await page.keyboard.press("Escape"); await sleep(300); return heard;
    };
    let d = await demo("diffusion", 400); record("sound: Denoise shimmers", d.includes("shimmer"), d.join());
    d = await demo("stitching", 2500); record("sound: Stitch locks", d.includes("lock"), d.join());
    d = await demo("rgb", 2500); record("sound: Align blips", ["blip0", "blip1", "blip2"].every((b) => d.includes(b)), d.join());
    d = await demo("nerf", 9000); record("sound: Cast rays pings then chimes", d.filter((x) => x === "ping").length >= 5 && d.includes("chime"), d.join());
  }
  record("sound: toys, no errors", errs.length === 0, errs.join(" | "));
  await page.close();
}
// Sound: list ticks, and silence when nothing is done or sound is off.
{
  const { page, errs } = await open("/projects/?view=list");
  await page.mouse.click(5, 5); await clearLog(page);
  await page.hover('#rows .item[data-id="cloth"]'); await sleep(100); await page.hover('#rows .item[data-id="nerf"]'); await sleep(100);
  record("sound: hovering the Projects list is silent", (await log(page)).length === 0, (await log(page)).join());
  await page.focus('#rows .item[data-id="ray"]'); await sleep(150); await clearLog(page);
  await page.keyboard.press("Tab"); await sleep(150); await page.keyboard.press("Tab"); await sleep(150);
  record("sound: tabbing through the Projects list ticks", (await log(page)).filter((s) => s === "tick").length === 2, (await log(page)).join());
  record("sound: list, no errors", errs.length === 0, errs.join(" | "));
  await page.close();
  const work = await open("/work/", { width: 1280, height: 600 });
  await work.page.mouse.click(5, 5); await clearLog(work.page);
  for (let i = 0; i < 12; i++) { await work.page.mouse.wheel({ deltaY: 120 }); await sleep(120); }
  record("sound: scrolling Work is silent", (await log(work.page)).length === 0, (await log(work.page)).join());
  record("sound: work, no errors", work.errs.length === 0, work.errs.join(" | "));
  await work.page.close();
  const home = await open("/", { width: 1440, height: 900 });
  await home.page.mouse.click(5, 5); await clearLog(home.page);
  const on = await home.page.$eval('.pick[data-pick="visa"]', (b) => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await home.page.mouse.move(...on); await sleep(1200);
  record("sound: hovering a featured item is silent", (await log(home.page)).length === 0, (await log(home.page)).join());
  await home.page.mouse.move(5, 5); await sleep(300); await clearLog(home.page); await sleep(10000);
  record("sound: idle breathing and scrollers are silent", (await log(home.page)).length === 0, (await log(home.page)).join());
  await home.page.click("#sound"); await clearLog(home.page);
  await home.page.focus('.pick[data-pick="ray"]'); await home.page.keyboard.press("ArrowLeft");
  await home.page.hover('.pick[data-pick="berkeley"]'); await sleep(2500);
  await home.page.focus("#keyboard"); await home.page.keyboard.press("KeyA"); await home.page.keyboard.press("Enter"); await sleep(300);
  await home.page.evaluate(() => document.querySelector('[data-org="boeing"]').click()); await sleep(300); await home.page.keyboard.press("Escape"); await sleep(300);
  record("sound: everything is silent with sound off", (await log(home.page)).length === 0, (await log(home.page)).join());
  await home.page.click("#sound");
  record("sound: home silence, no errors", home.errs.length === 0, home.errs.join(" | "));
  await home.page.close();
}
// Sound: every way into an overlay plays only "open", and every way out only "close".
{
  const only = async (page, fn, want, ms = 350) => { await sleep(250); await clearLog(page); await fn(); await sleep(ms); const got = (await log(page)).join(); return [got === want, got]; };
  const shut = (page) => page.evaluate(() => document.querySelector("#dismiss").click());
  const { page, errs } = await open("/", { width: 1440, height: 900 });
  await page.mouse.click(5, 5);
  let r = await only(page, () => page.click('[data-org="boeing"]'), "open"); record("sound: a Previously logo plays only open", ...r);
  r = await only(page, () => page.keyboard.press("Escape"), "close"); record("sound: Escape plays only close", ...r);
  await page.evaluate(() => showProject("nerf")); await sleep(400);
  await page.evaluate(() => addEventListener("pagehide", () => sessionStorage.setItem("leftWith", window.__sfxLog.join())));
  await clearLog(page);
  await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.evaluate(() => [...document.querySelectorAll(".project-foot button")][0].click())]);
  const left = await page.evaluate(() => sessionStorage.getItem("leftWith"));
  record("sound: All projects to another page plays only close", left === "close", String(left));
  record("sound: openers on Home, no errors", errs.length === 0, errs.join(" | "));
  await page.close();
  const p2 = await open("/projects/?view=list");
  await p2.page.mouse.click(5, 5);
  r = await only(p2.page, () => p2.page.click('#rows .item[data-id="cloth"]'), "open"); record("sound: a Projects row plays only open", ...r);
  r = await only(p2.page, () => p2.page.evaluate(() => [...document.querySelectorAll(".project-foot button")][0].focus()).then(() => p2.page.keyboard.press("Enter")), "close");
  record("sound: All projects on the same page plays only close", ...r);
  r = await only(p2.page, () => p2.page.click("#art"), "open"); record("sound: the Projects preview plays only open", ...r);
  await shut(p2.page); await p2.page.close();
  const w = await open("/work/");
  await w.page.mouse.click(5, 5);
  r = await only(w.page, () => w.page.click('#stage .feature:not(.copy)[data-project="visa"]'), "open"); record("sound: a Work entry plays only open", ...r);
  await shut(w.page); await w.page.close();
  // A nav link holds the page change ~90 ms so its tap is heard first.
  const n = await open("/work/");
  await n.page.mouse.click(5, 5); await sleep(200); await clearLog(n.page);
  await n.page.evaluate(() => addEventListener("pagehide", () => sessionStorage.setItem("leftWith", window.__sfxLog.join() + "@" + Math.round(performance.now() - window.__clickedAt))));
  await n.page.evaluate(() => document.addEventListener("click", () => { window.__clickedAt = performance.now(); }, true));
  await Promise.all([n.page.waitForNavigation({ waitUntil: "networkidle0" }), n.page.click('#bar nav a[href="/about/"]')]);
  const [heardNav, after] = String(await n.page.evaluate(() => sessionStorage.getItem("leftWith"))).split("@");
  record("sound: a nav link taps, then changes page after the tap", heardNav === "tap" && +after >= 80 && n.page.url().endsWith("/about/"), heardNav + " @" + after + "ms " + n.page.url());
  await n.page.close();
}
// Projects: row mode is the default and fits one desktop screen with the footer.
{
  const { page, errs } = await open("/projects/", { width: 1280, height: 720 });
  const r = await page.evaluate(() => ({
    view: document.body.dataset.view,
    over: document.documentElement.scrollHeight - innerHeight,
    foot: document.querySelector(".site-foot").getBoundingClientRect().bottom <= innerHeight + 1,
    count: document.querySelectorAll("#stage .feature:not(.copy)").length,
    order: [...document.querySelectorAll("#stage .feature:not(.copy)")].map((b) => b.dataset.project).join(),
    listHidden: getComputedStyle(document.querySelector("#archive")).display === "none",
  }));
  record("projects row: default mode is row", r.view === "row", r.view);
  record("projects row@1280x720: no page scroll, footer visible", r.over <= 0 && r.foot, JSON.stringify(r));
  record("projects row: eight projects in order", r.order === "ray,cloth,diffusion,nerf,stitching,rgb,filters,photo", r.order);
  record("projects row: list hidden", r.listHidden);
  // The focused item is the one nearest the centre, full size, and only it shows its line.
  const f = await page.evaluate(() => {
    const row = document.querySelector("#stage .stage-row"), mid = row.getBoundingClientRect().left + row.clientWidth / 2;
    const shown = [...row.querySelectorAll(".feature")].filter((b) => b.offsetParent);
    const dist = (b) => { const q = b.getBoundingClientRect(); return Math.abs(q.left + q.width / 2 - mid); };
    const nearest = shown.reduce((a, b) => (dist(b) < dist(a) ? b : a));
    const focus = row.querySelectorAll(".feature.focus");
    const visibleLines = shown.filter((b) => +getComputedStyle(b.querySelector(".line")).opacity > 0.5);
    return { one: focus.length === 1, same: focus[0] === nearest, scale: +getComputedStyle(focus[0]).getPropertyValue("--stage-scale"), lines: visibleLines.length, text: focus[0].querySelector(".line").textContent };
  });
  await sleep(600);
  const lines = await page.evaluate(() => [...document.querySelectorAll("#stage .feature")].filter((b) => b.offsetParent && +getComputedStyle(b.querySelector(".line")).opacity > 0.5).length);
  record("projects row: the nearest item is in focus and nearly full size", f.one && f.same && f.scale > 0.8, JSON.stringify(f));
  record("projects row: only the focused item shows its line", lines === 1 && f.text.length > 10, lines + " " + f.text);
  // A wheel over the row moves the row, not the page.
  const before = await page.evaluate(() => [document.querySelector("#stage .stage-row").scrollLeft, scrollY]);
  const box = await page.$eval("#stage .stage-row", (e) => { const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
  await page.mouse.move(box[0], box[1]); await page.mouse.wheel({ deltaY: 300 }); await sleep(300);
  const after = await page.evaluate(() => [document.querySelector("#stage .stage-row").scrollLeft, scrollY]);
  record("projects row: wheel moves the row sideways, not the page", Math.abs(after[0] - before[0]) > 100 && after[1] === before[1], JSON.stringify([before, after]));
  // Clicking a project opens its overlay.
  await page.evaluate(() => document.querySelector('#stage .feature[data-project="rgb"]:not(.copy)').click()); await sleep(300);
  record("projects row: a project opens its overlay", await page.$eval("#detail", (d) => d.open && /Color Channel Reconstruction/.test(d.textContent)));
  record("projects row: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
}
// The switch: changes mode in place, taps, remembers, and ?view / ?select work in both modes.
{
  const { page, errs } = await open("/projects/");
  await page.mouse.click(5, 5); await clearLog(page);
  await page.click('.view-switch [data-view="list"]'); await sleep(200);
  const r = await page.evaluate(() => ({ view: document.body.dataset.view, pressed: document.querySelector('.view-switch [data-view="list"]').getAttribute("aria-pressed"), url: location.search, rows: getComputedStyle(document.querySelector("#archive")).display !== "none", stage: getComputedStyle(document.querySelector("#stage")).display === "none" }));
  record("switch: List shows the list and hides the row", r.view === "list" && r.pressed === "true" && r.rows && r.stage, JSON.stringify(r));
  record("switch: the URL follows the mode", r.url === "?view=list", r.url);
  record("switch: plays only a tap", (await log(page)).join() === "tap", (await log(page)).join());
  await page.goto(base + "/projects/", { waitUntil: "networkidle0" }); await sleep(300);
  record("switch: the choice is remembered", await page.evaluate(() => document.body.dataset.view === "list"));
  await page.goto(base + "/projects/?view=row", { waitUntil: "networkidle0" }); await sleep(300);
  record("switch: ?view=row overrides the saved choice", await page.evaluate(() => document.body.dataset.view === "row"));
  await page.goto(base + "/projects/?select=nerf&view=row", { waitUntil: "networkidle0" }); await sleep(500);
  record("switch: ?select centres that project in row mode", await page.evaluate(() => document.querySelector("#stage .feature.focus")?.dataset.project === "nerf"));
  await page.goto(base + "/projects/?select=nerf&view=list", { waitUntil: "networkidle0" }); await sleep(300);
  record("switch: ?select highlights that row in list mode", await page.evaluate(() => document.querySelector(".item.active")?.dataset.id === "nerf"));
  await page.setViewport({ width: 1280, height: 800 }); await sleep(200);
  record("list view at 1280x800: Back to top shows (the list scrolls)", await page.evaluate(() => getComputedStyle(document.querySelector(".to-top")).visibility === "visible"));
  record("switch: arriving in list mode shows no focus ring", await page.evaluate(() => !document.querySelector(":focus-visible")));
  await page.goto(base + "/school/?select=berkeley", { waitUntil: "networkidle0" }); await sleep(500);
  record("school: class columns and order", await page.evaluate(() => [...document.querySelectorAll(".class-col")].map((c) => [...c.querySelectorAll(".code")].map((x) => x.textContent).join(" ")).join(" | ")
    === "CS 184 CS 180 CS 189 | CS 162 CS 168 CS 160 INFO 153A INFO 153B | CS 170 CS 70 CS 61B CS 61A EECS 16A EECS 16B"));
  record("school ?select=berkeley: focused, no focus ring", await page.evaluate(() => document.activeElement?.dataset.id === "berkeley" && !document.querySelector(":focus-visible")));
  await page.evaluate(() => localStorage.removeItem("v2-projects-view"));
  record("switch: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
}
// Row mode on a phone: the row swipes sideways; the page still scrolls.
{
  const { page, errs } = await open("/projects/", { width: 390, height: 844 });
  const r = await page.evaluate(() => { const row = document.querySelector("#stage .stage-row"), s = getComputedStyle(row); return { x: s.overflowX, focus: !!row.querySelector(".feature.focus"), wide: row.scrollWidth > row.clientWidth }; });
  record("projects row@390: scrolls sideways with a focused item", r.x === "auto" && r.focus && r.wide, JSON.stringify(r));
  record("projects row@390: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
}
// Row mode, sound: Tab ticks, hovering and drifting are silent.
{
  const { page } = await open("/projects/");
  await page.mouse.click(5, 5); await clearLog(page);
  const box = await page.$eval('#stage .feature.focus', (e) => { const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
  await page.mouse.move(box[0], box[1]); await sleep(200); await page.mouse.move(5, 5); await sleep(1500);
  record("sound: hovering and drifting the row are silent", (await log(page)).length === 0, (await log(page)).join());
  await page.focus('#stage .feature[data-project="ray"]:not(.copy)'); await sleep(150); await clearLog(page);
  await page.keyboard.press("Tab"); await sleep(150);
  record("sound: Tab to the next project ticks", (await log(page)).join() === "tick", (await log(page)).join());
  await page.close();
}
// Row mode keeps drifting after ?select, after an overlay closes, after List -> Row; pinch-zoom wheels pass; a paused row still wraps.
{
  const { page, errs } = await open("/projects/?select=nerf&view=row"); await sleep(500);
  const L = () => page.$eval("#stage .stage-row", (r) => r.scrollLeft);
  record("drift: ?select centres NeRF", await page.evaluate(() => document.querySelector("#stage .feature.focus")?.dataset.project === "nerf"));
  const a = await L(); await sleep(5500); const b = await L();
  record("drift: ?select does not stop the drift", Math.abs(b - a) > 20, a + " -> " + b);
  await page.evaluate(() => document.querySelector('#stage .feature[data-project="rgb"]:not(.copy)').click()); await sleep(500);
  await page.keyboard.press("Escape"); await sleep(600);
  const c = await L(); await sleep(5500); const d = await L();
  record("drift: resumes after an overlay closes", Math.abs(d - c) > 20, c + " -> " + d);
  await page.evaluate(() => { document.querySelector('.view-switch [data-view="list"]').click(); }); await sleep(2500);
  await page.evaluate(() => { document.querySelector('.view-switch [data-view="row"]').click(); }); await sleep(800);
  const e1 = await L(); await sleep(1000); const e2 = await L();
  record("drift: List -> Row resumes after the hold, not 2 s later", Math.abs(e2 - e1) > 10, e1 + " -> " + e2);
  const ctrl = await page.evaluate(() => { const r = document.querySelector("#stage .stage-row"); const ev = new WheelEvent("wheel", { deltaY: 100, ctrlKey: true, cancelable: true, bubbles: true }); r.dispatchEvent(ev); return ev.defaultPrevented; });
  record("wheel: ctrl+wheel (pinch-zoom) is not blocked", ctrl === false);
  await page.click("#stage .features-toggle"); await sleep(200);
  const w = await page.evaluate(async () => { const r = document.querySelector("#stage .stage-row"), max = r.scrollWidth - r.clientWidth; r.scrollLeft = max; await new Promise((x) => setTimeout(x, 300)); return [max, r.scrollLeft]; });
  record("paused row still wraps at the end", w[1] < w[0] - 50, w.join(" -> "));
  record("drift: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
}
// Hover in place: the centre only breathes; a hovered project becomes the focus where it stands and plays;
// the drift carries on while it is hovered, passing the focus on as projects slide under the mouse; leaving hands the focus back and the drift carries on. A click on a side
// project brings it to the centre; a click on the centre one opens it.
{
  const { page, errs } = await open("/projects/?select=nerf&view=row"); await sleep(500);
  const sel = (id) => `#stage .feature:not(.copy)[data-project="${id}"]`;
  const state = (id) => page.evaluate((s) => {
    const b = document.querySelector(s), art = [...stage.drawings].find(([x]) => x === b)?.[1], row = b.parentElement, q = b.getBoundingClientRect(), p = row.getBoundingClientRect();
    return { focus: b.classList.contains("focus"), scale: +getComputedStyle(b).getPropertyValue("--stage-scale"), on: art?.on, off: Math.round(q.left + q.width / 2 - (p.left + row.clientWidth / 2)) };
  }, sel(id));
  const centreOf = (id) => page.$eval(sel(id), (e) => { const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height * 0.4]; });
  const L = () => page.$eval("#stage .stage-row", (r) => r.scrollLeft);
  let a = await state("nerf");
  record("hover: the centre project is the focus but only breathes", a.focus && a.on === false, JSON.stringify(a));
  const s0 = await state("stitching"), [bx, by] = await centreOf("stitching"); await page.mouse.move(bx, by); await sleep(350);
  const b = await state("stitching"); a = await state("nerf");
  record("hover: the hovered project takes the focus where it stands, full size, drawing on", b.focus && b.scale > 0.99 && b.on === true && b.off <= s0.off + 3 && b.off >= s0.off - 20, JSON.stringify([s0, b]));
  record("hover: the old centre drops to side size, its drawing off", !a.focus && a.scale <= 0.651 && a.on === false, JSON.stringify(a));
  const h1 = await L(); await sleep(600); const h2 = await L();
  record("hover: the drift carries on while a project is hovered", Math.abs(h2 - h1) > 8, h1 + " -> " + h2);
  // Rest just inside the hovered project's right edge: the drift carries it out from under the mouse.
  const [ex, ey] = await page.$eval(sel("stitching"), (e) => { const q = e.getBoundingClientRect(); return [q.right - 6, q.top + q.height * 0.4]; });
  await page.mouse.move(ex, ey); await sleep(1300);
  const pass = await page.evaluate(([x, y]) => { const u = document.elementFromPoint(x, y)?.closest(".feature"); return { stitching: document.querySelector('#stage .feature:not(.copy)[data-project="stitching"]').classList.contains("focus"), under: u?.dataset.project ?? null, underFocus: u ? u.classList.contains("focus") : null }; }, [ex, ey]);
  record("hover: as a project drifts out from under the mouse, the focus passes on", !pass.stitching && pass.underFocus !== false, JSON.stringify(pass));
  const [cx, cy] = await centreOf("diffusion"); await page.mouse.move(cx, cy); await sleep(60);
  record("hover: moving straight to another project moves the focus with it", (await state("diffusion")).focus && !(await state("stitching")).focus && !(await state("nerf")).focus);
  await page.mouse.move(640, 880); await sleep(350);
  a = await state("nerf");
  record("hover: leaving hands the focus back to the centre project", a.focus && a.on === false, JSON.stringify(a));
  const d1 = await L(); await sleep(1000); const d2 = await L();
  record("hover: the drift resumes right away after leaving", Math.abs(d2 - d1) > 10, d1 + " -> " + d2);
  // Click a side project: it comes to the centre, no overlay. Click it again: it opens.
  const [kx, ky] = await centreOf("stitching"); await page.mouse.click(kx, ky); await sleep(900);
  const k = await state("stitching");
  record("click: a side project comes to the centre instead of opening", Math.abs(k.off) <= 3 && !(await page.$eval("#detail", (d) => d.open)), JSON.stringify(k));
  const [ox, oy] = await centreOf("stitching"); await page.mouse.click(ox, oy); await sleep(400);
  record("click: the centre project opens", await page.$eval("#detail", (d) => d.open) && (await page.$eval("#detailTitle", (t) => t.textContent)) === (await page.evaluate(() => items.stitching.title)));
  await page.keyboard.press("Escape"); await sleep(400);
  record("hover: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
}
{
  const { page } = await open("/projects/", { reduced: true }); await sleep(300);
  const q = await page.$eval('#stage .feature:not(.copy)[data-project="cloth"]', (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await page.mouse.move(q[0], q[1]); await sleep(100);
  const f = await page.evaluate(() => document.querySelector("#stage .feature.focus")?.dataset.project);
  record("hover, reduced motion: hovering still moves the focus", f === "cloth", f);
  await page.close();
}
// After a click selects a project (bringing it to the centre), only it can be hovered until the drift moves
// again; a click on another project hands the selection over; once the drift resumes everything hovers again.
{
  const { page, errs } = await open("/projects/?select=nerf&view=row"); await sleep(500);
  const st = (id) => page.evaluate((id) => { const b = document.querySelector(`#stage .feature:not(.copy)[data-project="${id}"]`), art = [...stage.drawings].find(([x]) => x === b)?.[1], r = b.parentElement, q = b.getBoundingClientRect(), p = r.getBoundingClientRect(); return { focus: b.classList.contains("focus"), on: art?.on, off: Math.round(q.left + q.width / 2 - p.left - r.clientWidth / 2) }; }, id);
  const pt = (id) => page.$eval(`#stage .feature:not(.copy)[data-project="${id}"]`, (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.4]; });
  const L = () => page.$eval("#stage .stage-row", (r) => r.scrollLeft);
  const q = await pt("stitching");
  await page.mouse.click(q[0], q[1]); await sleep(1000);
  let s1 = await st("stitching"), r1 = await st("rgb");
  record("select: the clicked project keeps the focus while others slide under the mouse", s1.focus && Math.abs(s1.off) <= 3 && !r1.focus && r1.on === false, JSON.stringify([s1, r1]));
  await page.mouse.move(q[0] + 12, q[1]); await sleep(80); await page.mouse.move(q[0] + 30, q[1] + 10); await sleep(200);
  r1 = await st("rgb");
  record("select: moving over another project doesn't hover it", !r1.focus && r1.on === false, JSON.stringify(r1));
  const c = await pt("stitching"); await page.mouse.move(c[0], c[1]); await sleep(300);
  s1 = await st("stitching"); const a1 = await L(); await sleep(2600); const a2 = await L();
  record("select: the selected project still hovers, and the drift resumes 2 s after the click anyway", s1.focus && s1.on === true && Math.abs(a2 - a1) > 10, JSON.stringify(s1) + " " + a1 + " -> " + a2);
  // Hand over: click the next project, which ignores hover but still takes clicks.
  const n = await pt("rgb"); await page.mouse.click(n[0], n[1]); await sleep(1000);
  const r2 = await st("rgb"), s2 = await st("stitching");
  record("select: a click on another project hands the selection over and centres it", r2.focus && Math.abs(r2.off) <= 3 && !s2.focus && !(await page.$eval("#detail", (d) => d.open)), JSON.stringify([r2, s2]));
  // Release: rest over a non-selected project; after the 2 s hold the drift moves, and hover works again.
  const f = await pt("filters"); await page.mouse.move(f[0], f[1]); await sleep(300);
  record("select: during the selection a resting mouse elsewhere doesn't hold the row", !(await st("filters")).focus);
  await sleep(2600);
  const f2 = await st("filters");
  record("select: once the drift moves again, hover is back", f2.focus && f2.on === true, JSON.stringify(f2));
  record("select: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
}
// The compact ruler: a long tick for each project 50px apart on the ruler, short ones every 10px, a still
// centre mark; the ticks slide as the row moves; clicking a long tick centres its project; dragging moves
// the row a slot per 50px; scrolling by hand ticks as projects pass the mark.
{
  const { page, errs } = await open("/projects/?select=nerf&view=row"); await sleep(400);
  const probe = () => page.evaluate(() => {
    const c = document.querySelector("#stage .ruler"), r = document.querySelector("#stage .stage-row"), cb = c.getBoundingClientRect(), d = c.width / cb.width;
    const g = c.getContext("2d"), px = (x, y) => g.getImageData(Math.round(x * d), Math.round(y * d), 1, 1).data[3];
    const shown = [...r.querySelectorAll(".feature")].filter((b) => b.offsetParent), slot = shown[1].offsetLeft - shown[0].offsetLeft, mid = r.scrollLeft + r.clientWidth / 2;
    const xs = shown.map((b) => cb.width / 2 + (b.offsetLeft + b.offsetWidth / 2 - mid) / slot * 50).filter((x) => x > 50 && x < cb.width - 50 && Math.abs(x - cb.width / 2) > 4);
    return { w: Math.round(cb.width), h: cb.height, majors: xs.map((x) => px(x, cb.height - 18)), minors: xs.map((x) => px(x + 10, cb.height - 2)), between: xs.filter((x) => Math.abs(x + 5 - cb.width / 2) > 3).map((x) => px(x + 5, cb.height - 2)), minorTop: xs.map((x) => px(x + 10, cb.height - 14)), mark: px(cb.width / 2, 1), xs: xs.map(Math.round) };
  });
  const r1 = await probe();
  record("ruler: compact, long ticks under each project 50px apart, short ticks every 10px", r1.w <= 560 && r1.majors.length >= 4 && r1.majors.every((v) => v > 80) && r1.minors.every((v) => v > 40) && r1.between.every((v) => v === 0) && r1.minorTop.every((v) => v === 0), JSON.stringify(r1));
  record("ruler: the centre mark is drawn", r1.mark > 200, JSON.stringify(r1));
  await sleep(1200); const r2 = await probe();
  record("ruler: the ticks slide as the row drifts, past the still mark", r2.xs[0] !== r1.xs[0] && r2.mark > 200 && r2.majors.every((v) => v > 80), JSON.stringify([r1.xs, r2.xs]));
  await page.click("#stage .features-toggle"); await sleep(200);
  const t = await page.evaluate(() => {
    const c = document.querySelector("#stage .ruler"), cb = c.getBoundingClientRect(), r = document.querySelector("#stage .stage-row");
    const shown = [...r.querySelectorAll(".feature")].filter((b) => b.offsetParent), slot = shown[1].offsetLeft - shown[0].offsetLeft, mid = r.scrollLeft + r.clientWidth / 2;
    const next = shown.find((b) => { const k = (b.offsetLeft + b.offsetWidth / 2 - mid) / slot; return k > 1.5 && k < 2.5; });
    const k = (next.offsetLeft + next.offsetWidth / 2 - mid) / slot;
    return { x: cb.left + cb.width / 2 + k * 50, y: cb.top + cb.height - 4, id: next.dataset.project };
  });
  await page.mouse.click(t.x, t.y); await sleep(1000);
  record("ruler: clicking a long tick centres its project", await page.evaluate((id) => document.querySelector("#stage .feature.focus")?.dataset.project === id, t.id), t.id);
  await clearLog(page);
  const before = await page.$eval("#stage .stage-row", (e) => e.scrollLeft), slot = await page.$eval("#stage .stage-row .feature", (b) => b.nextElementSibling.offsetLeft - b.offsetLeft);
  const c = await page.$eval("#stage .ruler", (e) => { const q = e.getBoundingClientRect(); return [q.left + q.width / 2 + 3, q.top + q.height / 2]; });
  await page.mouse.move(c[0], c[1]); await page.mouse.down(); await page.mouse.move(c[0] - 50, c[1], { steps: 6 }); await page.mouse.move(c[0] - 100, c[1], { steps: 6 }); await page.mouse.up(); await sleep(200);
  const after = await page.$eval("#stage .stage-row", (e) => e.scrollLeft);
  record("ruler: dragging 100px moves the row two projects, the same way", Math.abs(after - before - 2 * slot) <= 6, before + " -> " + after + " (slot " + slot + ")");
  record("ruler: projects passing the mark by hand tick", (await log(page)).filter((x) => x === "tick").length >= 2, (await log(page)).join());
  record("ruler: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
}
// Load: the stage's sizes snap into place; no side project shows full size, even for a frame. Same after List -> Row.
{
  const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 900 });
  await page.evaluateOnNewDocument(() => {
    try { sessionStorage.setItem("apertureShown", "1"); } catch {}
    window.__maxSide = 0;
    const sample = () => {
      for (const b of document.querySelectorAll("#stage .feature")) {
        if (!b.offsetParent || b.classList.contains("focus")) continue;
        const m = getComputedStyle(b).transform, a = m.startsWith("matrix(") ? +m.slice(7).split(",")[0] : 1;
        window.__maxSide = Math.max(window.__maxSide, a);
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await page.goto(base + "/projects/", { waitUntil: "networkidle0" }); await sleep(600);
  let m = await page.evaluate(() => window.__maxSide);
  record("load: no side project shows enlarged while the row settles", m > 0 && m <= 0.651, String(m));
  await page.evaluate(() => document.querySelector('.view-switch [data-view="list"]').click()); await sleep(300);
  await page.evaluate(() => { window.__maxSide = 0; document.querySelector('.view-switch [data-view="row"]').click(); }); await sleep(600);
  m = await page.evaluate(() => window.__maxSide);
  record("List -> Row: no side project shows enlarged", m > 0 && m <= 0.651, String(m));
  await page.close();
}
// Reduced motion: the row stands still but still centres and sizes.
{
  const { page, errs } = await open("/projects/", { reduced: true });
  const a = await page.evaluate(() => document.querySelector("#stage .stage-row").scrollLeft); await sleep(800);
  const r = await page.evaluate(() => ({ still: document.querySelector("#stage .stage-row").scrollLeft, focus: document.querySelector("#stage .feature.focus")?.dataset.project }));
  record("projects row, reduced motion: no drift, first project centred", r.still === a && r.focus === "ray", JSON.stringify(r));
  record("projects row, reduced motion: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
}
// List mode search: filters as you type, says when nothing matches, Escape clears. Behind a flag: a build without
// PUBLIC_V2_SEARCH=true has no box, and these checks only confirm that.
search: {
  const { page, errs } = await open("/projects/?view=list");
  if (!(await page.$("#search"))) {
    record("search: hidden behind its flag in this build", !(await page.$("#empty")) && errs.length === 0, errs.join(" | "));
    await page.close(); break search;
  }
  const shown = () => page.evaluate(() => [...document.querySelectorAll("#rows .item")].filter((b) => !b.hidden).map((b) => b.dataset.id).join());
  record("search: everything shows at first", (await shown()) === "ray,cloth,diffusion,nerf,stitching,rgb,filters,photo", await shown());
  const top0 = await page.$eval("#search", (s) => s.getBoundingClientRect().top);
  await page.type("#search", "PyTorch"); await sleep(150);
  record("search: matches subtitles, case-insensitively", (await shown()) === "diffusion,nerf", await shown());
  await page.evaluate(() => { const s = document.querySelector("#search"); s.value = ""; s.dispatchEvent(new Event("input")); });
  await page.type("#search", "homography"); await sleep(150);
  record("search: matches the write-up", (await shown()) === "stitching", await shown());
  record("search: the preview follows the first match", await page.evaluate(() => document.querySelector(".item.active")?.dataset.id === "stitching"));
  await page.evaluate(() => { const s = document.querySelector("#search"); s.value = ""; s.dispatchEvent(new Event("input")); });
  await page.type("#search", "zebra"); await sleep(150);
  const top1 = await page.$eval("#search", (s) => s.getBoundingClientRect().top);
  record("search: the box stays put while results change", Math.abs(top1 - top0) <= 1, top0 + " -> " + top1);
  const e = await page.evaluate(() => ({ text: document.querySelector("#empty").hidden ? "" : document.querySelector("#empty").textContent, art: document.querySelector("#art").children.length }));
  record("search: no match says so and empties the preview", (await shown()) === "" && e.text === "No projects match" && e.art === 0, JSON.stringify(e));
  await page.keyboard.press("Escape"); await sleep(150);
  record("search: Escape clears it", (await shown()).split(",").length === 8 && (await page.$eval("#search", (s) => s.value)) === "" && (await page.$eval("#empty", (x) => x.hidden)), await shown());
  record("search: not put in the URL", await page.evaluate(() => !location.search.includes("zebra")));
  record("search: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
}

// List mode search on a phone: the list column keeps the full width however many rows match.
{
  const { page, errs } = await open("/projects/?view=list", { width: 390, height: 844 });
  const gap = () => page.evaluate(() => Math.abs(document.querySelector(".list-col").getBoundingClientRect().width - document.querySelector("#archive").clientWidth));
  const g0 = await gap();
  record("search 390: list column fills the width with every row", g0 <= 1, String(g0));
  if (await page.$("#search")) {
    await page.type("#search", "pytorch"); await sleep(150);
    const g1 = await gap();
    record("search 390: and with two matches", g1 <= 1, String(g1));
  }
  record("search 390: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
}

// Page change from the bar: the page falls away, the bar stays, the next page rises in and ends fully shown.
{
  const settled = (page) => page.evaluate(() => ({
    path: location.pathname, rise: document.documentElement.classList.contains("rise"), flag: sessionStorage.getItem("v2-rise"),
    hidden: [...document.querySelectorAll("main, main>section>*, .site-foot")].filter((e) => getComputedStyle(e).opacity !== "1").length,
    own: document.getAnimations().filter((a) => !(a instanceof CSSAnimation) && !(a instanceof CSSTransition)).length,
  }));
  for (const [from, to, width] of [["/school/", "/projects/", 1280], ["/projects/", "/", 1280], ["/", "/work/", 1280], ["/about/", "/school/", 390]]) {
    const { page, errs } = await open(from, { width });
    const barTop = await page.$eval("#bar", (b) => b.getBoundingClientRect().top);
    const nav = page.waitForNavigation();
    await page.evaluate((to) => document.querySelector(`#bar a[href="${to}"]`).click(), to);
    await sleep(140);
    const mid = await page.evaluate(() => ({ path: location.pathname, leaving: document.documentElement.classList.contains("leaving"),
      moving: document.getAnimations().filter((a) => !(a instanceof CSSAnimation) && !(a instanceof CSSTransition)).length,
      bar: [document.querySelector("#bar").getBoundingClientRect().top, getComputedStyle(document.querySelector("#bar")).opacity] }));
    record(`transition ${from}→${to}: the page falls before it leaves`, mid.path === from && mid.leaving && mid.moving > 0, JSON.stringify(mid));
    record(`transition ${from}→${to}: the bar stays still`, mid.bar[0] === barTop && mid.bar[1] === "1", JSON.stringify(mid.bar));
    await nav; await sleep(80);
    const early = await page.evaluate(() => document.getAnimations().filter((a) => !(a instanceof CSSAnimation) && !(a instanceof CSSTransition)).length);
    record(`transition ${from}→${to}: the next page rises in`, early > 0, String(early));
    await sleep(1100);
    const end = await settled(page);
    record(`transition ${from}→${to}: ends fully shown`, end.path === to && !end.rise && end.flag === null && end.hidden === 0 && end.own === 0, JSON.stringify(end));
    record(`transition ${from}→${to}: no errors`, errs.length === 0, errs.join(" | "));
    await page.close();
  }
  // Back after a transition: the page is whole again.
  {
    const { page } = await open("/school/");
    await page.evaluate(() => addEventListener("pageshow", (e) => { if (e.persisted) window.__fromCache = true; }));
    const nav = page.waitForNavigation();
    await page.evaluate(() => document.querySelector('#bar a[href="/work/"]').click()); await nav; await sleep(900);
    await page.goBack(); await sleep(900);
    const end = await settled(page);
    const cached = await page.evaluate(() => performance.getEntriesByType("navigation")[0]?.type === "back_forward" && window.__fromCache === true);
    record("transition: Back shows the page whole", end.path === "/school/" && end.hidden === 0 && end.own === 0 && !end.rise, JSON.stringify({ ...end, cached }));
    await page.close();
  }
  // No sideways jump (seen with always-on scrollbars): the gutter is kept on every page, and a page that fits the screen may not scroll while it rises.
  {
    const { page } = await open("/work/");
    const gutter = await page.evaluate(() => getComputedStyle(document.documentElement).scrollbarGutter);
    const nav = page.waitForNavigation();
    await page.evaluate(() => document.querySelector('#bar a[href="/school/"]').click()); await nav;
    const during = await page.waitForFunction(() => document.documentElement.classList.contains("hold"), { timeout: 1500 }).then(() => true, () => false);
    await sleep(1200);
    const after = await page.evaluate(() => document.documentElement.classList.contains("hold"));
    record("transition: scrollbar space kept, School held still while it rises", gutter === "stable" && during && !after, JSON.stringify({ gutter, during, after }));
    await page.close();
  }
  // Reduced motion: straight to the next page, nothing hidden or moving.
  {
    const { page } = await open("/school/", { reduced: true });
    const nav = page.waitForNavigation({ waitUntil: "networkidle0" });
    const mid = await page.evaluate(() => { document.querySelector('#bar a[href="/about/"]').click(); return document.documentElement.classList.contains("leaving"); });
    await nav;
    const end = await settled(page);
    record("transition reduced: no fall, no rise", !mid && end.path === "/about/" && !end.rise && end.hidden === 0 && end.own === 0, JSON.stringify({ mid, ...end }));
    await page.close();
  }
  // A link to the page you are on, and a new-tab click, are left alone.
  {
    const { page } = await open("/school/");
    const same = await page.evaluate(() => { document.addEventListener("click", (e) => e.preventDefault(), { once: true }); const e = new MouseEvent("click", { bubbles: true, cancelable: true }); document.querySelector('#bar a[href="/school/"]').dispatchEvent(e); return document.documentElement.classList.contains("leaving"); });
    const meta = await page.evaluate(() => { const a = document.querySelector('#bar a[href="/work/"]'); let prevented = null;
      document.addEventListener("click", (e) => { prevented = e.defaultPrevented; e.preventDefault(); }, { once: true });
      a.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, metaKey: true })); return [prevented, document.documentElement.classList.contains("leaving")]; });
    record("transition: current page link and ⌘-click are left alone", !same && meta[0] === false && !meta[1], JSON.stringify({ same, meta }));
    await page.close();
  }
}

// The main addresses: the old /v2/ ones forward (keeping ?select and #hash), the old site's pages still load and
// open the new Home in full, and search engines get the new pages and the reports only.
{
  for (const [from, to] of [["/v2/", "/"], ["/v2/work/", "/work/"], ["/v2/school/", "/school/"], ["/v2/projects/", "/projects/"], ["/v2/about/", "/about/"], ["/v2/cities/", "/cities/"]]) {
    const { page } = await open(from); await sleep(200);
    record(`redirect ${from} → ${to}`, new URL(page.url()).pathname === to, page.url());
    await page.close();
  }
  const sel = await open("/v2/work/?select=boeing"); await sleep(900);
  record("redirect keeps ?select: /v2/work/?select=boeing centres Boeing", await sel.page.evaluate(() => location.pathname === "/work/" && location.search === "?select=boeing" && document.querySelector("#stage .feature.focus")?.dataset.project === "boeing"));
  await sel.page.close();
  const ph = await open("/v2/#photography"); await sleep(600);
  record("redirect keeps #hash: /v2/#photography → /about/", new URL(ph.page.url()).pathname === "/about/", ph.page.url());
  await ph.page.close();
  const old = await open("/reports/cloth/"); await sleep(600);
  record("old site: a report still loads", await old.page.evaluate(() => !document.body.dataset.hoangV2 && document.title.length > 0 && !!document.querySelector("main")));
  await old.page.evaluate(() => document.querySelector('a[href="/"]').click()); await sleep(2500);
  record("old site: its Home link opens the new Home in full", await old.page.evaluate(() => location.pathname === "/" && document.body.dataset.hoangV2 === "double-exposure" && !!document.querySelector("#bar .mark")));
  await old.page.close();
  const robots = await (await fetch(base + "/robots.txt")).text();
  record("robots.txt: the new pages and the reports, nothing else", ["Allow: /$", "Allow: /work/$", "Allow: /school/$", "Allow: /projects/$", "Allow: /about/$", "Allow: /reports/"].every((l) => robots.includes(l)) && !robots.includes("/posts/") && robots.includes("Disallow: /"), robots);
  const map = [...(await (await fetch(base + "/sitemap-0.xml")).text()).matchAll(/<loc>([^<]+)/g)].map((m) => new URL(m[1]).pathname);
  record("sitemap: the new pages and the reports only", ["/", "/work/", "/school/", "/projects/", "/about/"].every((p) => map.includes(p)) && map.every((p) => ["/", "/work/", "/school/", "/projects/", "/about/"].includes(p) || p.startsWith("/reports/")), map.join(" "));
  const idx = await open("/work/");
  record("main pages: indexable, with a canonical address", await idx.page.evaluate(() => !document.querySelector('meta[name="robots"]') && document.querySelector('link[rel="canonical"]')?.href === "https://hoang.gg/work/"));
  await idx.page.close();
}
// @@MORE@@ (later tasks insert sections above this line)
await browser.close();
console.log(results.every(Boolean) ? "ALL PASS" : "SOME FAIL");
