# Typography and colour spec

## Font

**One font for the whole site: Atkinson Hyperlegible Next** (variable, weights 200–800). It was built by the Braille Institute for legibility: I, l and 1 look different, and so do 0 and O. Zeros have a slash on purpose.

It's self-hosted through Fontsource (SIL Open Font License), so no requests go to Google. Only the Latin letters are downloaded. The Astryx theme names it as its font (`"Atkinson Hyperlegible Next Variable"`), so Astryx components use it too.

Decided against: a serif for titles (two fonts felt busy), Geist ("AI" reads as "Al"), Lexend (too wide, more wrapping on phones).

## Where styles come from

The site uses [Astryx](https://github.com/facebook/astryx) components with a custom theme called **ayu** (ayu light colours on Astryx's neutral theme). The theme lives in `themes/ayu/` and is changed only with the theme editor:

```bash
pnpm exec astryx experimental theme editor set ayu <thing> <value>
```

Each change rebuilds the app copy in `src/themes/ayu/`, which `src/styles/global.css` imports. Never edit `src/themes/ayu/` by hand.

Tailwind sits alongside Astryx for layout. Astryx's Tailwind bridge (`@astryxdesign/core/tailwind-theme.css`) turns theme tokens into utilities, so `text-primary`, `text-secondary`, `bg-card` and `text-sm` all follow the theme.

**Wrapper rule:** only the files in `src/components/ui/` import Astryx. Pages and sections use those wrappers (`Button`, `Card`, `Tag`, `Icon`, `TopBar`). To swap component libraries, rewrite those files.

## Text sizes

The theme's base text size is **15px** (`text-size 15`). Astryx's own default is 14px, which suits dense apps more than a CV. Nathan moved it from 16px to 15px on 2026-11-28: next to LinkedIn and X the site looked zoomed in, and Atkinson's tall lowercase reads big for its size. The theme scale is 13, 15, 18, 22, 26, 31, 37 and 45px (`sm` to `5xl`).

Titles and headings use a **type role**: one class that sets size, line-height, weight and letter-spacing together (`@utility` blocks in `src/styles/global.css`). Tailwind's reset clears Astryx's own heading styles, so every heading takes a role.

| **Role** | **Size** | **Line-height** | **Used for** |
|---|---|---|---|
| `type-display` | 60px | 1.1 | Hero name (from 640px wide), 404 |
| `type-title` | 37px | 1.1 | Page titles (Projects, each project); hero name on phones |
| `type-section` | 31px | 1.2 | Home section titles, write-up h2s (`prose-h2:type-section`) |
| `type-heading` | 18px | 1.4 | CV job and degree titles, skill groups, Certifications, project titles in cards and the list |

All four are weight 700. The three big ones are tracked tight (-0.025em).

`type-display` is the one size above the theme scale, which stops at 48px. Nathan kept 60px for the name on 2026-11-28.

`type-title`, `type-section` and `type-heading` read the theme's `--font-size-*` tokens. The Astryx Tailwind bridge's `--text-*` names are compile-time only, so `var(--text-4xl)` is empty at runtime. `type-display` has no theme token to read (the scale stops at `5xl`), so it uses Tailwind's own `--text-6xl` (3.75rem). A test checks the built CSS still defines it.

Other text:

| **Class** | **Size** | **Used for** |
|---|---|---|
| `text-sm` | 13px | Footer, captions, tags, "Key achievements" |
| body | 15px | Paragraphs, bullets, CV detail lines, dates. Line-height comes from the theme's `--text-body-leading` (1.6), on `body` and in write-ups |
| `text-lg` → `text-xl` | 18px → 22px | Hero subtitle, 404 message |

## Wide screens

The root font size is `clamp(100%, 0.8333vw, 125%)` (in `src/styles/global.css`). Up to 1920px wide it is the visitor's own base size. Past 1920px everything sized in rem (the theme's text sizes, Tailwind's spacing and widths) grows with the window, up to 1.25× at 2400px. So set new widths in rem, not px, or they won't scale with the rest of the page.

Why 1.25×: 2× looked too zoomed in on a 32″ 4K screen. Why 1920px: from 1600px a full-width Chrome on a 16″ MacBook (1728px) was already 8% bigger than other sites. 1.25× keeps text close to normal size; the trade-off is wider side margins on very wide screens.

Known limit: browser zoom (Cmd +) shrinks the window the page sees, so past 1920px the scaling backs off as you zoom. On a screen 2400px or wider, zooming to 200% makes text 1.6× its unzoomed size, not 2×; 250% gets 2×.

## Weights and italics

- **400** body, **700** titles, headings and `<strong>`.
- **Italic** only for the CV's job type (Co-op, Full-time), emphasis in body text, and pull quotes in write-ups.
- **Never:** a second font, weight 800, or weights below 400 for text people need to read.

## Colour

Colours are [ayu light](https://github.com/ayu-theme/ayu-colors), set as Astryx theme tokens:

| **Role** | **Token** | **Tailwind class** | **Hex** | **Contrast on page** |
|---|---|---|---|---|
| Page background | `--color-background-body` | `bg-body` | #F8F9FA | n/a |
| Cards, top-bar menu | `--color-background-card` | `bg-card` | #FFFFFF | n/a |
| Borders and dividers | `--color-border` | `border-border` | #6B7D8F at 12% (ayu's line colour) | decoration only |
| Text and titles | `--color-text-primary` | `text-primary` | #2F3337 | 12.1:1 |
| Secondary text (dates, descriptions) | `--color-text-secondary` | `text-secondary` | #5C6166 (ayu's text colour) | 5.9:1 |
| Links | `--color-text-accent` | `text-accent` | #A85100 | 5.2:1 |
| Accent (timeline dots, photo ring, primary button) | `--color-accent` | `bg-accent-bg` | #F29718 (ayu's accent) | decoration only |
| Text on the accent button | `--color-on-accent` | n/a | #2F3337 | 5.6:1 on the orange |

- Body text is a darkened ayu grey (#2F3337) instead of ayu's own #5C6166, so it reads as near-black.
- Ayu's orange (#F29718) is only 2.2:1 on the page, so it never colours text. Links use the darker #A85100.
- Ayu's own text-on-accent colour (#7E4B01) is only 3.2:1 on the orange, so the Email button uses #2F3337.
- Tests (`tests/content.test.mjs`) check every theme colour against the `ayu` npm package, list the three deliberate departures above, and check that every text colour reaches 4.5:1.
- The site is light-only; there is no dark mode.
- The favicon (`public/favicon.svg`) has its colours written in. Update it by hand if the accent changes.

## Motion

Sections fade up over 300ms when the page loads (`[data-fade]` in `src/styles/global.css`). The rule only exists inside `@media (prefers-reduced-motion: no-preference)`, so visitors who have reduced motion turned on see no movement.
