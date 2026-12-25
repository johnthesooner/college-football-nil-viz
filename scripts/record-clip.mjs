/**
 * Record a short silent clip of the front page and Rivals: docs/clip.gif for the README, and an
 * MP4 to post. Uses the installed Chrome and ffmpeg.
 *
 * Usage: start the app, then npm run clip -- [folder for the MP4]
 * Override with BASE_URL, CHROME_PATH and FFMPEG_PATH.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3010";
const CHROME_PATH = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const FFMPEG = process.env.FFMPEG_PATH ?? "ffmpeg";
const DOCS = join(dirname(fileURLToPath(import.meta.url)), "..", "docs");
const MP4 = join(resolve(process.argv[2] ?? "."), "nil-in-the-books.mp4");

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const temp = mkdtempSync(join(tmpdir(), "clip-"));
const raw = join(temp, "raw.webm");
const browser = await puppeteer.launch({ executablePath: CHROME_PATH, headless: "new", args: ["--no-sandbox", "--hide-scrollbars"] });

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  // Headless Chrome draws no pointer, so add one that follows the real mouse events.
  await page.evaluateOnNewDocument(() => {
    addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent = `nextjs-portal { display: none }
        #pointer { position: fixed; z-index: 99; width: 22px; height: 22px; margin: -11px; border-radius: 50%;
          background: #f9fafb; border: 3px solid #0a0f1e; pointer-events: none; left: 640px; top: 660px }`;
      const dot = Object.assign(document.createElement("div"), { id: "pointer" });
      document.documentElement.append(style, dot);
      addEventListener("mousemove", (e) => Object.assign(dot.style, { left: `${e.clientX}px`, top: `${e.clientY}px` }), true);
    });
  });
  await page.goto(`${BASE_URL}/rivals/alabama-auburn`, { waitUntil: "networkidle0" }); // warm the page
  await page.goto(BASE_URL, { waitUntil: "networkidle0" });
  await page.mouse.move(640, 660);

  const press = async (selector, text) => {
    const handle = await page.evaluateHandle(
      (s, t) => [...document.querySelectorAll(s)].find((x) => x.textContent.trim().startsWith(t) && x.checkVisibility()),
      selector,
      text,
    );
    const box = await handle.asElement().boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 18 });
    await wait(250);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  };
  const scrollTo = async (selector, offset = 72) => {
    await page.evaluate(
      (s, o) => scrollTo({ top: document.querySelector(s).getBoundingClientRect().top + scrollY - o, behavior: "smooth" }),
      selector,
      offset,
    );
    await wait(1100);
  };

  const recorder = await page.screencast({ path: raw, ffmpegPath: FFMPEG, quality: 12 });
  await wait(2200);
  await press("button", "Oklahoma");
  await wait(3000);

  await scrollTo("#game h3");
  await wait(1800);
  await press("button", "It's School A");
  await wait(3600);

  await scrollTo("svg.cursor-crosshair", 200);
  const chart = await (await page.$("svg.cursor-crosshair")).boundingBox();
  const x = (share) => chart.x + 52 + share * (chart.width - 72);
  const y = (millions) => chart.y + 310 - (millions / 200) * 294;
  await page.mouse.move(x(0), y(43), { steps: 10 });
  await page.mouse.down();
  for (let i = 1; i <= 45; i++) {
    await page.mouse.move(x(i / 45), y(43 + 30 * (i / 45) ** 1.3));
    await wait(22);
  }
  await page.mouse.up();
  await press("button", "Show the real line");
  await wait(3200);

  await page.goto(`${BASE_URL}/rivals`, { waitUntil: "networkidle0" });
  await wait(2200);
  await scrollTo("#by-sport");
  await wait(2600);
  await recorder.stop();
} finally {
  await browser.close();
}

const run = (...args) => execFileSync(FFMPEG, ["-y", "-loglevel", "error", ...args]);
run("-i", raw, "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", MP4);
run("-i", raw, "-vf", "fps=8,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=none", join(DOCS, "clip.gif"));
rmSync(temp, { recursive: true });
console.log(`Wrote ${MP4} and docs/clip.gif`);
