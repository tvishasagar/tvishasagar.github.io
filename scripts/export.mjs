// Export the published Framer site to plain HTML, CSS, images and fonts.
// Needs Node 18 or newer. No packages to install.
//
//   node scripts/export.mjs            first export into site/
//   node scripts/export.mjs --force    export again, REPLACING pages in site/
//
// custom.css and custom.js are yours: the exporter never overwrites them.

import { mkdir, writeFile, access } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as t from "./transform.mjs";

const args = process.argv.slice(2);
const force = args.includes("--force");
const SITE = args.find((a) => /^https?:/.test(a)) ?? "https://tvishasagar.framer.website/";
const OUT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "site");

const exists = (p) => access(p).then(() => true, () => false);

async function get(url, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res;
    } catch (err) {
      if (i >= tries) throw new Error(`${url}: ${err.cause?.code ?? err.message}`);
      await new Promise((r) => setTimeout(r, 500 * i));
    }
  }
}

async function save(rel, data) {
  const file = join(OUT, rel);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, data);
}

if ((await exists(join(OUT, "index.html"))) && !force) {
  console.error("site/ already has an export. Re-running would replace your page edits.");
  console.error("If that is what you want: node scripts/export.mjs --force");
  process.exit(1);
}

// 1. Read every page, following internal links from the home page.
const queue = ["/"];
const pages = new Map();
const failed = [];
while (queue.length) {
  const path = queue.shift();
  if (pages.has(path)) continue;
  const url = new URL(path, SITE).href;
  let html;
  try {
    html = await (await get(url)).text();
  } catch (err) {
    if (path === "/") throw err;
    failed.push(err.message);
    continue;
  }
  pages.set(path, { url, html });
  console.log(`page   ${path}`);
  for (const p of t.findPages(html, url)) if (!pages.has(p) && !queue.includes(p)) queue.push(p);
}

// 2. Clean each page and split out its styles.
const known = new Set(pages.keys());
const assets = new Set();
for (const page of pages.values()) {
  const { head, rest, css } = t.splitStyles(t.clean(page.html));
  Object.assign(page, { head, rest, css });
  for (const u of t.findAssets(head + rest + css)) assets.add(u);
}

// 3. Download images and fonts, eight at a time.
const saved = new Set();
const todo = [...assets];
console.log(`assets ${todo.length} files to download`);
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (todo.length) {
      const url = todo.shift();
      try {
        await save(t.localPath(url), Buffer.from(await (await get(url)).arrayBuffer()));
        saved.add(url);
      } catch (err) {
        failed.push(err.message);
      }
    }
  })
);

// 4. Write pages that point at the local files.
for (const [path, page] of pages) {
  const file = t.pageFile(path);
  const cssFile = `styles/${file.replace(/\.html$/, ".css")}`;
  const links =
    `<link rel="stylesheet" href="${cssFile}">\n` +
    `<link rel="stylesheet" href="custom.css">\n` +
    `<script src="custom.js" defer></script>\n`;
  let html = t.localise(page.head + links + page.rest, saved, "");
  html = t.relink(html, page.url, known);
  await save(file, html);
  await save(cssFile, t.formatCss(t.localise(page.css, saved, "../")));
}

if (!(await exists(join(OUT, "custom.css"))))
  await save("custom.css", "/* Your styles. Loaded after Framer's, on every page. */\n");
if (!(await exists(join(OUT, "custom.js"))))
  await save("custom.js", "// Your animations. Loaded on every page.\n");

console.log(`\nDone: ${pages.size} pages, ${saved.size} images and fonts in site/`);
if (failed.length) {
  console.log(`\n${failed.length} could not be downloaded (pages still use the online copy):`);
  for (const f of failed) console.log("  " + f);
  process.exitCode = 1;
}
