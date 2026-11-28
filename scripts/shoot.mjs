// Full-page desktop and mobile screenshots of every built page, for the tldraw scratchpad.
// Usage: pnpm shoot <folder>   (writes <folder>/YYYY-MM-DD/<page>-<size>.png)
// Keep <folder> outside this repo: screenshots are private.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { chromium } from "playwright-core";

const outRoot = process.argv[2];
if (!outRoot) throw new Error("Usage: pnpm shoot <folder outside the repo>");
const out = join(outRoot, new Date().toLocaleDateString("en-CA")); // en-CA gives YYYY-MM-DD
mkdirSync(out, { recursive: true });

// Every built page except redirect stubs (/cv, /contact)
const pages = readdirSync("dist", { recursive: true })
  .filter((f) => f.endsWith(".html"))
  .filter((f) => !readFileSync(join("dist", f), "utf8").includes('http-equiv="refresh"'))
  .map((f) => "/" + f.replace(/(^|\/)index\.html$/, "").replace(/\.html$/, ""))
  .sort();

const SIZES = {
  desktop: { viewport: { width: 1440, height: 900 } },
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};

const PORT = 4329;
const server = spawn("pnpm", ["exec", "astro", "preview", "--port", String(PORT)], { stdio: "ignore" });
const base = `http://localhost:${PORT}`;
for (let i = 0; ; i++) {
  if (await fetch(base).then(() => true, () => false)) break;
  if (i > 50) throw new Error("astro preview did not start");
  await new Promise((r) => setTimeout(r, 200));
}

const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [size, opts] of Object.entries(SIZES)) {
    // Reduced motion so the fade-up sections are visible in the shot
    const context = await browser.newContext({ ...opts, reducedMotion: "reduce" });
    const page = await context.newPage();
    for (const path of pages) {
      await page.goto(base + path, { waitUntil: "networkidle" });
      const name = (path.slice(1).replaceAll("/", "-") || "home") + `-${size}.png`;
      await page.screenshot({ path: join(out, name), fullPage: true });
      console.log(relative(process.cwd(), join(out, name)));
    }
    await context.close();
  }
} finally {
  await browser.close();
  server.kill();
}
