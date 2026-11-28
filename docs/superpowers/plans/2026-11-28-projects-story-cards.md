# Projects Story Cards Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the home page's three-card Projects grid with a story-card row: photo cards that widen when chosen, and open the project page when the wide card is clicked.

**Architecture:** One new Astro component, `src/components/home/StoryCards.astro`, renders real `<a>` links to `/projects/<slug>`, and a small inline `<script>` moves the active card. Widths and hover run on CSS transitions, the same way the top bar's morph works (CSS at the end of `src/styles/global.css`, script in the component). No React in the browser, no new dependency.

**Tech Stack:** Astro 7, Tailwind 4, Astryx wrappers in `src/components/ui/`, `astro:assets` `<Image>`, `node:test` against the built `dist/`.

**Spec:** The decisions below (agreed with Nathan on 2026-11-28; no separate spec file). Visual reference only, do not copy its code: EasyUI's StoryCards (https://easyui.site/components/story-card).

## Global Constraints

- Section heading "Projects", subtitle exactly `What I've been working on :)`, then the existing "View all projects →" link under the row.
- Cards: the first 3 of `getSortedProjects()` (featured first, then newest). Each card shows its image, `title` and `tagline` only. No description, category tag or icon on the card, and no summary text under the row.
- Image: `cardImage` if set, else `heroImage`, else a plain `bg-accent-bg` card with `text-primary` text (no gradient). Alt text: `cardAlt` / `heroAlt` to match.
- Widths by position (0 = active), with only real projects (no repeated cards):
  - desktop ≥1024px: 68% / 12% / 8%
  - tablet 640–1023px: 74% / 15% / 8%
  - phone <640px: 82% / 13% / 5%
  - One project: a single card at the active width; the rest of the row stays empty.
