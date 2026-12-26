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
  await page.goto(base + url, { waitUntil: "networkidle0" }); await sleep(400);
  return { page, errs };
}
const PAGES = [["/v2/", "home", "Christopher Hoang · Software Engineer"], ["/v2/projects/", "projects", "Projects · hoang.gg"], ["/v2/work/", "work", "Work · hoang.gg"], ["/v2/cities/", "cities", "Cities · hoang.gg"], ["/v2/about/", "about", "About · hoang.gg"]];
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
  record(`${key}@${width}: nav links`, info.links === "/v2/work/ /v2/projects/ /v2/cities/ /v2/about/", info.links);
  record(`${key}@${width}: current link`, key === "home" ? info.current.length === 0 : info.current.join() === `/v2/${key}/`, info.current.join());
  await page.evaluate(() => document.querySelector("#bar .resume-link").click()); await sleep(200);
  record(`${key}@${width}: résumé opens`, await page.$eval("#detail", (d) => d.open && !!d.querySelector(".cv")));
  record(`${key}@${width}: no errors`, errs.length === 0, errs.join(" | "));
  await page.close();
}
// Home: the hero only.
{
  const { page, errs } = await open("/v2/");
  const h = await page.evaluate(() => ({
    sections: [...document.querySelectorAll("main > section")].map((s) => s.id).join(),
    icons: document.querySelectorAll(".feature:not(.copy)").length,
    replay: !!document.querySelector("#replay"),
  }));
  record("home: only the hero section", h.sections === "home", h.sections);
  record("home: six hero icons", h.icons === 6, String(h.icons));
  record("home: replay intro present", h.replay);
  await page.click('.feature[data-project="nerf"]'); await sleep(300);
  record("home: a hero icon opens its overlay", await page.$eval("#detailTitle", (t) => t.textContent) === "Neural Radiance Fields");
  await page.keyboard.press("Escape"); await sleep(150);
  await page.evaluate(() => document.querySelector('[data-org="boeing"]').click()); await sleep(300);
  record("home: a strip logo opens its job", await page.$eval("#detailTitle", (t) => t.textContent) === "Boeing");
  record("home: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
}
// Old in-page links forward.
for (const [hash, dest] of [["#work", "/v2/projects/"], ["#about", "/v2/about/"], ["#photography", "/v2/about/"]]) {
  const page = await browser.newPage();
  await page.goto(base + "/v2/" + hash, { waitUntil: "networkidle0" });
  record(`old link /v2/${hash} → ${dest}`, new URL(page.url()).pathname === dest, page.url());
  await page.close();
}
{
  const { page, errs } = await open("/v2/projects/");
  const rows = await page.$$eval("#rows .item", (r) => r.map((x) => x.dataset.id).join());
  record("projects: eight rows in order", rows === "ray,cloth,diffusion,nerf,stitching,rgb,filters,photo", rows);
  record("projects: no category toggle", !(await page.$("[data-category]")));
  await page.hover('#rows .item[data-id="rgb"]'); await sleep(400);
  record("projects: preview draws", await page.$eval("#art canvas", (c) => c.width > 0));
  await page.click('#rows .item[data-id="cloth"]'); await sleep(300);
  record("projects: a row opens its overlay", await page.$eval("#detail", (d) => d.open));
  await page.evaluate(() => [...document.querySelectorAll(".project-foot button")][0].click()); await sleep(200);
  record("projects: All projects closes and selects the row", await page.evaluate(() => !document.querySelector("#detail").open && document.querySelector(".item.active")?.dataset.id === "cloth"));
  record("projects: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
  const deep = await open("/v2/projects/#nerf"); await sleep(300);
  record("projects: #nerf opens NeRF", await deep.page.$eval("#detail", (d) => d.open));
  await deep.page.close();
}
{
  const { page, errs } = await open("/v2/work/");
  const order = await page.$$eval("#timeline li", (l) => l.map((x) => x.dataset.id).join());
  record("work: five entries, newest first", order === "visa,sky,boeing,vive,nasa", order);
  record("work: dates shown", await page.$eval('#timeline [data-id="sky"] .when', (e) => e.textContent.includes("Nov 2025")));
  record("work: no dates for Vive or NASA", await page.$$eval('#timeline [data-id="vive"] .when, #timeline [data-id="nasa"] .when', (e) => e.length === 0));
  await page.click('#timeline [data-id="visa"] button'); await sleep(300);
  record("work: entry opens its overlay", await page.$eval("#detailTitle", (t) => t.textContent) === "Visa");
  await page.evaluate(() => [...document.querySelectorAll(".project-foot button")][1].click()); await sleep(300);
  record("work: Next goes to the following job", await page.$eval("#detailTitle", (t) => t.textContent) === "Sky Computing Lab");
  record("work: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
}
{
  const a = await open("/v2/about/");
  record("about: bio present", await a.page.$eval("main", (m) => m.textContent.includes("pixel art in Minecraft")));
  record("about: no photography", !(await a.page.$(".lens")));
  await a.page.evaluate(() => document.querySelector("main .resume-link").click()); await sleep(200);
  record("about: View résumé opens", await a.page.$eval("#detail", (d) => d.open));
  await a.page.close();
  const c = await open("/v2/cities/");
  record("cities: coming-soon line", await c.page.$eval("main", (m) => m.textContent.includes("coming soon")));
  await c.page.close();
}
// Reduced motion: every page loads without errors.
for (const [url, key] of PAGES) {
  const { page, errs } = await open(url, { reduced: true });
  record(`${key}: reduced motion, no errors`, errs.length === 0, errs.join(" | "));
  await page.close();
}
// @@MORE@@ (later tasks insert sections above this line)
await browser.close();
console.log(results.every(Boolean) ? "ALL PASS" : "SOME FAIL");
