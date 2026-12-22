// Pure text transforms: Framer's published HTML -> plain, editable HTML.
// No network or file access in here, so every function is easy to test.

const ASSET_RE =
  /https:\/\/(?:framerusercontent\.com\/(?:images|assets|sites)|fonts\.gstatic\.com\/s)\/[^\s"'()<>\\]+/g;

/** Remove one <div id="..."> and everything inside it, by counting nested divs. */
export function removeDivById(html, id) {
  const start = html.search(new RegExp(`<div[^>]*\\bid="${id}"`));
  if (start < 0) return html;
  const tag = /<div\b|<\/div>/g;
  tag.lastIndex = start;
  let depth = 0;
  let m;
  while ((m = tag.exec(html))) {
    depth += m[0] === "</div>" ? -1 : 1;
    if (depth === 0) return html.slice(0, start) + html.slice(tag.lastIndex);
  }
  return html;
}

/** Drop Framer's runtime, badge, tracking and preload tags. Layout and styles stay. */
export function clean(html) {
  html = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
  html = removeDivById(html, "__framer-badge-container");
  html = html.replace(/<link\b[^>]*>/g, (tag) =>
    /rel="?(modulepreload|preload|preconnect|prefetch|canonical)/.test(tag) ? "" : tag
  );
  html = html.replace(/<meta\b[^>]*name="?(framer-[^"\s>]*|generator)[^>]*>/g, "");
  // One full-size local file replaces Framer's list of resized variants.
  html = html.replace(/\s(?:srcset|sizes)="[^"]*"/gi, "");
  // Framer hides entrance-animated layers until its runtime starts.
  html = html.replace(/opacity:\s*0\.001/g, "opacity:1");
  return html;
}

/** Move <style> blocks out of <head> into one stylesheet. */
export function splitStyles(html) {
  const end = html.indexOf("</head>");
  let css = "";
  const head = html.slice(0, end).replace(/<style\b[^>]*>([\s\S]*?)<\/style>/g, (_, body) => {
    css += body.trim() + "\n\n";
    return "";
  });
  return { head, rest: html.slice(end), css };
}

/** Put CSS rules on their own lines (safe around strings and url()). */
export function formatCss(css) {
  let out = "";
  let depth = 0;
  let quote = "";
  let paren = 0;
  const nl = () => "\n" + "  ".repeat(depth);
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (quote) {
      out += c;
      if (c === "\\") out += css[++i] ?? "";
      else if (c === quote) quote = "";
    } else if (c === '"' || c === "'") {
      quote = c;
      out += c;
    } else if (c === "/" && css[i + 1] === "*") {
      const close = css.indexOf("*/", i + 2);
      const stop = close < 0 ? css.length : close + 2;
      out += css.slice(i, stop) + nl();
      i = stop - 1;
    } else if (c === "(" || c === ")") {
      paren += c === "(" ? 1 : -1;
      out += c;
    } else if (paren > 0) {
      out += c;
    } else if (c === "{") {
      depth++;
      out = out.trimEnd() + " {" + nl();
    } else if (c === "}") {
      depth = Math.max(0, depth - 1);
      out = out.trimEnd() + nl() + "}" + nl();
    } else if (c === ";") {
      out += ";" + nl();
    } else if (/\s/.test(c)) {
      if (!/\s$/.test(out)) out += " ";
    } else {
      out += c;
    }
  }
  return out.replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

export const decode = (s) => s.replace(/&amp;/g, "&");

/** Every remote image, font and icon, keyed by its address without resize options. */
export function findAssets(text) {
  const urls = new Set();
  for (const [raw] of text.matchAll(ASSET_RE)) {
    const url = decode(raw).split(/[?#]/)[0].replace(/[,;]+$/, "");
    if (!/\.(mjs|js|json)$/.test(url)) urls.add(url);
  }
  return [...urls];
}

/** assets/images/x.png or assets/fonts/x.woff2 */
export function localPath(url) {
  const parts = new URL(url).pathname.split("/").filter(Boolean);
  const name = parts.at(-1);
  if (/\.(woff2?|ttf|otf)$/.test(name)) {
    // Google font files can share a name across families: keep the family folder.
    const family = url.includes("fonts.gstatic.com") ? parts[1] + "-" : "";
    return `assets/fonts/${family}${name}`;
  }
  return `assets/images/${name}`;
}

/** Point downloaded addresses at local files. `prefix` is "" for HTML, "../" for CSS. */
export function localise(text, saved, prefix) {
  return text.replace(ASSET_RE, (raw) => {
    const url = decode(raw).split(/[?#]/)[0].replace(/[,;]+$/, "");
    return saved.has(url) ? prefix + localPath(url) : raw;
  });
}

export function pageFile(pathname) {
  const slug = pathname.replace(/^\/+|\/+$/g, "");
  return slug ? slug.replace(/\//g, "-") + ".html" : "index.html";
}

/** Internal page addresses linked from this HTML. */
export function findPages(html, pageUrl) {
  const origin = new URL(pageUrl).origin;
  const found = new Set();
  for (const [, href] of html.matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)) {
    let u;
    try {
      u = new URL(decode(href), pageUrl);
    } catch {
      continue;
    }
    if (u.origin === origin) found.add(u.pathname.replace(/(.)\/$/, "$1"));
  }
  return [...found];
}

/** Make links between pages work as local files. */
export function relink(html, pageUrl, known) {
  const origin = new URL(pageUrl).origin;
  return html.replace(/(<a\b[^>]*?\shref=")([^"]+)(")/g, (all, a, href, z) => {
    let u;
    try {
      u = new URL(decode(href), pageUrl);
    } catch {
      return all;
    }
    if (u.origin !== origin) return all;
    const path = u.pathname.replace(/(.)\/$/, "$1");
    return known.has(path) ? a + pageFile(path) + u.hash + z : all;
  });
}
