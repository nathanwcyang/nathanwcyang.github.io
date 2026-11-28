// Checks the built site (dist/): what a visitor or crawler receives. Run with: pnpm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { light as ayu } from "ayu";

/** Built HTML for a site path, e.g. "/" or "/cv". */
function html(path) {
  const clean = path.replace(/^\/|\/$/g, "");
  const file = clean === "404" ? "404.html" : `${clean ? clean + "/" : ""}index.html`;
  return readFileSync(new URL(`../dist/${file}`, import.meta.url), "utf8");
}
/** Text of the page with whitespace collapsed and common entities decoded. */
const flat = (h) => h.replace(/\s+/g, " ").replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"');
/** The HTML of the home-page section with this id, up to the next </section>. */
function section(h, id) {
  const start = h.search(new RegExp(`<section[^>]*\\sid="${id}"`));
  assert.ok(start > -1, `no <section id="${id}">`);
  return h.slice(start, h.indexOf("</section>", start));
}
const PAGES = ["/", "/projects", "/projects/rxcounsel", "/404"];

test("blog is gone from the build", () => {
  assert.ok(!existsSync(new URL("../dist/blog/index.html", import.meta.url)), "dist/blog exists");
  assert.ok(!readFileSync(new URL("../dist/sitemap-0.xml", import.meta.url), "utf8").includes("/blog/"), "sitemap lists /blog/");
});

test("home sections in order: hero, projects, experience, education, skills", () => {
  const h = html("/");
  const at = ["hero", "projects", "experience", "education", "skills"].map((id) => h.search(new RegExp(`<section[^>]*\\sid="${id}"`)));
  at.forEach((i, n) => assert.ok(i > -1, `missing section #${n}`));
  for (let n = 1; n < at.length; n++) assert.ok(at[n] > at[n - 1], "sections out of order");
  assert.ok(!/\sid="(contact|certifications)"/.test(h), "contact or certifications is still its own section");
});

test("hero: photo, name, title, location, email and LinkedIn", () => {
  const h = flat(section(html("/"), "hero"));
  assert.match(h, /<h1[^>]*>Nathan Yang<\/h1>/);
  assert.match(h, /<img[^>]*alt="Nathan Yang[^"]+"/, "photo with alt text");
  for (const s of ["Doctor of Pharmacy Student", "Mississauga, ON", "mailto:nwyang@uwaterloo.ca", "linkedin.com/in/nathanwcyang", ">Email<", ">LinkedIn<"])
    assert.ok(h.includes(s), `missing: ${s}`);
  for (const s of [
    "I'm a third-year PharmD student with a background in specialty, community and hospital pharmacy.",
    "When I'm not wearing my white coat, I nerd out on music production, photography",
  ]) assert.ok(h.includes(s), `missing intro: ${s}`);
});

test("no GitHub, phone number, street address or Maps link anywhere", () => {
  for (const page of PAGES) {
    const h = html(page);
    assert.ok(!/github\.com/.test(h), `${page}: GitHub link`);
    assert.ok(!/href="tel:/.test(h), `${page}: phone link`);
    assert.ok(!/\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}/.test(flat(h).replace(/<[^>]+>/g, " ")), `${page}: something like a phone number`);
    assert.ok(!h.includes("google.com/maps"), `${page}: Maps link`);
  }
});

test("projects: story cards with title and a dimmed image; no description or tag", () => {
  const s = flat(section(html("/"), "projects"));
  assert.match(s, /<h2[^>]*>Projects<\/h2>/);
  assert.ok(!s.includes("What I've been working on"), "no subtitle");
  const cards = [...s.matchAll(/<a[^>]*data-story-card[^>]*href="\/projects\/([a-z0-9-]+)"|<a[^>]*href="\/projects\/([a-z0-9-]+)"[^>]*data-story-card/g)].map((m) => m[1] ?? m[2]);
  assert.deepEqual(cards, ["rxcounsel"], "one card per project, no repeats");
  assert.ok(s.includes(">RxCounsel<") && !s.includes("AI clinical counselling tool"), "title only, no tagline");
  assert.match(s, /<img[^>]*class="[^"]*brightness-40/, "image dimmed to 40% so the white title passes 4.5:1");
  assert.match(s, /<img[^>]*\salt(="")?[\s>]/, "decorative card image: the title names the link");
  assert.ok(!s.includes("saved roughly"), "no description on the card");
  assert.ok(!s.includes(">Pharmacy<"), "no category tag");
  assert.ok(!/<[a-z]+[^>]*data-story-(prev|next)/.test(s), "no arrows with one project");
  assert.match(s, /href="\/projects"[^>]*>[^<]*View all projects/, "View all projects link");
});

