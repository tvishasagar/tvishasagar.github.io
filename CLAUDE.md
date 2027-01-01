# Tvisha Sagar portfolio

Exported from https://tvishasagar.framer.website/ (Framer) into plain HTML and CSS so it can be designed and animated in code.

## First run

If `site/index.html` does not exist, run `node scripts/export.mjs` (Node 18+, no installs, needs internet). It downloads three pages plus about 160 images and fonts into `site/`. Then commit, so there is a clean copy of the original to compare against.

Preview: `npx serve site`, or open `site/index.html` directly.

**Never run `export.mjs --force` without asking.** It replaces the pages and `styles/`, including any edits. `custom.css` and `custom.js` are always kept.

## Publishing

GitHub Pages. Pushing to `main` runs `.github/workflows/pages.yml`, which publishes only `site/`. The repository is public, so everything committed here can be read by anyone, including this file and the history. Ask before pushing.

## Layout

| Path | What it is |
| --- | --- |
| `site/index.html` | Home: hero, three project cards, footer |
| `site/about.html` | About: portrait, story, photo strip, footer |
| `site/circle-case-study.html` | Circle case study, about 11,500px tall, very large file |
| `site/instead-case-study.html` | Instead Pro case study. Clean, hand-written HTML, not a Framer export |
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

The 1440px design is the reference. All three pages share these ranges:

- **1200px and up:** the 1440 design, scaled to the screen width with `zoom` (Home switches to its own 1920 layout from 1920px).
- **810 to 1199px:** tablet. **Up to 809px:** phone.
- Home's tablet and phone layouts are Framer's, in `styles/index.css`. Its desktop range was changed there to start at 1200px instead of 1440px.
- About and Circle's tablet and phone layouts are in `custom.css`. They use readable classes added to the HTML: `page-*` on each page's root, `a-*` About, `c-*` Circle, `foot-*` footer.
- `.c-figure-sharing` on Circle is an added wrapper. Above 1199px it is `display: contents`, so it has no effect.
- `export.mjs --force` would remove these classes and the Home breakpoint change.

## Navigation

Home (the smiley), About, Resume. Resume downloads `site/assets/files/Tvisha-Sagar-Resume.pdf`; to update it, replace that file and keep the name. There is no "Work" item, by the owner's choice. Home and About use Framer's nav markup. Case studies use `<nav class="site-nav">` (styled in `custom.css`, fixed to the top), placed before `#main`, with its three icon symbols copied into that page's `#svg-templates`. Add the same to any new case study.

**Glass bar, by the owner's choice:** the `nav-pill` class (on all three pages) makes it fixed, frosted and self-hiding. It shows at the top of a page, steps away on scroll, and returns when the pointer reaches the top edge (touch: on scrolling up; keyboard: on focus). On case studies it appears without a slide. Give new pages' nav the same class.

## Animations

**After changing `custom.css` or `custom.js`,** bump the `?v=` on both links in every HTML page, so browsers fetch the new file instead of a saved copy.

**No animations in case studies, by the owner's choice, except the footer.** `custom.js` treats any page with `.site-nav` as a case study: it adds `html.is-still` and never adds `has-motion`. Don't add scroll effects, fades, progress bars or hover motion there.

Plain CSS and JS in `site/custom.css` and `site/custom.js`. No libraries without asking, except Lenis, which the owner has chosen for this site.

**Smooth scrolling:** use Lenis (1.3.32, in `site/vendor/lenis/`, loaded by `custom.js`). It runs on every page except case studies, which are detected by `.site-nav` and scroll natively, because the owner's brief says never to take over scrolling there. Touch scrolling stays native. The instance is `window.lenis`; use `lenis.scrollTo()` for animated jumps.

**Hidden states:** `custom.js` adds `html.has-motion` unless the visitor prefers reduced motion, and "before" states depend on it, so content is never hidden without JavaScript.

