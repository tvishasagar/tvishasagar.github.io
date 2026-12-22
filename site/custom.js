// Your animations. Loaded on every page. Plain JavaScript, no libraries.
// Styles for everything here are in custom.css.

(() => {
  "use strict";

  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const setMotion = () => root.classList.toggle("has-motion", !calm.matches);
  setMotion();
  calm.addEventListener("change", setMotion);

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const rand = (lo, hi) => lo + Math.random() * (hi - lo);
  const shown = (el) => el.getClientRects().length > 0;

  /** First text node inside el that matches the pattern. */
  function findText(el, pattern) {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) if (pattern.test(walk.currentNode.data)) return walk.currentNode;
    return null;
  }

  /** Wrap the part of a text node that matches the pattern in a <span>. */
  function wrapMatch(el, pattern, className) {
    const node = findText(el, pattern);
    if (!node) return null;
    const match = node.data.match(pattern);
    const hit = node.splitText(match.index);
    hit.splitText(match[0].length);
    const span = document.createElement("span");
    span.className = className;
    hit.replaceWith(span);
    span.append(hit);
    return span;
  }

  /** Make a non-button element behave like a button. */
  function asButton(el, label, onPress) {
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", label);
    el.tabIndex = 0;
    el.addEventListener("click", onPress);
    el.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      onPress(e);
    });
  }

  /** Run fn the first time el is this much in view. */
  function onceInView(el, threshold, fn) {
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      fn();
    }, { threshold });
    io.observe(el);
  }

  /* ======================================================================
     FOOTER
     Works on any page whose footer has these classes:
     foot > foot-inner > foot-bg, foot-name, foot-chai, foot-links, foot-love
     ====================================================================== */

  function footer(foot) {
    const inner = foot.querySelector(".foot-inner");
    if (!inner) return;
    new IntersectionObserver(([e]) => foot.classList.toggle("is-near", e.isIntersecting)).observe(foot);
    risingPanel(foot, inner);
    foot.querySelectorAll(".foot-chai").forEach((el) => chai(el, foot));
    foot.querySelectorAll(".foot-links").forEach(links);
    foot.querySelectorAll(".foot-love").forEach(love);

    // Home has one copy of the name per screen size: set each up when it shows.
    const names = [...foot.querySelectorAll(".foot-name")];
    const setUp = () => names.forEach((el) => {
      if (el.dataset.ready || !shown(el)) return;
      el.dataset.ready = "1";
      name(el, inner);
    });
    document.fonts.ready.then(() => {
      setUp();
      addEventListener("resize", setUp);
    });
  }

  /* ----- The black panel rises as you scroll in ----- */
  function risingPanel(foot, inner) {
    let queued = false;
    const place = () => {
      queued = false;
      if (calm.matches) { inner.style.translate = ""; return; }
      const box = foot.getBoundingClientRect();
      if (box.top > innerHeight + 200) return;
      const seen = clamp((innerHeight - box.top) / Math.min(box.height, innerHeight), 0, 1);
      const left = seen > .99 ? 0 : (1 - seen) ** 1.5;
      inner.style.translate = left ? `0 ${(left * Math.min(180, box.height * .4)).toFixed(1)}px` : "";
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(place); } };
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    calm.addEventListener("change", queue);
    place();
  }

  /* ----- TVISHA SAGAR: rising letters, curious letters, paint ----- */
  const PAINTS = ["#ff6a4d", "#7195f3", "#ffc23d", "#2fb380", "#f277b4", "#9a6be0"];

  function name(el, inner) {
    const node = findText(el, /\S/);
    if (!node) return;
    const text = node.data;

    // Measure each letter where it sits now, so splitting keeps the kerning.
    const probe = document.createElement("span");
    probe.style.cssText = "display:inline-block;width:1em;position:absolute";
    node.parentNode.append(probe);
    const em = probe.getBoundingClientRect().width;
    probe.remove();
    const range = document.createRange();
    const lefts = [...text].map((_, i) => {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const r = range.getBoundingClientRect();
      return [r.left, r.right];
    });

    const letters = document.createElement("span");
    letters.setAttribute("aria-hidden", "true");
    const parts = [];
    [...text].forEach((ch, i) => {
      const next = i + 1 < text.length ? lefts[i + 1][0] : lefts[i][1];
      const outer = document.createElement("span");
      outer.className = "fl";
      outer.style.width = `${((next - lefts[i][0]) / em).toFixed(4)}em`;
      outer.style.setProperty("--i", parts.length);
      const glyph = document.createElement("span");
      glyph.className = "fl-in";
      glyph.textContent = ch;
      outer.append(glyph);
      letters.append(outer);
      if (ch.trim()) parts.push({ outer, glyph, y: 0, r: 0, vy: 0, vr: 0 });
    });
    const spoken = document.createElement("span");
    spoken.className = "sr-only";
    spoken.textContent = text;
    node.replaceWith(letters, spoken);
    el.classList.add("is-split");

    onceInView(el, .4, () => {
      el.classList.add("is-in");
      if (calm.matches) return;
      el.classList.add("is-rising");
      parts.at(-1).outer.addEventListener("animationend", () => el.classList.remove("is-rising"));
    });

    const paint = painter(el);
    let pointer = null;   // position relative to the name, in screen pixels
    let size = 1;         // one em, in screen pixels
    let last = 0;
    let running = false;

    function measure() {
      const box = el.getBoundingClientRect();
      size = box.height && parts[0].outer.getBoundingClientRect().height || 1;
      const lineHeight = parseFloat(getComputedStyle(parts[0].outer).lineHeight) / parseFloat(getComputedStyle(parts[0].outer).fontSize);
      if (lineHeight) size /= lineHeight;
      for (const p of parts) {
        const r = p.outer.getBoundingClientRect();
        p.cx = r.left + r.width / 2 - box.left;
        p.cy = r.top + r.height / 2 - box.top;
      }
    }

    function frame(now) {
      const dt = Math.min(.032, (now - last) / 1000 || .016);
      last = now;
      let moving = false;
      for (const p of parts) {
        let lift = 0, tilt = 0;
        if (pointer && !calm.matches) {
          const dx = (pointer.x - p.cx) / size;
          const dy = (pointer.y - p.cy) / size;
          const near = Math.exp(-((dx / .5) ** 2) - ((dy / .75) ** 2));
          lift = -.075 * near;
          tilt = 9 * Math.tanh(dx * 3) * near;
        }
        p.vy += ((lift - p.y) * 230 - p.vy * 15) * dt;
        p.vr += ((tilt - p.r) * 230 - p.vr * 15) * dt;
        p.y += p.vy * dt;
        p.r += p.vr * dt;
        const still = !lift && !tilt && Math.abs(p.y) < .0005 && Math.abs(p.r) < .02 && Math.abs(p.vy) < .005 && Math.abs(p.vr) < .2;
        if (still) { p.y = p.r = p.vy = p.vr = 0; p.glyph.style.transform = ""; }
        else { moving = true; p.glyph.style.transform = `translateY(${p.y.toFixed(4)}em) rotate(${p.r.toFixed(2)}deg)`; }
      }
      const wet = paint.fade(dt, now);
      running = moving || wet || !!pointer;
      if (running) requestAnimationFrame(frame);
    }
    function wake() {
      if (running) return;
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    }

    function move(e) {
      if (!shown(el) || !el.classList.contains("is-in")) return;
      const box = el.getBoundingClientRect();
      const inside = e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
      if (!pointer) measure();
      pointer = { x: e.clientX - box.left, y: e.clientY - box.top };
      if (inside && !el.classList.contains("is-rising")) {
        const trail = e.getCoalescedEvents?.() ?? [];
        for (const p of trail.length ? trail : [e]) paint.to(p.clientX - box.left, p.clientY - box.top, size, box);
      } else paint.lift();
      wake();
    }
    const leave = () => { pointer = null; paint.lift(); };
    inner.addEventListener("pointermove", move);
    inner.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") { paint.lift(); move(e); } });
    inner.addEventListener("pointerleave", leave);
    inner.addEventListener("pointercancel", leave);
    inner.addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") leave(); });
  }

  /** Bristly brush strokes on a canvas. CSS multiplies the canvas onto the
      cream letters and black panel, so paint is only visible inside letters. */
  function painter(el) {
    const canvas = document.createElement("canvas");
    canvas.className = "foot-paint";
    canvas.setAttribute("aria-hidden", "true");
    el.append(canvas);
    const ctx = canvas.getContext("2d");
    let scale = 1, prev = null, mid = null, dir = 0, travelled = 0, colour = Math.floor(rand(0, PAINTS.length));
    let bristles = [], wetUntil = 0, sinceFade = 0;

    function load() {
      colour = (colour + 1) % PAINTS.length;
      travelled = 0;
      const n = 20;
      bristles = Array.from({ length: n }, (_, i) => ({
        at: (i + .5) / n - .5 + rand(-.02, .02),
        width: rand(1.1, 2.3) / n,
        alpha: rand(.6, 1),
        dry: rand(.5, 1.6),
      }));
    }

    function to(x, y, em, box) {
      if (!prev) {
        const want = Math.min(devicePixelRatio || 1, 2, 2400 / box.width);
        const w = Math.round(box.width * want), h = Math.round(box.height * want);
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        scale = want;
        load();
        prev = { x, y };
        mid = null;
        return;
      }
      const dx = x - prev.x, dy = y - prev.y, dist = Math.hypot(dx, dy);
      if (dist < 2) return;
      const aim = Math.atan2(dy, dx);
      const newMid = { x: prev.x + dx / 2, y: prev.y + dy / 2 };
      if (!mid) { dir = aim; mid = { ...prev }; mid.dir = aim; }
      dir += Math.atan2(Math.sin(aim - dir), Math.cos(aim - dir)) * .45;

      const width = em * .3, speed = dist / em;
      const side = (p, a, o) => [(p.x - Math.sin(a) * o) * scale, (p.y + Math.cos(a) * o) * scale];
      ctx.lineCap = "round";
      ctx.strokeStyle = PAINTS[colour];
      for (const b of bristles) {
        if (speed > b.dry) continue;            // a fast brush runs dry
        const off = b.at * width;
        ctx.globalAlpha = b.alpha;
        ctx.lineWidth = b.width * width * scale;
        ctx.beginPath();
        ctx.moveTo(...side(mid, mid.dir, off));
        ctx.quadraticCurveTo(...side(prev, (mid.dir + dir) / 2, off), ...side(newMid, dir, off));
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      mid = newMid;
      mid.dir = dir;
      prev = { x, y };
      travelled += dist;
      wetUntil = performance.now() + 13000;
      if (travelled > em * 3) load();
    }

    function fade(dt, now) {
      if (now > wetUntil) {
        if (wetUntil) { ctx.clearRect(0, 0, canvas.width, canvas.height); wetUntil = 0; }
        return false;
      }
      sinceFade += dt;
      if (sinceFade < .05) return true;
      // Slow at first, quicker at the end so no ghost of the stroke is left.
      const old = wetUntil - now < 5000;
      ctx.globalCompositeOperation = "destination-out";
      ctx.globalAlpha = 1 - Math.exp(-sinceFade / (old ? .6 : 3.6));
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      sinceFade = 0;
      return true;
    }

    return { to, fade, lift: () => { prev = mid = null; } };
  }

  /* ----- Let's grab chai ----- */
  let cups = 0;
  function chai(el, foot) {
    const copies = [...el.querySelectorAll("p")];
    for (const p of copies) {
      const spot = wrapMatch(p, /\u2615\uFE0F?/, "chai-spot");
      if (!spot) continue;
      const id = `chai-glass-${++cups}`;
      const cup = "M11 15 C11 31 14 42 21 46 C27 48 35 48 41 46 C48 42 51 30 51 15";
      spot.innerHTML = `<span class="chai-emoji">${spot.textContent}</span>
        <svg class="chai-cup" viewBox="0 0 64 56" aria-hidden="true">
          <clipPath id="${id}"><path d="${cup} Z"/></clipPath>
          <path class="chai-glass" d="${cup} Z"/>
          <g clip-path="url(#${id})"><path class="chai-tea" d="M6 21 C13 18 18 23 25 21 S38 18 44 21 S54 22 58 20 V52 H6 Z"/></g>
          <path class="chai-line" d="${cup}"/>
          <path class="chai-line" d="M10 15 C18 12 44 12 52 14.5 C45 18 19 18.5 10 15"/>
          <path class="chai-line" d="M50 21 C59 18 62 25 58 31 C55 35 51 36 47 36"/>
          <path class="chai-line" d="M8 52.5 C20 55.5 42 55 55 52"/>
          <g class="chai-line chai-steam">
            <path style="--i:0" pathLength="1" d="M21 7 C15 0 27 -5 20 -13 C16 -18 23 -22 21 -27"/>
            <path style="--i:1" pathLength="1" d="M31 6 C37 -2 25 -8 32 -17 C36 -22 30 -27 33 -33"/>
            <path style="--i:2" pathLength="1" d="M41 7 C36 0 47 -4 41 -12 C37 -17 44 -21 41 -26"/>
          </g>
        </svg>`.replace(/\n\s*/g, ""); // the pill keeps white space, so remove ours
    }

    let timer = 0;
    const pour = (on) => el.classList.toggle("is-pouring", on);
    el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") pour(true); });
    el.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !timer) pour(false); });
    el.addEventListener("focus", () => { if (el.matches(":focus-visible")) pour(true); });
    el.addEventListener("blur", () => { if (!timer) pour(false); });

    asButton(el, "Let’s grab chai: copy my email address", async () => {
      const mail = foot.querySelector('a[href^="mailto:"]');
      if (!mail) return;
      const address = mail.getAttribute("href").replace(/^mailto:/, "").split("?")[0];
      const copied = await copy(address);
      note(el, copied ? "Chai's on. Email copied ☕\uFE0F" : address);
      pour(true);
      clearTimeout(timer);
      timer = setTimeout(() => { timer = 0; if (!el.matches(":hover, :focus-visible")) pour(false); }, 3200);
    });
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const box = document.createElement("textarea");
      box.value = text;
      box.style.cssText = "position:fixed;top:0;opacity:0";
      document.body.append(box);
      const back = document.activeElement;
      box.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch { /* shown to the visitor instead */ }
      box.remove();
      back?.focus?.({ preventScroll: true });
      return ok;
    }
  }

  const slip = document.createElement("div");
  slip.className = "chai-note";
  slip.setAttribute("role", "status");
  document.body.append(slip);
  let slipTimer = 0;
  function note(near, message) {
    slip.textContent = message;
    const at = near.getBoundingClientRect(), w = slip.offsetWidth, h = slip.offsetHeight;
    const beside = at.right + 14 + w < innerWidth - 12;
    slip.style.left = `${scrollX + (beside ? at.right + 14 : Math.min(at.left, innerWidth - w - 12))}px`;
    slip.style.top = `${scrollY + (beside ? at.top + (at.height - h) / 2 : at.top - h - 10)}px`;
    slip.classList.add("is-on");
    clearTimeout(slipTimer);
    slipTimer = setTimeout(() => slip.classList.remove("is-on"), 3200);
  }

  /* ----- Hand-drawn underlines ----- */
  function links(el) {
    [...el.querySelectorAll("a")].reverse().forEach((a, i) => {
      // 12 units per letter, with a wobble that differs for each link.
      const w = Math.max(3, a.textContent.trim().length) * 12;
      const bump = [2.2, -1.8, 2.6][i % 3];
      a.insertAdjacentHTML("beforeend",
        `<svg class="ink-line" style="--i:${i}" viewBox="0 0 ${w} 8" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M1 ${4 + bump / 3} C${w * .2} ${4 - bump} ${w * .34} ${4 + bump} ${w * .52} 4 S${w * .82} ${4 - bump * .8} ${w - 1} ${4 + bump / 2}"/></svg>`);
      a.classList.add("is-inked");
      const redraw = () => a.classList.add("is-redrawing");
      a.addEventListener("pointerenter", redraw);
      a.addEventListener("focus", redraw);
      a.addEventListener("animationend", () => a.classList.remove("is-redrawing"));
    });
    el.classList.add("has-ink");
    onceInView(el, 1, () => el.classList.add("is-in"));
  }

  /* ----- Made with love ----- */
  const HEARTS = ["#e8384f", "#ff6a4d", "#f277b4", "#ffd982"];
  function love(el) {
    const heart = wrapMatch(el, /\u2764\uFE0F?/, "love-heart");
    if (!heart) return;
    asButton(heart, "Send a little love", () => {
      const at = heart.getBoundingClientRect();
      const x = at.left + at.width / 2, y = at.top + at.height / 2;
      if (document.querySelectorAll(".tiny-heart").length > 80) return;
      for (let i = 0; i < (calm.matches ? 1 : 16); i++) tinyHeart(x, y);
    });
  }
  function tinyHeart(x, y) {
    const size = rand(9, 20);
    const el = document.createElement("div");
    el.className = "tiny-heart";
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" style="display:block"><path fill="${HEARTS[Math.floor(rand(0, HEARTS.length))]}" d="M12.3 21 C5 15.5 2 11.8 2.3 7.6 C2.6 3.2 8.7 1.6 12 6.6 C14.6 1.7 21.2 2.8 21.7 7.4 C22.1 11.6 18.6 15.7 12.3 21 Z"/></svg>`;
    document.body.append(el);
    const at = (dx, dy, s, r) => `translate(${x - size / 2 + dx}px, ${y - size / 2 + dy}px) scale(${s}) rotate(${r}deg)`;
    let frames, duration;
    if (calm.matches) {
      frames = [{ transform: at(0, -24, 1.4, 0), opacity: 1 }, { transform: at(0, -24, 1.4, 0), opacity: 0 }];
      duration = 900;
    } else {
      const dx = rand(-95, 70), up = rand(50, 170), spin = rand(-50, 50);
      frames = [
        { transform: at(0, 0, .3, 0), opacity: 1, easing: "cubic-bezier(.15, .7, .4, 1)" },
        { transform: at(dx * .75, -up, 1, spin * .6), opacity: 1, offset: .45, easing: "cubic-bezier(.5, 0, .8, .6)" },
        { transform: at(dx, -up + rand(40, 100), .7, spin), opacity: 0 },
      ];
      duration = rand(900, 1500);
    }
    el.animate(frames, { duration, fill: "forwards" }).onfinish = () => el.remove();
  }

  document.querySelectorAll(".foot").forEach(footer);
})();