test("experience timeline: every job from cv.md, with achievements", () => {
  const h = flat(section(html("/"), "experience"));
  for (const s of [
    "Pharmacy Student; Workflow Development",
    "Express Scripts Canada Pharmacy", "Rexall Pharmacy #1321", "Trillium Health Partners, Credit Valley Hospital", "Relay", "CareRx Pharmacy",
    "Mississauga, ON", "Toronto, ON", "Oakville, ON", "Co-op", "Full-time",
    "May–August 2026", "September–December 2025", "January–April 2025", "February–December 2023", "May–September 2022",
    "Key achievements",
    "roughly 1–1.5 hours a day per pharmacist",
    "lead medication management pharmacist",
    "Resolved 10,000+ support cases across email, phone and live chat",
    "Earned 20+ five-star reviews on Relay's public Trustpilot page for thorough troubleshooting and attentive service.",
    "Collected over $150,000 in the first month.",
  ]) assert.ok(h.includes(s), `missing: ${s}`);
  assert.match(h, /<a[^>]*href="\/projects\/rxcounsel"[^>]*>RxCounsel<\/a>/, "RxCounsel achievement link");
  const at = (s) => h.indexOf(s);
  assert.ok(at("Express Scripts") < at("Rexall") && at("Rexall") < at("Trillium") && at("Trillium") < at("Relay") && at("Relay") < at("CareRx"), "jobs out of order");
});

test("education with certifications inside", () => {
  const h = flat(section(html("/"), "education"));
  for (const s of ["Doctor of Pharmacy Candidate (PharmD)", "University of Waterloo", "2024–2027", "Bachelor of Health Sciences", "Western University", "2018–2022",
    ">Certifications<", "Injection certified (2025)", "Standard First Aid, CPR and AED Level C (2024 to 2027)"])
    assert.ok(h.includes(s), `missing: ${s}`);
});

test("skills: one pill per skill, in two labelled groups", () => {
  const h = flat(section(html("/"), "skills"));
  for (const g of ["Pharmacy software", "Technical & creative"]) assert.ok(h.includes(`>${g}<`), `group: ${g}`);
  for (const s of ["Propel", "Kroll", "Lexi-Drug", "Microsoft Office", "Claude and Copilot agents", "React/Tailwind", "DaVinci Resolve", "Audio mixing", "Photography"])
    assert.ok(h.includes(`>${s}<`), `pill: ${s}`);
});

test("top bar links to every home section, the projects page and LinkedIn", () => {
  for (const page of ["/", "/projects", "/projects/rxcounsel"]) {
    const h = html(page);
    const nav = h.slice(h.search(/<nav[^>]*aria-label="Main"/), h.indexOf("</nav>", h.search(/<nav[^>]*aria-label="Main"/)));
    assert.ok(nav.length > 0, `${page}: no main nav`);
    for (const s of ['href="/#experience"', 'href="/#education"', 'href="/#skills"', 'href="/projects"', 'href="https://www.linkedin.com/in/nathanwcyang/"'])
      assert.ok(nav.includes(s), `${page}: nav missing ${s}`);
    assert.ok(!h.includes("bounce-sidebar") && !h.includes("fluid-orb"), `${page}: old sidebar or orb`);
    assert.match(h, /<button[^>]*popovertarget="site-menu"/i, `${page}: no phone menu button`);
    assert.match(h, /id="site-menu"[^>]*popover|popover[^>]*id="site-menu"/, `${page}: no phone menu popover`);
    assert.match(h, /<a[^>]*href="#main"/, `${page}: no skip link`);
  }
});

