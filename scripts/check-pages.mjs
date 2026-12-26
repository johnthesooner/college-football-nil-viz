/**
 * Open every page in real Chrome at four widths and fail on any problem: an accessibility
 * violation (axe, WCAG 2.2 AA), a console error, sideways scrolling, a broken internal link,
 * or a control the keyboard can't reach.
 *
 * Usage: start the app, then npm run check:pages
 * Override with BASE_URL and CHROME_PATH, as in capture-screenshots.mjs.
 */
import { createRequire } from "node:module";
import puppeteer from "puppeteer-core";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3010";
const CHROME_PATH =
  process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const PAGES = [
  "/",
  "/play",
  "/playoff",
  "/explore",
  "/explore?sport=all&measure=growth&schools=tennessee,oklahoma&dollars=2025",
  "/explore?sport=bowling-women&measure=revenue&schools=",
  "/schools",
  ...["alabama", "arkansas", "auburn", "florida", "georgia", "kentucky", "lsu", "mississippi-state"].map((s) => `/schools/${s}`),
  ...["missouri", "oklahoma", "ole-miss", "south-carolina", "tennessee", "texas", "texas-am", "vanderbilt"].map((s) => `/schools/${s}`),
  "/rivals",
  "/rivals/alabama-auburn",
  "/rivals/texas-texas-am",
  "/rivals/georgia-vanderbilt",
  "/trends",
  "/trends?team=basketball-women&money=revenue&school=lsu&dollars=reported",
  "/forecast",
  "/forecast?pay=law&offset=0.5&tv=30000000",
  "/results",
  "/built",
  "/oklahoma",
];
const WIDTHS = [375, 768, 1280, 1920];

async function runAxe(page, where) {
  const violations = await page.evaluate(async () => {
    const result = await window.axe.run(
      { exclude: ["nextjs-portal"] },
      { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] },
    );
    return result.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0].target.join(" ")}`);
  });
  for (const v of violations) problems.push(`${where}: ${v}`);
}

/** Finish the game, and on the front page turn the $0 over and reveal the line, checking each state. */
async function play(page, where, whole) {
  const press = async (text) => {
    const found = await page.evaluate((t) => {
      const button = [...document.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith(t));
      button?.click();
      return Boolean(button);
    }, text);
    if (!found) problems.push(`${where}: no "${text}" button`);
    await new Promise((r) => setTimeout(r, 500)); // let the turn finish
  };
  if (whole) {
    await press("Oklahoma");
    await page.focus("input[aria-valuetext^='$']");
    await page.keyboard.press("ArrowRight");
    await press("Show the real line");
  }
  await press("It's School B");
  await runAxe(page, `${where}, round 1 answered`);
  await press("Next round");
  await press("It's School A");
  await press("Next round");
  await press("It's School C");
  await press("See your score");
  await runAxe(page, `${where}, score shown`);
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  if (extra > 0) problems.push(`${where}: scrolls sideways by ${extra}px after playing`);
}

const browser = await puppeteer.launch({ executablePath: CHROME_PATH, headless: "new", args: ["--no-sandbox"] });
const problems = [];
const links = new Set();

for (const path of PAGES) {
  for (const width of WIDTHS) {
    const page = await browser.newPage();
    const where = `${path} at ${width}px`;
    page.on("pageerror", (e) => problems.push(`${where}: ${e.message}`));
    page.on("console", (m) => {
      if (["error", "warn"].includes(m.type())) problems.push(`${where}: console ${m.type()}: ${m.text().slice(0, 200)}`);
    });
    await page.setViewport({ width, height: 900 });
    const response = await page.goto(BASE_URL + path, { waitUntil: "networkidle2", timeout: 60000 });
    if (!response || response.status() >= 400) problems.push(`${where}: status ${response?.status()}`);
    // Open everything that starts closed, so it is checked too.
    await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));

    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    if (extra > 0) problems.push(`${where}: scrolls sideways by ${extra}px`);

    await page.addScriptTag({ path: AXE });
    await runAxe(page, where);
    if (path === "/" || path === "/play") await play(page, where, path === "/");

    for (const href of await page.$$eval("a[href^='/']", (a) => a.map((x) => x.getAttribute("href")))) links.add(href);
    await page.close();
  }
}

for (const href of links) {
  const [path, anchor] = href.split("#");
  const response = await fetch(BASE_URL + path);
  if (!response.ok) problems.push(`${href}: status ${response.status}`);
  else if (anchor && !(await response.text()).includes(`id="${anchor}"`)) problems.push(`${href}: no such section`);
}

// Tab through each main page. Every visible control must take focus.
for (const path of ["/", "/play", "/playoff", "/schools/georgia", "/rivals", "/explore", "/trends", "/forecast", "/results", "/built"]) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  await page.goto(BASE_URL + path, { waitUntil: "networkidle2" });
  const total = await page.evaluate(() => {
    const controls = [...document.querySelectorAll("a[href], button:not(:disabled), select, input:not(:disabled), summary")];
    const visible = controls.filter((c) => c.checkVisibility() && !c.closest("nextjs-portal"));
    visible.forEach((c) => c.setAttribute("data-control", ""));
    return visible.length;
  });
  for (let i = 0; i < total + 40; i++) {
    await page.keyboard.press("Tab");
    await page.evaluate(() => document.activeElement?.setAttribute("data-reached", ""));
  }
  // Tab enters a radio group once, and the arrow keys move inside it. One reached means all are.
  const missed = await page.$$eval("[data-control]:not([data-reached])", (c) =>
    c
      .filter((x) => !(x.type === "radio" && document.querySelector(`input[name="${x.name}"][data-reached]`)))
      .map((x) => x.outerHTML.slice(0, 100)),
  );
  if (missed.length > 0) problems.push(`${path}: keyboard can't reach ${missed.length} of ${total}, such as ${missed[0]}`);
  await page.close();
}

await browser.close();
console.log(`${PAGES.length} pages at ${WIDTHS.length} widths, ${links.size} links: ${problems.length} problems`);
for (const p of problems) console.log("  " + p);
process.exit(problems.length > 0 ? 1 : 0);