**Footer (same on every page, including new ones and case studies, interactions too, by the owner's choice):** its motion depends on its own class, `html.foot-motion`, which `custom.js` adds on every page unless the visitor prefers reduced motion. Give the footer layers these classes and it works by itself: `foot > foot-inner > foot-bg, foot-name, foot-chai, foot-links, foot-love`. The chai button copies the address from the footer's `mailto:` link. The paint canvas is multiplied onto a black `foot-name`, which is why paint only shows inside the letters. Tablet and phone footer sizes come from `custom.css` on all pages, including Home.

**Home:** `h-*` classes. The hero is held back by CSS until `custom.js` adds `hero-go`, and is restored to its plain markup afterwards (`hero-done`). `.h-stack` is an added wrapper around the three `h-card` layers, which are `position: sticky` inside it. To add a project, put another `h-card` in the wrapper; make it an `<a>` to get the "View" label.

**About:** `a-*` classes. The portrait waits for `about-go`, then drops in and swings from its top edge (no pin, by the owner's choice). The sparkles are painted into one picture; `STARS` in `custom.js` lists where the gold ones are so a glowing copy can twinkle on top. On tablet and phone `.a-sky` replaces the repeating `::before` background. Life photos are `a-photo`; the site's files are black and white, so to get colour on hover (tap on phones) add the colour version to `assets/images/` and put `data-colour="assets/images/NAME.jpg"` on the `a-photo` element, cropped the same as the black and white one.

## Instead Pro case study

`i-*` classes inside `.page-instead`; styles are in the "INSTEAD PRO CASE STUDY" section of `custom.css`, with colours as variables at the top (`--lime`, `--lime-soft`, `--green`). It links `styles/circle-case-study.css` only for the fonts and the footer's base styles, which is why the wrapper also has the classes `framer-ZjcdL framer-OBTps`. Content is in normal flow, so sections can grow; the footer follows it. In each `i-row` the picture panel sits between two text blocks in the HTML, which gives phones the right reading order. Images are in `assets/images/instead/`. All pictures share one frame (`--frame` corners, soft shadow); close-ups get padding in the screenshot's own colour with `i-crop` or `i-crop-list`. The `-2x.png` files and the three full screens were enlarged and sharpened from 1x exports, so real 2x exports should replace them. The words were supplied by the owner: don't rewrite them.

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

**Fonts are the original ones** (Instrument Serif, IBM Plex Sans, Sans Condensed and Mono), by the owner's choice. A version with General Sans and a Tanker footer is saved in the local git tag `general-sans-version`.

**No decorative pills and no highlight behind "think",** by the owner's choice. Pill shapes are for real buttons and the navigation; labels are plain text.

**Pictures are real work, not generated mockups,** by the owner's choice. Home card pictures are flat colour with real screenshots: `home-NAME.jpg` (2400x1334, wide) and `home-NAME-phone.jpg` (1440x1241, up to 809px) inside a `<picture>`; `h-shot` marks the layer that holds them on desktop. Instead's are `home-instead.jpg` and `home-instead-phone.jpg`, on the case study's soft lime. On Circle, `c-screen` holds the design file shown inside the Player.

## Home on a phone

Cards have their own phone layout in `custom.css` ("HOME ON A PHONE"): picture, name, headline, summary, details, button. It uses `h-image`, `h-name`, `h-body`, `h-group`, `h-headline`, `h-line`, `h-meta` and `h-action`/`h-actions`. Give new cards the same classes. The hero is left-aligned with the card text there.

## Accessibility

- Every page has one `h1`, then `h2`/`h3` in reading order. They are Framer text layers with the `p` swapped for a heading tag (keep `class="framer-text"`, which resets the browser's heading look).
- The order in the HTML matches the order on screen: headings before their text, footer last, footer links Mail, LinkedIn, Instagram.
- Photos have `alt` text. Circle's mockups are built from many small layers, so the outer layer has `role="img"` and an `aria-label`, which stops screen readers reading the fake interface text.
- Links have a larger invisible tap area (`::after`, or `::before` on card buttons, whose border is `::after`).
- Smallest page text is 12px, apart from text inside mockups and the 12px desktop labels, which shrink with the page between 1200 and 1440px.