test("projects page: one list, newest first, year + link + tag", () => {
  const h = flat(html("/projects"));
  assert.match(h, /<h1[^>]*>Projects<\/h1>/);
  const items = [...h.matchAll(/<li[^>]*data-project="([^"]+)"[^>]*>(.*?)<\/li>/g)];
  assert.ok(items.length >= 1, "no project entries");
  const rx = items.find((m) => m[1] === "rxcounsel")[2];
  assert.ok(rx.includes(">2026<"), "year");
  assert.match(rx, /href="\/projects\/rxcounsel"[^>]*>RxCounsel</, "link");
  assert.ok(rx.includes(">Pharmacy<"), "category tag");
  assert.ok(rx.includes("AI counselling-prep tool"), "description");
});

test("project page: screenshot, caption and write-up", () => {
  const h = html("/projects/rxcounsel");
  const fig = h.slice(h.indexOf("<figure"), h.indexOf("</figure>"));
  assert.match(fig, /src="\/_astro\/rxcounsel-input-screen[^"]*\.webp"/, "screenshot as webp");
  assert.ok(fig.includes("Generate button"), "alt text");
  assert.ok(flat(fig).includes("RxCounsel's input screen: the pharmacist enters patient details and the new drug, then clicks Generate."), "caption");
  assert.ok(h.indexOf("</h1>") < h.indexOf("<figure") && h.indexOf("<figure") < h.indexOf("The problem"), "figure between title and write-up");
  assert.ok(flat(h).includes("7–12 complex counselling sessions"), "write-up text");
  const og = h.match(/property="og:image" content="[^"]*(\/_astro\/rxcounsel-input-screen[^"]*\.jpg)"/);
  assert.ok(og, "og:image is a JPG of the screenshot");
  assert.ok(statSync(new URL(`../dist${og[1]}`, import.meta.url)).size < 300_000, "og:image under 300 KB");
  assert.match(h, /property="og:type" content="article"/);
});

test("old URLs redirect", () => {
  assert.ok(html("/cv").includes("/#experience") && html("/cv").includes('http-equiv="refresh"'), "/cv");
  assert.ok(html("/contact").includes('http-equiv="refresh"'), "/contact is not a redirect");
});

test("no <div> inside a <p> (the browser would end the paragraph early)", () => {
  for (const page of PAGES) {
    const bad = html(page).match(/<p\b[^>]*>(?:(?!<\/p>).)*?<div/s);
    assert.equal(bad, null, `${page}: ${bad?.[0].slice(0, 80)}`);
  }
});

test("no duplicate ids, and nothing has id=top", () => {
  for (const page of PAGES) {
    const h = html(page);
    const ids = [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], `${page}: duplicate ids`);
    assert.ok(!ids.includes("top"), `${page}: id="top" stops /#top short of the page top`);
  }
});

