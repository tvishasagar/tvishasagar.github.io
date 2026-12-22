# Tvisha Sagar portfolio

Exported from https://tvishasagar.framer.website/ (Framer) into plain HTML and CSS so it can be designed and animated in code.

## First run

If `site/index.html` does not exist, run `node scripts/export.mjs` (Node 18+, no installs, needs internet). It downloads three pages plus about 160 images and fonts into `site/`. Then commit, so there is a clean copy of the original to compare against.

Preview: `npx serve site`, or open `site/index.html` directly.

**Never run `export.mjs --force` without asking.** It replaces the pages and `styles/`, including any edits. `custom.css` and `custom.js` are always kept.

## Layout

| Path | What it is |
| --- | --- |
| `site/index.html` | Home: hero, three project cards, footer |
| `site/about.html` | About: portrait, story, photo strip, footer |
| `site/circle-case-study.html` | Circle case study, about 11,500px tall, very large file |
| `site/styles/*.css` | Framer's original styles, one file per page |
| `site/custom.css`, `site/custom.js` | **Put new styles and animations here.** Loaded on every page |
| `site/assets/` | Images and fonts |

## Working with the exported HTML

- Class names such as `framer-1ha27q3` are generated. Select layers by their Framer names instead: `[data-framer-name="DH card"]`, `"Instead card"`, `"SKL card"`, `"hero section"`, `"footer"`. Names can repeat, so check the match count. Prefer adding a readable class to an element you are going to animate.
- **Home contains some layers more than once**, one copy per screen size, inside `.ssr-variant` wrappers that CSS shows or hides. Edit text in every copy, and animate all copies or only the visible one.
- Icons and vector art are `<use href="#svg...">` pointing at `<div id="svg-templates">` at the end of the page. Do not delete that div.
- The circle page is too large to read whole. Search for the layer or text you need.
- Many layers already use `transform` for position or rotation. Animating `transform` on them will move them. Animate a wrapper, or use the separate `translate`, `scale` and `rotate` properties.
- Framer's scripts are removed on purpose. The original had no running animations or interactive components, so everything starts static.
- Respect `prefers-reduced-motion`.

## Breakpoints

- Home: phone up to 809px, tablet 810 to 1439px, desktop 1440px and up, large 1920px and up.
- **About and the Circle case study only have the 1440px desktop layout.** On smaller screens the content is cut off at the right edge. This is also true on the live Framer site.

## Design tokens

| Role | Value |
| --- | --- |
| Cream background | `rgb(242, 240, 228)` |
| Highlight yellow | `rgb(255, 217, 130)` |
| Sand (titles on black, tablet and phone buttons) | `rgb(221, 214, 193)` |
| Ink / mid grey / soft grey | `rgb(38, 38, 38)` / `rgb(89, 89, 89)` / `rgb(114, 114, 114)` |
| Circle page background / blue | `rgb(26, 26, 26)` / `rgb(113, 149, 243)` |
| Display type | Instrument Serif 400, 80px on desktop, footer name 252px |
| Body type | IBM Plex Sans, 20 to 24px |
| Labels | IBM Plex Mono 500 to 700, uppercase |
| Project titles | IBM Plex Sans Condensed 700 and 300, 42px |
| Card corners | 40px desktop, 32px tablet, 24px phone. Pills 99px |

## Known issues in the original

- About and Circle need tablet and phone layouts (see Breakpoints).
- On About, the nav items are not links. On Home, "Work" is not a link. Circle has no nav.
- Every page title is "My Framer Site".
- Typo on About: "burried" should be "buried".
- The Instagram link points to `/stories/daysofdrama/`, not the profile.