- Row height: `h-80` phone, `sm:h-100`, `lg:h-115`. Gap `gap-3`. Corners `rounded-2xl`, `overflow-hidden`.
- Click: a side card becomes the active card (no navigation). The active card navigates to its project page. Keyboard activation (`event.detail === 0`) always navigates, so a link never silently does something else for keyboard and screen-reader users.
- Hover: card `motion-safe:hover:scale-102`; a side card's image `motion-safe:group-hover:scale-105`.
- Width transition: 500ms, `cubic-bezier(0.23, 1, 0.32, 1)` (the top bar's `--ease-out`). Title/tagline fade in on the active card in 200ms. All motion off under `prefers-reduced-motion: reduce`.
- Prev/next arrow buttons (accessible names "Previous project" / "Next project"), shown only with 2+ projects, wrapping around. Touch swipe: horizontal travel > 40px and greater than vertical travel. **No** page-wide ←/→ key listener and **no** wheel/trackpad hijack.
- On-photo text is `text-white` over `bg-linear-to-t from-black/80 via-black/30 to-transparent`. This is the one place a non-theme colour is allowed (text on an arbitrary photo); say so in a one-line comment.
- Section and pages use Tailwind; only `src/components/ui/` imports Astryx. No hex values, no `style={{}}`, no arbitrary values like `w-[68%]` outside the CSS block. Put the width rules in `global.css` (see Task 2), like the top bar.
- Never put a phone number or address on the site.

## Review Focus

1. **A side card reached by keyboard.** Tab + Enter on a side card should open its project page, not just reshuffle. → test in Task 2, step 6 (browser).
2. **One project (today's real state).** No arrows, no duplicate cards, the card is not stretched full-width. → built-HTML test in Task 2, step 1.
3. **Reduced motion on.** Cards still switch, instantly; nothing scales on hover. → browser check, Task 2 step 6.
4. **Scrolling the page with the pointer over the row.** The page scrolls; the cards don't change. → browser check, Task 2 step 6.
5. **A project with no image.** The card shows a tinted background with readable dark text, not white text on nothing. → covered by the CSS/markup branch in Task 2 step 3; checked once with a temporary project in step 6, then removed.

---

### Task 1: Content schema: `tagline`, `cardImage`, `cardAlt`

**Files:**
- Modify: `src/content.config.ts` (projectSchema)
- Modify: `src/content/projects/rxcounsel.md` (frontmatter)
- Modify: `CLAUDE.md` (Content bullet about projects, line 28)

**Interfaces:**
- Produces: `project.data.tagline: string` (required), `project.data.cardImage?: ImageMetadata`, `project.data.cardAlt?: string`.

- [ ] **Step 1: Add the fields to `projectSchema`**, each with a one-line comment like its neighbours: `tagline: z.string()` ("Short line under the title on the home card"), `cardImage: image().optional()` ("Cover for the home card; falls back to heroImage"), `cardAlt: z.string().optional()`. Add a second `.refine` matching the heroAlt one: `cardAlt is required when cardImage is set`, path `["cardAlt"]`.
- [ ] **Step 2: Add `tagline: "AI clinical counselling tool"` to `rxcounsel.md`.** No `cardImage` (Nathan chose the existing heroImage for now).
- [ ] **Step 3: Update CLAUDE.md line 28.** Replace "as cards without screenshots" with: shown as story cards (image, title, tagline); the card uses `cardImage` (with `cardAlt`) if set, else `heroImage`, else a tinted background. Mention `tagline` is required.
- [ ] **Step 4: Run `pnpm check`.** Expected: 0 errors.
- [ ] **Step 5: Commit** `feat: add tagline and card image fields to projects`.

### Task 2: `StoryCards.astro` replaces the grid

**Files:**
- Create: `src/components/home/StoryCards.astro` (markup + inline `<script>`)
- Modify: `src/components/home/Section.astro` (optional `subtitle` prop)
- Modify: `src/components/home/FeaturedProjects.astro` (render StoryCards instead of the grid)
- Modify: `src/styles/global.css` (new `@layer components` block at the end: story-card widths and transitions)
- Test: `tests/content.test.mjs` (replace the "featured projects" test, lines 58–67)

**Interfaces:**
- Consumes: Task 1's `tagline`, `cardImage`, `cardAlt`; `getSortedProjects()` from `src/lib/projects.ts`.
- Produces: `<StoryCards projects={CollectionEntry<"projects">[]} />`. `Section` gains `subtitle?: string`, rendered as `<p class="-mt-6 mb-8 text-secondary">` under the h2 (keep the h2's `mb-8`; tune the negative margin so title and subtitle read as one unit).
- DOM contract between markup, CSS and script: track `[data-story-track]`; each card `<a data-story-card data-pos="N" href="/projects/<slug>">` with `group` class; text block `[data-story-text]`; buttons carry `data-story-prev` / `data-story-next`. CSS reads `data-pos` for both width and flex `order`; the script only rewrites `data-pos`.

- [ ] **Step 1: Replace the featured-projects test** with one named `"projects: story cards with title, tagline, image; no description or tag"`. Using the existing `section()`/`flat()` helpers on `#projects`:

```js
assert.match(s, /<h2[^>]*>Projects<\/h2>/);
assert.ok(s.includes("What I've been working on :)"), "subtitle");
const cards = [...s.matchAll(/<a[^>]*data-story-card[^>]*href="\/projects\/([a-z0-9-]+)"|<a[^>]*href="\/projects\/([a-z0-9-]+)"[^>]*data-story-card/g)].map((m) => m[1] ?? m[2]);
assert.deepEqual(cards, ["rxcounsel"], "one card per project, no repeats");
assert.ok(s.includes(">RxCounsel<") && s.includes("AI clinical counselling tool"), "title and tagline");
assert.match(s, /<img[^>]*alt="RxCounsel's input form/, "card image with heroAlt");
assert.ok(!s.includes("saved roughly"), "no description on the card");
assert.ok(!s.includes(">Pharmacy<"), "no category tag");
assert.ok(!/data-story-(prev|next)/.test(s), "no arrows with one project");
assert.match(s, /href="\/projects"[^>]*>[^<]*View all projects/, "View all projects link");
```

- [ ] **Step 2: Run `pnpm test`.** Expected: the new test FAILS (no subtitle / data-story-card yet); every other test passes.
- [ ] **Step 3: Write `StoryCards.astro`.** Props: `projects`. For each project at index `i`, `data-pos={i}` (first card active). Card contents: `<Image>` from `astro:assets` (`widths={[480, 960, 1440]}`, `sizes="(min-width: 1024px) 700px, 90vw"`, `class="absolute inset-0 h-full w-full object-cover"`, `loading` eager for index 0) when an image exists, the gradient overlay, then `[data-story-text]` positioned bottom-left (`p-5 sm:p-8`) with `<h3 class="type-heading">` title and `<p>` tagline. Without an image: `bg-accent-bg`, no overlay, `text-primary` text. Arrows (only when `projects.length > 1`): render with the `Button` wrapper from `src/components/ui/Button.tsx`; first run `pnpm exec astryx component Button` and use its icon-only prop and an Astryx arrow icon; if the wrapper can't carry `data-story-prev`, put the data attribute on a wrapping element and have the script find the button inside it. Arrows sit to the right of the section header area, above the row.
- [ ] **Step 4: Add the CSS block** at the end of `global.css`, commented like the top-bar block (what it styles, where the script is). It holds: `[data-story-card]` width per `data-pos` at the three breakpoints (Global Constraints), `order` per `data-pos` (positions only go 0–2, since there are at most 3 cards), `[data-pos]:not([data-pos="0"]) [data-story-text] { opacity: 0 }`, and inside `@media (prefers-reduced-motion: no-preference)` the width (500ms) and text-opacity (200ms) transitions with `cubic-bezier(0.23, 1, 0.32, 1)`. Side-card text stays in the DOM (opacity only) so each link keeps its accessible name.
- [ ] **Step 5: Write the inline `<script>`** in `StoryCards.astro`. `setActive(k)` rewrites every card's `data-pos` to `(i - k + n) % n`. Card `click`: if `data-pos !== "0"` and `event.detail !== 0`, `preventDefault()` then `setActive(i)`; otherwise let the link navigate. Prev/next: `setActive(active ∓ 1)` wrapping. Swipe on the track per Global Constraints (`touchstart`/`touchend`, `{ passive: true }`). Nothing on `window` except what's needed; no `keydown`, no `wheel`.
- [ ] **Step 6: Wire it up.** In `FeaturedProjects.astro`, drop the grid, `Card`, `Icon`, `Tag` and `CATEGORY` imports; render `<Section id="projects" title="Projects" subtitle="What I've been working on :)">`, `<StoryCards projects={projects} />`, then the unchanged View all link. Update the file's top comment.
- [ ] **Step 7: Run `pnpm test`.** Expected: all pass.
- [ ] **Step 8: Check in the browser** (`preview_start` name `astro-dev`, `/#projects`):
  - 1440×900, 768×1024, 375×812, 2560×1440: card at the right width, title/tagline readable over the screenshot, nothing overflows.
  - Wheel-scroll over the row: page scrolls.
  - Temporarily add `src/content/projects/test-a.md` and `test-b.md` (one with no image, `featured: false`, tagline set): side cards appear, clicking a side card makes it active without navigating, clicking the active card navigates, arrows wrap, Tab + Enter on a side card navigates, the no-image card shows dark text on the tint. Emulate reduced motion (`javascript_tool` can't; use `matchMedia` check or DevTools emulation if available, else note it as unchecked). **Delete both test files afterwards** and confirm `git status` shows them gone.
  - Screenshot each width for Nathan (before = `~/Documents/nathan-cv-website-local/screenshots/2026-11-28/home-desktop.png`).
- [ ] **Step 9: Run `pnpm check`, `pnpm test`, `pnpm exec astryx doctor --built .`.** Expected: all clean.
- [ ] **Step 10: Commit** `feat: story-card Projects section on the home page` (tests, component, CSS, Section, FeaturedProjects together).