/** Every built stylesheet, concatenated. */
function css() {
  const dir = new URL("../dist/_astro/", import.meta.url);
  return readdirSync(dir).filter((f) => f.endsWith(".css")).map((f) => readFileSync(new URL(f, dir), "utf8")).join("\n");
}
const lum = (hex) => {
  const v = parseInt(hex.slice(1, 7), 16), f = (s) => ((s /= 255) <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(v >> 16) + 0.7152 * f((v >> 8) & 255) + 0.0722 * f(v & 255);
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** The light value of a colour token in the ayu theme's own token blocks
 *  (`@scope([data-astryx-theme=ayu]) … { :scope { … } }`), not a component's override. */
const token = (c, name) => {
  const blocks = [...c.matchAll(/@scope\s*\(\[data-astryx-theme="?ayu"?\]\)[^{]*\{\s*:scope\s*\{([^}]*)\}/g)].map((m) => m[1]);
  const m = blocks
    .map((b) => b.match(new RegExp(`${name}:\\s*(?:light-dark\\()?\\s*(#[0-9a-fA-F]{8}|#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})\\b`)))
    .filter(Boolean)
    .at(-1); // the theme layer comes last and wins
  assert.ok(m, `ayu token ${name} not found`);
  const hex = m[1].toLowerCase();
  return hex.length === 4 ? "#" + [...hex.slice(1)].map((d) => d + d).join("") : hex; // #fff -> #ffffff
};

test("ayu text colours reach 4.5:1 on the page background", () => {
  const c = css();
  const bg = token(c, "--color-background-body");
  assert.equal(bg, "#f8f9fa", "ayu light background");
  for (const t of ["--color-text-primary", "--color-text-secondary", "--color-text-accent"]) {
    const r = ratio(token(c, t), bg);
    assert.ok(r >= 4.5, `${t} is ${r.toFixed(2)}:1`);
  }
  assert.ok(!c.includes("255 252 240"), "Flexoki paper colour still in the CSS");
});

test("theme colours come from the ayu light palette", () => {
  const c = css();
  // Every token the site shows, mapped to ayu's own role for it (npm package `ayu`).
  const map = {
    "--color-background-body": ayu.surface.base,
    "--color-background-surface": ayu.surface.lift,
    "--color-background-card": ayu.surface.over,
    "--color-background-muted": ayu.surface.sunk,
    "--color-text-secondary": ayu.editor.fg,
    "--color-accent": ayu.common.accent.tint,
    "--color-border": ayu.ui.line,
  };
  for (const [t, colour] of Object.entries(map)) assert.equal(token(c, t), colour.hex().toLowerCase(), t);
  // Deliberate departures, darker than ayu so text reads as near-black and links pass 4.5:1:
  // --color-text-primary #2f3337 (ayu's text is #5c6166), --color-text-accent #a85100 (ayu's tint is 2.2:1),
  // and --color-on-accent #2f3337 (ayu's accent.on #7e4b01 is only 3.2:1 on the orange button).
  assert.ok(ratio(token(c, "--color-on-accent"), token(c, "--color-accent")) >= 4.5, "text on the accent button below 4.5:1");
});

test("fade-up only runs when reduced motion is off", () => {
  const c = css().replace(/\s+/g, "");
  const at = c.indexOf("@keyframesfade-up");
  assert.ok(at > -1, "no fade-up animation");
  for (const m of c.matchAll(/animation(-name)?:[^;}]*fade-up/g)) {
    const before = c.lastIndexOf("@media", m.index);
    assert.ok(c.slice(before, before + 50).includes("prefers-reduced-motion:no-preference"), "fade-up used outside a no-preference block");
  }
});

// Issues #57–#61, from the interface review.
test("#57 root font scales past 1920px, never below the visitor's base", () => {
  assert.match(css(), /html\{[^}]*font-size:clamp\(100%,\.8333vw,125%\)/);
});
test("#58 project write-up is capped at a readable measure", () => {
  const article = html("/projects/rxcounsel").match(/<article[^>]*>/)[0];
  // 32rem: Atkinson's wide zero makes 65ch about 92 characters, so the cap is in rem (~70–75 characters at 15px).
  assert.match(article, /\bmax-w-lg\b/);
  assert.ok(!article.includes("max-w-[46rem]"), "old 46rem cap still set");
});
test("#59 phone menu keeps the browser's focus ring, not the 2.2:1 accent", () => {
  assert.ok(!html("/").includes("outline-[var(--color-accent)]"), "menu still draws its ring in --color-accent");
});
test("#60 link arrows are hidden from screen readers", () => {
  assert.match(html("/"), /View all projects <span aria-hidden="true">→<\/span>/);
  assert.equal((html("/projects/rxcounsel").match(/<span aria-hidden="true">←<\/span> All projects/g) || []).length, 2);
});
test("#61 project screenshot has a neutral outline, not the tinted border", () => {
  const img = html("/projects/rxcounsel").match(/<figure[\s\S]*?<img[^>]*>/)[0];
  assert.match(img, /outline-black\/10/);
  assert.ok(!/<img[^>]*border-border/.test(img), "tinted border still on the image");
});

// #65: spacing and type roles (docs/superpowers/plans/2026-11-28-spacing-and-type-roles.md)
test("#65 sections are separated by space, not divider lines", () => {
  const h = html("/");
  for (const id of ["projects", "experience", "education", "skills"]) {
    const open = h.match(new RegExp(`<section[^>]*\\sid="${id}"[^>]*>`))[0];
    assert.ok(!/border-t/.test(open), `#${id} still draws a divider`);
  }
  assert.match(h.match(/<section[^>]*\sid="hero"[^>]*>/)[0], /\bpb-12\b/, "hero bottom padding stacks on the section's");
  assert.match(h, /group-last:pb-0/, "last timeline entry still adds pb-8 under the section's padding");
});
test("#65 body text has one line-height, from the theme", () => {
  const c = css();
  assert.match(c, /body\{[^}]*line-height:var\(--text-body-leading\)/, "body line-height is hard-coded");
  assert.match(c, /\.prose\{[^}]*line-height:var\(--text-body-leading\)/, "write-ups use prose's own 1.75");
  assert.ok(!/\bprose-lg\b/.test(html("/projects/rxcounsel")), "write-up still 18px while its paragraphs are 16px");
});
test("#65 titles and headings use the type roles", () => {
  const tag = (h, re) => (h.match(re) || [""])[0];
  assert.match(tag(html("/"), /<h1[^>]*>/), /\btype-title\b[^"]*\bsm:type-display\b/);
  assert.match(tag(html("/404"), /<h1[^>]*>/), /\btype-display\b/);
  for (const p of ["/projects", "/projects/rxcounsel"]) assert.match(tag(html(p), /<h1[^>]*>/), /\btype-title\b/, `${p} h1`);
  assert.match(tag(html("/"), /<h2[^>]*>/), /\btype-section\b/);
  assert.match(tag(html("/projects/rxcounsel"), /<article[^>]*>/), /prose-h2:type-section/);
  for (const p of PAGES) {
    assert.ok(!/\b(text-8xl|font-extrabold)\b/.test(html(p)), `${p} has an off-scale title`);
    for (const h3 of html(p).match(/<h3[^>]*>/g) || []) assert.match(h3, /\btype-heading\b/, `${p}: ${h3}`);
  }
  assert.match(tag(html("/projects"), /<h2[^>]*>/), /\btype-heading\b/, "project list title");
});
test("#65 type roles read the theme's size tokens (the bridge's --text-* aren't emitted)", () => {
  const c = css();
  for (const [role, token] of [["title", "4xl"], ["section", "3xl"], ["heading", "lg"]])
    assert.match(c, new RegExp(`\\.type-${role}\\{[^}]*font-size:var\\(--font-size-${token}\\)`), `type-${role}`);
  // type-display sits above the theme scale, so it reads Tailwind's own 6xl, which must stay emitted at runtime
  assert.match(c, /\.type-display\{[^}]*font-size:var\(--text-6xl\)/, "type-display");
  assert.match(c, /--text-6xl:3\.75rem/, "--text-6xl is not emitted: the hero name and 404 would fall back to 16px");
});
test("#65 back links match 'View all projects', and the hero ring uses a token", () => {
  const page = html("/projects/rxcounsel");
  const h = page.slice(page.indexOf("<article"), page.indexOf("</article>")); // the top bar links to /projects too
  const backs = h.match(/<a href="\/projects"[^>]*>/g);
  assert.equal(backs.length, 2);
  for (const a of backs) assert.match(a, /font-semibold[^"]*text-accent|text-accent[^"]*font-semibold/, a);
  assert.ok(!/text-sm[^"]*text-secondary"[^>]*>\s*<span[^>]*>←/.test(h), "top back link still small and grey");
  assert.ok(!html("/").includes("ring-[var(--color-accent)]"), "arbitrary ring colour");
  assert.match(html("/"), /\bring-accent-bg\b/);
});
test("timeline entries with no bullets render no empty wrapper", () => {
  assert.ok(!/<div class="my-2">\s*<\/div>/.test(section(html("/"), "education")), "empty my-2 div in Education");
});
test("top bar: section links get the pill's 4px inset, so a hover never touches the glass edge", () => {
  assert.match(html("/").match(/<span[^>]*data-section-links[^>]*>/)[0], /\bps-1\b/);
});
