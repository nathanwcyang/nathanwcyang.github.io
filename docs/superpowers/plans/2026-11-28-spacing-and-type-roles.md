# Spacing and Type Roles Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Even out the section spacing Nathan marked in tldraw (#65) and give every title, heading and body line one consistent style across all four pages.

**Architecture:** Spacing: delete the section divider and the padding that stacks on top of `Section`'s, so `Section` alone owns the gap between sections. Type: four role utilities (`type-display`, `type-title`, `type-section`, `type-heading`) in `src/styles/global.css`, built from the theme's size tokens, replace the per-page size/weight/tracking classes. Body line-height comes from the theme's `--text-body-leading` only.

**Tech Stack:** Astro 7, Tailwind 4 (`@utility`), Astryx ayu theme, `@tailwindcss/typography`, `node --test` against the built `dist/`.

**Spec:** The 2026-11-28 review in this conversation (tldraw file `~/Documents/nathan-cv-website-local/nathanwcyang-website-scratchpad-2026-11-28.tldraw`, red boxes on "Home · desktop"). Findings, measured in the browser at 1440px and 390px:

| # | Finding | Evidence | Fix |
| --- | --- | --- | --- |
| S1 | Hero → Projects: 96px above the divider, 49px below | `Hero.astro:11` `sm:py-24` stacks on `Section.astro:6` `py-12` | Hero bottom padding `pb-12` at every width |
| S2 | Experience → Education: 80px above, 49px below | `TimeLine.astro:14` `pb-8` on the last entry + section `py-12` | Last entry drops its `pb-8` |
| S3 | Divider never looks centred: the h2's line-height adds ~12px above the letters | `Section.astro:6-7` | Nathan chose: remove the dividers (Astryx: Section has no border; group with space) |
| T1 | Four page-title styles: hero 60px/700, /projects 40px/700, project page 48px/**800** no tracking, 404 96px | computed styles | `type-title` (40px, 700, tight) for page titles; `type-display` (60px) for hero name ≥640px and the 404 |
| T2 | h2: home 33px tight, project write-up 30px no tracking | `[slug].astro` `prose-lg` | `type-section` on both |
| T3 | Same project's title is 23px on the home card, 19px in the projects list | `FeaturedProjects.astro:19`, `projects.astro:18` | `type-heading` (19px) on both, and on CV/skill/certification h3s |
| T4 | Paragraphs 1.5 line-height, list items 1.6, right next to each other | Astryx reset `:where(p){line-height:var(--text-body-leading)}`; `global.css` `body{line-height:1.6}` | Body uses `--text-body-leading` |
| T5 | Project page: list items 18px, paragraphs 16px | `prose-lg` sets 18px on the article; the reset pins `p` to 16px | `prose` (16px) instead of `prose-lg`; `.prose` line-height from the theme |
| T6 | "← All projects" is 13px grey at the top of a project page, 18px orange at the bottom; "View all projects →" is 16px/600 accent | `[slug].astro` | Both back links match "View all projects" |
| T7 | Project year is 13px on its page, 16px everywhere else | `[slug].astro` meta row `text-sm` | Year at body size |
| U1 | Hero photo ring uses an arbitrary value | `Hero.astro:19` `ring-[var(--color-accent)]` | `ring-accent-bg` |

Decisions from Nathan (2026-11-28): remove dividers; keep 60px as a documented display exception above the theme scale (which stops at 48px); one page-title style at 40px/700/tight.

## Global Constraints

- `CLAUDE.md` rules: no hard-coded fonts, sizes or hex on pages; colours/sizes via theme tokens or Tailwind utilities backed by them; only `src/components/ui/` imports Astryx; never `id="top"`.
- Theme scale (ayu, `text-size larger`): sm 13px, base 16, lg 19, xl 23, 2xl 28, 3xl 33, 4xl 40, 5xl 48. `text-6xl` (60px) is Tailwind's own step, the one allowed exception.
- Spacing stays on the Astryx/Tailwind 4px scale (`--spacing: var(--spacing-1)`).
- Work on branch `redesign`. `pnpm test` must pass after every task.
- Commit messages end with: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`

## Review Focus

- **320px wide:** "Nathan Yang" at `type-title` (40px) and the 404 at `type-display` must not overflow. Check `scrollWidth <= innerWidth` on all four pages.
- **`prose-h2:type-section`:** a custom `@utility` under the typography plugin's variant must actually apply. Check the computed h2 size on `/projects/rxcounsel` is 33px, not 24px.
- **Education keeps its gap before Certifications:** S2's fix only applies to the *last* timeline entry; Education's entries are followed by the Certifications h3 and must keep `pb-8`.
- **Anchor jumps:** `/#experience` etc. still land below the top bar with the borders gone (`scroll-padding-top: 5rem` unchanged).
- **Wide screens (2560×1440):** the rem-based roles still scale with the root `clamp()`; no role may use `px`.

---

### Task 1: Section spacing without dividers (S1, S2, S3)

**Files:**
- Modify: `src/components/home/Section.astro:6`
- Modify: `src/components/home/Hero.astro:11`
- Modify: `src/components/cv/TimeLine.astro:9,14`
- Test: `tests/content.test.mjs`

- [ ] **Step 1: Write the failing test**

```js
test("#65 sections are separated by space, not divider lines", () => {
  const h = html("/");
  for (const id of ["projects", "experience", "education", "skills"]) {
    const open = h.match(new RegExp(`<section[^>]*\\sid="${id}"[^>]*>`))[0];
    assert.ok(!/border-t/.test(open), `#${id} still draws a divider`);
  }
  assert.match(h.match(/<section[^>]*\sid="hero"[^>]*>/)[0], /\bpb-12\b/, "hero bottom padding stacks on the section's");
  assert.match(h, /group-last:pb-0/, "last timeline entry still adds pb-8 under the section's padding");
});
```

- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL on "#projects still draws a divider".

- [ ] **Step 3: Implement**
  - `Section.astro`: class becomes `py-12` (delete `border-t border-border first:border-t-0`).
  - `Hero.astro`: `py-16 … sm:py-24` → `pt-16 pb-12 … sm:pt-24`.
  - `TimeLine.astro`: root `<div class="flex">` → `<div class="group flex">`; content div `pb-8` → `pb-8 group-last:pb-0`.

- [ ] **Step 4: Run `pnpm test`.** Expected: all PASS.

- [ ] **Step 5: Measure in the browser** (`preview_start astro-dev`, 1440×900 then 390×844, reduced motion on). For each pair of neighbouring home sections, the distance from the last text of one section to the top of the next section's h2 box is 96px (48 + 48), including Hero → Projects (from the buttons) and Experience → Education.

- [ ] **Step 6: Commit** `src/components/home/Section.astro src/components/home/Hero.astro src/components/cv/TimeLine.astro tests/content.test.mjs` — "fix: even section spacing, no divider lines (#65)".

### Task 2: One body line-height and size (T4, T5)

**Files:**
- Modify: `src/styles/global.css` (`body` rule, `.prose` rule)
- Modify: `src/pages/projects/[slug].astro` (`<article>` class)
- Test: `tests/content.test.mjs`

- [ ] **Step 1: Write the failing test**

```js
test("#65 body text has one line-height, from the theme", () => {
  const c = css();
  assert.match(c, /body\{[^}]*line-height:var\(--text-body-leading\)/, "body line-height is hard-coded");
  assert.match(c, /\.prose\{[^}]*line-height:var\(--text-body-leading\)/, "write-ups use prose's own 1.75");
  assert.ok(!/\bprose-lg\b/.test(html("/projects/rxcounsel")), "write-up still 18px while its paragraphs are 16px");
});
```

- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL on "body line-height is hard-coded".

- [ ] **Step 3: Implement.** `body`: `line-height: 1.6` → `line-height: var(--text-body-leading)`. Add `line-height: var(--text-body-leading);` to the existing `.prose { … }` rule. Article: `prose prose-lg` → `prose`. Keep `max-w-lg` (test #58).

- [ ] **Step 4: Run `pnpm test`.** Expected: all PASS.

- [ ] **Step 5: Browser check.** On all four pages every `p` and `li` with body text computes to 16px and line-height 24px (1.5). On `/projects/rxcounsel` the list items match the paragraphs.

- [ ] **Step 6: Commit** `src/styles/global.css src/pages/projects/[slug].astro tests/content.test.mjs` — "fix: one body size and line-height, from the theme (#65)".

### Task 3: Type roles for titles and headings (T1, T2, T3)

**Files:**
- Modify: `src/styles/global.css` (new `@utility` blocks, after the `@layer base` block)
- Modify: `src/components/home/Hero.astro:22`, `src/components/home/Section.astro:7`, `src/components/home/FeaturedProjects.astro:19`, `src/components/cv/TimeLine.astro:16`, `src/components/cv/CvSections.astro:26,36`, `src/pages/projects.astro` (h1, list h2), `src/pages/projects/[slug].astro` (h1, article), `src/pages/404.astro` (h1)
- Modify: `docs/design/typography.md` ("Text sizes" table and "Weights" section)
- Test: `tests/content.test.mjs`

**Interfaces:**
- Produces: utilities `type-display`, `type-title`, `type-section`, `type-heading`. Each sets `font-size`, unitless `line-height`, `font-weight` and `letter-spacing`, so a responsive pair like `type-title sm:type-display` swaps all four.

| Utility | font-size | line-height | font-weight | letter-spacing | Used for |
|---|---|---|---|---|---|
| `type-display` | `var(--text-6xl)` (60px) | 1.1 | `var(--font-weight-bold)` | -0.025em | Hero name from `sm:`, 404 |
| `type-title` | `var(--text-4xl)` (40px) | 1.1 | bold | -0.025em | Page h1s; hero name below `sm:` |
| `type-section` | `var(--text-3xl)` (33px) | 1.2 | bold | -0.025em | Home h2s, write-up h2s |
| `type-heading` | `var(--text-lg)` (19px) | 1.4 | bold | 0 | CV job/degree titles, skill groups, Certifications, project titles in cards and the list |

- [ ] **Step 1: Write the failing test**

```js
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
```

- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL on the home h1.

- [ ] **Step 3: Add the four `@utility` blocks** to `global.css` with the values in the table above. Comment once: `type-display` is the one size above the theme scale (Nathan, 2026-11-28).

- [ ] **Step 4: Apply them.** Replace each heading's size/weight/tracking/leading classes with its role (keep colour, margin and layout classes):
  - Hero h1: `type-title sm:type-display`.
  - `/projects` h1, project h1: `type-title` (project h1 keeps `mt-4 mb-3!`; add `not-prose` if prose's h1 rule still wins in the browser check).
  - 404 h1: `type-display`.
  - `Section.astro` h2: `type-section` (keep `mb-8`).
  - Article: add `prose-h2:type-section`.
  - CV h3s (`TimeLine.astro`, both in `CvSections.astro`), card title (`FeaturedProjects.astro`), project list h2 (`projects.astro`): `type-heading`.

- [ ] **Step 5: Run `pnpm test`.** Expected: all PASS.

- [ ] **Step 6: Browser check** at 1440 and 320 wide: hero name 60px / 40px, page h1s 40px weight 700, h2s 33px on home and the write-up, every h3 19px. No horizontal scroll at 320px on any page.

- [ ] **Step 7: Update `docs/design/typography.md`.** Replace the "Text sizes" table with the role table above plus `text-sm` (13px: footer, captions, tags, "Key achievements") and body (16px, line-height from `--text-body-leading`). Note the 60px exception and that 800 is no longer used.

- [ ] **Step 8: Commit** all files above — "feat: type roles for titles and headings (#65)".

### Task 4: Small consistency fixes (T6, T7, U1)

**Files:**
- Modify: `src/pages/projects/[slug].astro` (both "All projects" links, meta row)
- Modify: `src/components/home/Hero.astro:19`
- Test: `tests/content.test.mjs`

- [ ] **Step 1: Write the failing test**

```js
test("#65 back links match 'View all projects', and the hero ring uses a token", () => {
  const h = html("/projects/rxcounsel");
  const backs = h.match(/<a href="\/projects"[^>]*>/g);
  assert.equal(backs.length, 2);
  for (const a of backs) assert.match(a, /font-semibold[^"]*text-accent|text-accent[^"]*font-semibold/, a);
  assert.ok(!/text-sm[^"]*text-secondary"[^>]*>\s*<span[^>]*>←/.test(h), "top back link still small and grey");
  assert.ok(!html("/").includes("ring-[var(--color-accent)]"), "arbitrary ring colour");
  assert.match(html("/"), /\bring-accent-bg\b/);
});
```

- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL on the back-link class.

- [ ] **Step 3: Implement.** Both back links: `not-prose inline-flex items-center gap-1 font-semibold text-accent no-underline hover:underline`, keeping `<span aria-hidden="true">←</span> All projects` (test #60). Meta row: delete `text-sm` so the year is body size (the Tag keeps its own size). Hero image: `ring-[var(--color-accent)]` → `ring-accent-bg`.

- [ ] **Step 4: Run `pnpm test`.** Expected: all PASS. In the browser the ring is still #F29718.

- [ ] **Step 5: Commit** — "fix: matching back links, body-size year, ring token (#65)".

### Task 5: Ship checks and fresh screenshots

- [ ] **Step 1:** `pnpm check` → 0 errors; `pnpm test` → all PASS; `pnpm exec astryx doctor --built .` → passes.
- [ ] **Step 2:** `pnpm shoot ~/Documents/nathan-cv-website-local/screenshots` and add the new shots to a second page ("After") of `nathanwcyang-website-scratchpad-2026-11-28.tldraw`, laid out like page 1, so Nathan can compare against his markup.
- [ ] **Step 3:** Check 2560×1440 on the home page: spacing and roles scale with the root font (no `px`).
- [ ] **Step 4:** Push `redesign`.

## Not in this plan

The `better-interface` review covered layout, typography and UI polish only. Accessibility, writing, colour and motion were **not reviewed** this round; run them separately if wanted.
