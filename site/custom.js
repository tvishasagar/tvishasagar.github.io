// Your animations. Loaded on every page. Plain JavaScript, plus Lenis for
// smooth scrolling (vendor/lenis, version 1.3.32).
// Styles for everything here are in custom.css.

(() => {
  "use strict";

  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  // Case studies (pages with .site-nav) have no animations: reading comes first.
  // The footer is the exception. It is the same on every page, so it has its own switch.
  const still = !!document.querySelector(".site-nav");
  root.classList.toggle("is-still", still);
  const setMotion = () => {
    root.classList.toggle("has-motion", !still && !calm.matches);
    root.classList.toggle("foot-motion", !calm.matches);
  };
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
     SMOOTH SCROLLING (Lenis)
     Smooths the mouse wheel and trackpad. Touch keeps the phone's own
     scrolling, and Lenis turns itself off for reduced motion.
     Case studies scroll natively.
     ====================================================================== */

  if (!still) {
    const script = document.createElement("script");
    script.src = new URL("vendor/lenis/lenis.min.js", document.currentScript.src).href;
    script.onload = () => { window.lenis = new Lenis({ autoRaf: true, lerp: .12, stopInertiaOnNavigate: true }); };
    document.head.append(script);
  }

  /* ======================================================================
     NAVIGATION
     Always there at the top of a page. Further down it steps away, and comes
     back when the pointer reaches the top edge, when a link in it gets
     keyboard focus, or, on touch screens, when scrolling up.
     ====================================================================== */
  const bars = [...document.querySelectorAll(".nav-pill")];
  if (bars.length) {
    const TOP = 80, ZONE = 96;
    const hovers = matchMedia("(hover: hover) and (pointer: fine)");
    let lastY = scrollY, atEdge = false, risen = false, timer = 0;

    const paint = () => {
      const focused = bars.some((b) => b.querySelector(":focus-visible"));
      const show = scrollY < TOP || atEdge || risen || focused;
      bars.forEach((b) => b.classList.toggle("is-away", !show));
    };
    const leave = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { atEdge = false; paint(); }, 350);
    };

    addEventListener("scroll", () => {
      const step = scrollY - lastY;
      if (Math.abs(step) > 6) { risen = !hovers.matches && step < 0; lastY = scrollY; }
      paint();
    }, { passive: true });
    addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      if (e.clientY < ZONE) { clearTimeout(timer); if (!atEdge) { atEdge = true; paint(); } }
      else if (atEdge) { leave(); }
    }, { passive: true });
    root.addEventListener("pointerleave", () => { if (atEdge) leave(); });
    bars.forEach((b) => { b.addEventListener("focusin", paint); b.addEventListener("focusout", () => setTimeout(paint)); });
    paint();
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
    [...el.querySelectorAll("a")].forEach((a, i) => {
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

  /* ======================================================================
     HOME
     ====================================================================== */

  function home(page) {
    hero(page);
    page.querySelectorAll(".h-hello").forEach((pill) => wave(pill));
    page.querySelectorAll(".h-stack").forEach(cardStack);
    viewLabel([...page.querySelectorAll("a.h-card")]);
  }

  /* ----- Hero lines ----- */
  function hero(page) {
    // Too late to start (slow connection): the hero is already showing.
    if (calm.matches || performance.now() > 2300) return;
    const soon = new Promise((r) => setTimeout(r, 900));
    Promise.race([document.fonts.ready, soon]).then(() => {
      const title = [...page.querySelectorAll(".h-title")].find(shown);
      if (!title) return;
      const before = title.innerHTML;
      splitWords(title);
      page.classList.add("hero-go");
      setTimeout(() => {              // back to the plain text once it is done
        title.innerHTML = before;
        page.classList.replace("hero-go", "hero-done");
      }, 2100);
    });
  }

  /** Wrap words in spans, numbered by the line they sit on. */
  function splitWords(el) {
    const nodes = [];
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) nodes.push(walk.currentNode);
    const words = [];
    for (const node of nodes) {
      node.replaceWith(...node.data.split(/(\s+)/).filter(Boolean).map((bit) => {
        if (!bit.trim()) return bit;
        const word = document.createElement("span");
        word.className = "h-word";
        word.textContent = bit;
        words.push(word);
        return word;
      }));
    }
    let line = -1, word = 0, bottom = -Infinity;
    const middles = words.map((w) => { const r = w.getBoundingClientRect(); return [r.top + r.height / 2, r.bottom]; });
    words.forEach((w, i) => {
      if (middles[i][0] > bottom) { line++; word = 0; bottom = middles[i][1]; }
      w.style.setProperty("--line", line);
      w.style.setProperty("--word", word++);
    });
  }

  /* ----- Hi, I'm Tvisha ----- */
  function wave(pill) {
    const hands = [...pill.querySelectorAll("p")].map((p) => wrapMatch(p, /\u{1F44B}/u, "h-hand")).filter(Boolean);
    const go = () => hands.filter(shown).forEach((h) => h.classList.add("is-waving"));
    hands.forEach((h) => h.addEventListener("animationend", () => h.classList.remove("is-waving")));
    setTimeout(go, 1000);
    pill.addEventListener("pointerenter", go);
  }

  /* ----- Cards that stack ----- */
  function cardStack(stack) {
    const cards = [...stack.querySelectorAll(".h-card")].map((el) => ({ el, images: [...el.querySelectorAll("img")] }));

    // Pin each card when its bottom edge reaches the bottom of the screen,
    // so nothing on it is covered before it has been seen.
    const pin = () => {
      for (const { el } of cards) {
        const height = el.getBoundingClientRect().height;
        const zoom = height / parseFloat(getComputedStyle(el).height) || 1;
        el.style.setProperty("--stick", `${Math.min(0, (innerHeight - height) / zoom).toFixed(2)}px`);
      }
      queue();
    };

    // The image eases from slightly large to its real size as the card arrives.
    let queued = false;
    const zoomImages = () => {
      queued = false;
      const boxes = cards.map(({ el }) => el.getBoundingClientRect());
      for (const [i, { el, images }] of cards.entries()) {
        const box = boxes[i], next = boxes[i + 1];
        // Fully covered: fade out so it can't peek past the rounded corners.
        el.style.opacity = !calm.matches && next && next.top - box.top < 8 ? "0" : "";
        if (box.top > innerHeight + 100 || box.bottom < -100) continue;
        const seen = calm.matches ? 1 : clamp((innerHeight - box.top) / Math.min(box.height, innerHeight), 0, 1);
        const size = 1 + .09 * (1 - seen) ** 1.4;
        for (const img of images) img.style.transform = size > 1.0005 ? `scale(${size.toFixed(4)})` : "";
      }
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(zoomImages); } };
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", pin);
    calm.addEventListener("change", queue);
    new ResizeObserver(pin).observe(stack);
    pin();

    // Tabbing to a link on a covered card brings that card back into view.
    stack.addEventListener("focusin", (e) => {
      if (calm.matches || !e.target.matches(":focus-visible")) return;
      let top = stack.getBoundingClientRect().top + scrollY;
      for (const { el } of cards) {
        const height = el.getBoundingClientRect().height;
        if (el.contains(e.target)) { scrollTo({ top: top + Math.min(0, height - innerHeight) }); return; }
        top += height;
      }
    });
  }

  /* ----- "View" follows the cursor on cards that are links ----- */
  function viewLabel(cards) {
    if (!cards.length || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const label = document.createElement("div");
    label.className = "view-label";
    label.setAttribute("aria-hidden", "true");
    label.textContent = "View";
    document.body.append(label);
    let x = 0, y = 0, goalX = 0, goalY = 0, on = false, running = false, last = 0;

    const step = (now) => {
      const pull = calm.matches ? 1 : 1 - Math.exp(-(now - last) / 70);
      last = now;
      x += (goalX - x) * pull;
      y += (goalY - y) * pull;
      label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      running = on || Math.hypot(goalX - x, goalY - y) > .5;
      if (running) requestAnimationFrame(step);
    };
    const update = (target) => {
      const now = !!target && cards.some((c) => c.contains(target));
      if (now && !on) { x = goalX; y = goalY; }
      on = now;
      label.classList.toggle("is-on", on);
      if (on && !running) { running = true; last = performance.now(); requestAnimationFrame(step); }
    };
    let mouse = null;
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      mouse = [e.clientX, e.clientY];
      goalX = Math.min(e.clientX + 16, innerWidth - label.offsetWidth - 8);
      goalY = Math.min(e.clientY + 18, innerHeight - label.offsetHeight - 8);
      update(e.target);
    }, { passive: true });
    // Cards also move under a still cursor.
    addEventListener("scroll", () => { if (mouse) update(document.elementFromPoint(...mouse)); }, { passive: true });
    root.addEventListener("pointerleave", () => { mouse = null; update(null); });
  }

  /* ======================================================================
     ABOUT
     ====================================================================== */

  function about(page) {
    portrait(page);
    sky(page);
    lifePhotos(page);
  }

  /* ----- The portrait ----- */
  function portrait(page) {
    const frame = page.querySelector(".a-portrait > div");
    const img = frame?.querySelector("img");
    if (!img) return;
    const go = () => page.classList.add("about-go");
    if (performance.now() > 2300) go();
    else Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 1200))]).then(go);

    // Tilt: the photo leans towards the cursor anywhere in the first section.
    const hero = page.querySelector(".a-hero");
    if (!hero || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let goal = [0, 0], now = [0, 0], speed = [0, 0], running = false, last = 0;
    const step = (time) => {
      const dt = Math.min(.032, (time - last) / 1000 || .016);
      last = time;
      let moving = false;
      for (const i of [0, 1]) {
        speed[i] += ((goal[i] - now[i]) * 120 - speed[i] * 15) * dt;
        now[i] += speed[i] * dt;
        if (Math.abs(goal[i] - now[i]) > .01 || Math.abs(speed[i]) > .05) moving = true;
      }
      running = moving;
      if (!moving) now = [...goal];
      img.style.transform = now[0] || now[1] ? `perspective(1100px) rotateX(${now[0].toFixed(2)}deg) rotateY(${now[1].toFixed(2)}deg)` : "";
      if (running) requestAnimationFrame(step);
    };
    const aim = (x, y) => {
      goal = [x, y];
      if (!running) { running = true; last = performance.now(); requestAnimationFrame(step); }
    };
    hero.addEventListener("pointermove", (e) => {
      if (calm.matches || e.pointerType !== "mouse") return;
      const box = frame.getBoundingClientRect();
      const dx = (e.clientX - box.left - box.width / 2) / box.width;
      const dy = (e.clientY - box.top - box.height / 2) / box.height;
      aim(-8 * Math.tanh(dy * 1.3), 9 * Math.tanh(dx * 1.1));
    });
    hero.addEventListener("pointerleave", () => aim(0, 0));
  }

  /* ----- Sparkles -----
     The stars are painted into the background picture. These are the gold ones:
     centre x, centre y, half width, half height, on a 1400 x 933 picture.
     A glowing copy twinkles exactly on top of each. */
  const STARS = [
    [188, 33, 16, 17], [418, 153, 30, 33], [114, 136, 16, 17], [285, 252, 31, 56], [643, 41, 15, 17],
    [808, 66, 30, 50], [974, 165, 30, 32], [1159, 154, 14, 17], [649, 330, 27, 30], [713, 361, 22, 40],
    [1208, 328, 30, 52], [1194, 386, 23, 28], [339, 449, 17, 21], [690, 633, 30, 32], [847, 685, 15, 17],
    [397, 726, 15, 17], [160, 847, 28, 30], [61, 858, 32, 55], [886, 547, 23, 40], [1328, 602, 24, 40],
    [618, 871, 15, 17], [972, 880, 28, 32], [1205, 841, 22, 40],
  ];
  function starLayer() {
    const layer = document.createElement("div");
    layer.className = "a-stars is-away";
    layer.setAttribute("aria-hidden", "true");
    layer.innerHTML = STARS.map(([x, y, w, h]) => {
      const time = rand(4.5, 9);
      return `<svg class="a-star" viewBox="-10 -10 20 20" preserveAspectRatio="none" style="left:${x / 14}%;top:${y / 9.33}%;width:${w / 7}%;height:${h / 4.665}%;--t:${time.toFixed(1)}s;--d:${(-Math.random() * time).toFixed(1)}s"><path d="M0 -10 C.4 -2 1.2 -.8 10 0 C1.2 .8 .4 2 0 10 C-.4 2 -1.2 .8 -10 0 C-1.2 -.8 -.4 -2 0 -10 Z"/></svg>`;
    }).join("");
    new IntersectionObserver(([e]) => layer.classList.toggle("is-away", !e.isIntersecting)).observe(layer);
    return layer;
  }
  function sky(page) {
    const main = page.querySelector(".a-main");
    const wide = main?.querySelector(".a-sparkle");
    if (!wide) return;
    wide.append(starLayer());

    // Tablet and phone repeat the picture down the page.
    const narrow = document.createElement("div");
    narrow.className = "a-sky";
    main.prepend(narrow);
    main.classList.add("has-sky");
    const tile = () => {
      if (innerWidth >= 1200) return;
      const need = Math.ceil((main.offsetHeight + 40) / 866.7);
      while (narrow.childElementCount < need) {
        const el = document.createElement("div");
        el.className = "a-sky-tile";
        el.style.top = `${narrow.childElementCount * 866.7}px`;
        el.innerHTML = '<div class="a-sky-picture"></div>';
        el.append(starLayer());
        narrow.append(el);
      }
      while (narrow.childElementCount > need) narrow.lastElementChild.remove();
    };
    new ResizeObserver(tile).observe(main);
    tile();
  }

  /* ----- Life photos ----- */
  function lifePhotos(page) {
    page.querySelectorAll(".a-strip").forEach((strip) => onceInView(strip, .45, () => strip.classList.add("is-in")));
    page.querySelectorAll(".a-photo[data-colour]").forEach((photo) => {
      const grey = photo.querySelector("img");
      const colour = new Image();
      colour.className = "photo-colour";
      colour.alt = "";
      colour.onload = () => grey.parentElement.append(colour);
      onceInView(photo, 0, () => { colour.src = photo.dataset.colour; });
      const show = (on) => photo.classList.toggle("is-colour", on);
      photo.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") show(true); });
      photo.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") show(false); });
      photo.addEventListener("click", () => { if (!matchMedia("(hover: hover)").matches) photo.classList.toggle("is-colour"); });
    });
  }

  document.querySelectorAll(".foot").forEach(footer);
  document.querySelectorAll(".page-home").forEach(home);
  document.querySelectorAll(".page-about").forEach(about);
})();
