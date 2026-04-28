import React from "react";

const { useEffect, useState, useRef, createContext, useContext } = React;

// ───────── Italic emphasis ─────────
function Em({ children }) {
  return <span className="italic">{children}</span>;
}

// ───────── Section label ─────────
function Label({ children, onLight }) {
  return <span className={"label" + (onLight ? " on-light" : "")}>{children}</span>;
}

// ───────── Buttons ─────────
function Button({ variant = "primary", arrow = false, children, onLight, ...rest }) {
  const cls = "btn " + (
  variant === "primary" ? "btn-primary" :
  variant === "outline" ? onLight ? "btn-on-light" : "btn-outline" :
  "btn-ghost");

  return (
    <button className={cls} {...rest}>
      <span>{children}</span>
      {arrow && <span className="arrow">→</span>}
    </button>);

}

// ───────── Reveal — cloud-dissolve scroll motion ─────────
// "Reveal" is now a thin wrapper; the actual cloud motion runs on a global
// engine (initCloudReveal in this file) that selects major content blocks
// site-wide so we don't have to wrap every section. Reveal still adds the
// `.reveal` class so existing call sites get hooked, and it also opts the
// inner block into a slightly stronger effect than the auto-targeted blocks.
function Reveal({ children, as: Tag = "div", ...rest }) {
  return (
    <Tag className={"reveal " + (rest.className || "")} {...rest}>
      {children}
    </Tag>);

}

// Global cloud engine — initialized once on first page load. Targets a broad
// set of "content block" selectors so animation reaches the whole site
// without having to wrap every section in <Reveal>.
function initCloudReveal() {
  if (typeof window === "undefined") return;
  if (window.__cloudRevealStarted) return;
  window.__cloudRevealStarted = true;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Mobile / touch: per user feedback the page lags during scroll on phones.
  // The cloud-reveal engine is one of several scroll-bound passes and the
  // cheapest one to drop without losing visual weight (sections still
  // appear, just without the gentle edge fade). Skip on phone-class
  // viewports + touch-primary devices so iOS/Android stay buttery on
  // scroll. Desktop keeps the effect.
  const isTouch = window.matchMedia("(hover: none), (pointer: coarse)").matches;
  const isNarrow = window.innerWidth < 900;
  if (isTouch || isNarrow) {
    // Mark the body so CSS can drop the .reveal-cloud baseline (which
    // sets --co default and a transition) — we want fully opaque static
    // content on mobile.
    document.documentElement.classList.add("no-reveal");
    return;
  }

  // Selector list — kept narrow so the page doesn't feel uniformly busy.
  // We animate the BAND wrappers themselves (one drift per section) rather
  // than every container/row inside them. Subpage heads and explicit Reveals
  // also participate. Skipping small/inline pieces keeps the motion as a
  // background atmosphere rather than a feature.
  const SELECTOR = [
    ".band",
    ".subpage-head",
    ".reveal",
  ].join(", ");

  const targets = new Set();
  let raf = null;

  const measure = (node) => {
    const r = node.getBoundingClientRect();
    const cx = node.__cloudInitX;
    if (cx === undefined) {
      node.__cloudInitX = r.left + r.width / 2;
    }
    return r;
  };

  const update = () => {
    raf = null;
    const vh = window.innerHeight || 1;
    const vw = window.innerWidth || 1;
    const vcx = vw / 2;
    const vcy = vh / 2;

    // Edge-only opacity fade — content stays at full opacity until it's
    // near the top or bottom edge of the viewport. The previous, center-
    // anchored curve dimmed copy that was still well in view, making text
    // hard to read mid-scroll. Now only the outer ~15% of the viewport
    // fades, and only down to a gentle floor so partially-visible content
    // is still legible.
    const OPACITY_MIN = reduce ? 0.95 : 0.55;
    const FADE_BAND   = 0.15; // fraction of viewport height that fades

    for (const node of targets) {
      const r = measure(node);
      if (r.bottom < -300 || r.top > vh + 300) {
        node.style.setProperty("--cx", "0px");
        node.style.setProperty("--co", `${OPACITY_MIN}`);
        continue;
      }
      const elCY = r.top + r.height / 2;
      // Distance from element center to nearest viewport edge, normalized
      // to viewport-half. 1 = at edge, 0 = at viewport center or beyond.
      const fromCenter = Math.abs(elCY - vcy) / (vh / 2);
      const t = Math.max(0, (fromCenter - (1 - FADE_BAND)) / FADE_BAND);
      const ease = t * t * (3 - 2 * t);
      const opacity = 1 - (1 - OPACITY_MIN) * ease;

      node.style.setProperty("--cx", "0px");
      node.style.setProperty("--co", String(opacity));
    }
  };

  const schedule = () => {
    if (raf == null) raf = requestAnimationFrame(update);
  };

  const enroll = (node) => {
    if (targets.has(node)) return;
    if (node.hasAttribute("data-no-cloud")) return;
    if (node.closest("[data-no-cloud]")) return;
    targets.add(node);
    node.classList.add("reveal-cloud");
  };

  const scan = () => {
    document.querySelectorAll(SELECTOR).forEach(enroll);
    schedule();
  };

  // Initial scan; re-scan when React mounts new content.
  scan();
  const mo = new MutationObserver(() => scan());
  mo.observe(document.body, { childList: true, subtree: true });

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
}

// ───────── Pointer gravity ─────────
// Site-wide low-gravity field: every element of substance leans toward the
// cursor by a small amount. The motion is deliberately subtle but layered
// so the page feels alive without ever feeling busy.
//
// Three modes, each with its own personality:
//   • "drift"  — single-translate lean (images, buttons, blocks, eyebrows)
//   • "letter" — text split into per-character spans, each with a tiny
//                cascading delay so the line follows the cursor like a
//                ribbon catching wind. Reserved for headlines + leads.
//   • "rotate" — drift + a few degrees of cursor-tracking yaw (vehicles)
//
// All independent of the scroll/opacity engine. Writes inline transforms
// only, composing with any pre-existing inline transform stashed at enroll.
// Skipped on touch-primary devices and prefers-reduced-motion.
function initPointerGravity() {
  if (typeof window === "undefined") return;
  if (window.__pointerGravityStarted) return;
  window.__pointerGravityStarted = true;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;
  // Mobile / touch devices: the user feedback was that finger-driven
  // gravity didn't feel right and made the page lag during scroll. So we
  // now skip the engine entirely on phone-class viewports + touch-primary
  // devices and let the page render fully static there. Desktop (mouse +
  // hover capable) keeps the field; the toggle in the header still works.
  const isTouch = window.matchMedia("(hover: none), (pointer: coarse)").matches;
  const isNarrow = window.innerWidth < 900;
  if (isTouch || isNarrow) return;

  // Per-mode rule list. First match wins; selector order determines role.
  // Rules target generic HTML structure so ANY new section or component
  // picks up the effect by default, no class whitelist required.
  //
  // Strength is in px (drift/letter) or degrees (rotate yaw). Values are
  // deliberately small — the local falloff already means the element only
  // reacts when the cursor is on it, so we don't need big numbers.
  const RULES = [
    // — letter ribbons: ALL text-carrying elements —
    // Big display/headline-class first, then mid headings, then body copy.
    // Strengths softened slightly across the board (Nov 2026) — the effect
    // was reading too prominently; goal is a subtle pull, not a wave.
    { sel: "h1, h2, .h1, .h2, .h1-display, .subpage-h1",        mode: "letter", strength: 7  },
    { sel: "h3, h4, h5, h6, .title, .news-h, .tl-h, .addr-h, .partner-h",
                                                                 mode: "letter", strength: 5  },
    { sel: ".lead, .sub, .alt-lead, .alt-row-copy, .partner-sub",
                                                                 mode: "letter", strength: 4  },
    { sel: "label, legend, .partner-counter, .partner-note, .partner-error, .field-counter, .form-hint",
                                                                 mode: "letter", strength: 3  },
    { sel: ".eyebrow, .sub-eyebrow, .label, .pill, .alt, .k, .cert-label, .cert-slot, .partners-label, .orbit-instructions",
                                                                 mode: "letter", strength: 4  },
    /* Member detail card (about-page org-tree expansion) — most of these
       elements are <div>s carrying class names that don't match the generic
       heading/paragraph rules above. Pick them up explicitly so every text
       atom in the card still leans on cursor like the rest of the site.
       Strength bumped to 6 so the lean is visible on short strings (timeline
       years, role labels) the way it is on bio paragraphs. */
    { sel: ".mc-role, .mc-title, .mc-loc, .mc-side-h, .mc-tl-year, .mc-tl-title, .mc-tl-org, .mc-tl-place, .mc-edu-school, .mc-edu-degree, .mc-edu-years, .mc-cred",
                                                                 mode: "letter", strength: 6  },
    /* Bio paragraph + tagline inside the member detail card. Without an
       explicit rule these <p> elements fall through to the generic "p"
       rule at strength 2, which produces a barely-perceptible lean — and
       reads as "broken" next to the strength-6 timeline rows in the same
       card. Same strength here so the whole expanded card behaves as one
       coherent text body responding to cursor. */
    { sel: ".mc-tagline, .mc-bio p",                            mode: "letter", strength: 6  },
    { sel: "p, li, dt, dd, blockquote, figcaption, address, .addr", mode: "letter", strength: 2  },
    { sel: ".copy, .more, .v, .num, .stat-num",                 mode: "letter", strength: 3  },

    // — generic spans (footer copyright, inline labels, anything text-y).
    //   Excludes spans the splitter creates itself (pg-word/pg-letter) and
    //   spans that act as decorative chrome (arrows, icons). Lowest tier so
    //   it only catches stragglers that didn't match a more specific rule. —
    { sel: "span:not(.pg-word):not(.pg-letter):not(.arrow):not(.icon):not([aria-hidden=\"true\"])",
                                                                 mode: "letter", strength: 2  },

    // — vehicle renders + hero (drift + tiny yaw) —
    { sel: ".services-hero-rocket",                             mode: "rotate", strength: 9, yaw: 3 },
    { sel: ".alt-row-art img",                                  mode: "rotate", strength: 8, yaw: 2 },

    // — interactive surfaces (whole-element lean) —
    { sel: "a.btn, button.btn",                                 mode: "drift",  strength: 5  },
    /* Org-tree tiles get their own bumped-strength drift rule (strength 8 vs
       the default button strength of 3) BEFORE the generic a/button rule so
       enroll() catches them here first. The default 3px drift on a 280–320px
       tile reads as "nothing happens" — the tiles are big enough relative to
       the falloff radius that the cursor only sees the inner few pixels. A
       strength of 8 gives a confident, visible lean when the cursor is on
       any of the four tiles.
       Pad is dropped to 0 (vs the default 110) so the field is tight to the
       tile — the previous default reach bled across the 20px gap between
       adjacent tiles, so hovering Dragan tugged Mads sympathetically. With
       pad:0, only the tile actually under the cursor reacts. */
    { sel: ".orgnode",                                          mode: "drift",  strength: 8, pad: 0 },
    /* — Location page HUD chips —
       The orbit overlay chrome (zoom rail) sits over the Three.js
       canvas. Without an explicit rule these <div> wrappers don't
       match any text-element selector and feel inert when the
       cursor passes — even though their contents (text inside
       the chips) do lean. Drift the wrapper itself by a small
       amount so the whole chip nudges as a unit. pad:0 keeps the
       field tight to the chip so cursor activity over the globe
       doesn't tug them sympathetically from across the canvas.

       .hud-top is intentionally NOT in this list. It's positioned
       at viewport center via `left: 50%; transform: translateX(-50%)`,
       and a wrapper drift would write to `style.transform` and clobber
       that centering — the chip drifts *off* center on any pointer
       move and never returns. Its inner <span>s already get
       letter-ribbon drift from the generic text rules, so the chip
       reads as alive without needing a wrapper-level lean.

       .orbit-instructions is intentionally NOT in this list either.
       Per feedback, the strip should react like the rest of the
       site's body copy — letters pulling toward the cursor — not
       jiggle as a unit. It's caught by the .orbit-instructions
       letter rule below so splitToLetters runs on its content.

       .stage-title is also NOT in this list — same reason: its
       inner h1 + lead already get text-ribbon drift, and stacking
       a wrapper drift on top would over-emphasize it relative to
       the small HUD chips. */
    { sel: ".hud-right",                                        mode: "drift",  strength: 5, pad: 0 },
    { sel: ".site-footer .partner-slot, .site-footer .footer-brand, .site-footer .social-row a, .site-footer .bottom a, .site-footer .motion-switch",
                                                                 mode: "drift",  strength: 3, pad: 20 },
    { sel: "a, button",                                         mode: "drift",  strength: 3  },
    { sel: "input, textarea, select",                           mode: "drift",  strength: 2  },

    // — imagery + iconography (anywhere on the page) —
    { sel: "img, svg, picture",                                 mode: "drift",  strength: 4  },

    // — small dots / badges / decorative accents —
    { sel: ".dot, .marker, .badge, .guide",                     mode: "drift",  strength: 5  },
  ];

  const items = []; // unified list of animatable units
  const nodeSet = new WeakSet();

  const shouldSkipNode = (node) => {
    if (!node || node.closest("[data-no-gravity]")) return true;
    // Desktop pointer gravity does not need to pre-process the mobile drawer:
    // it is hidden off-canvas on desktop, and the whole engine is disabled on
    // phone-class/touch devices where the drawer is actually used.
    if (node.closest(".mobile-nav-drawer")) return true;
    return false;
  };

  const isNearViewport = (node) => {
    const r = node.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    const margin = Math.max(420, window.innerHeight * 0.55);
    return r.bottom >= -margin && r.top <= window.innerHeight + margin;
  };

  const hasUnsplitText = (el) => {
    const walk = (node) => {
      const kids = Array.from(node.childNodes);
      for (const k of kids) {
        if (k.nodeType === Node.TEXT_NODE) {
          if ((k.textContent || "").trim()) return true;
          continue;
        }
        if (k.nodeType !== Node.ELEMENT_NODE) continue;
        if (k.classList && (k.classList.contains("pg-word") || k.classList.contains("pg-letter"))) continue;
        if (k.hasAttribute && k.hasAttribute("data-no-gravity")) continue;
        if (walk(k)) return true;
      }
      return false;
    };
    return walk(el);
  };

  // Split a text node's content into per-character spans, preserving spaces
  // as text nodes so layout doesn't break. Walks the element's children so
  // inline markup like <em>, <strong>, <a> is preserved — only TEXT nodes
  // get their characters split, and split letters inside an inline element
  // remain inside it (so <em> styling, link underlines, etc. survive).
  const splitToLetters = (el) => {
    // Don't cache empty results — when React mounts a card, the MutationObserver
    // can fire while a child element is still text-empty (between the parent's
    // append and the children's text nodes arriving). If we cached `[]` then,
    // a later re-scan would hit the cache and never enroll the actual letters
    // when the text finally landed. Re-split when we previously found nothing.
    if (el.__pgSplit && el.__pgSplit.length > 0) return el.__pgSplit;
    const spans = [];
    let charIdx = 0;

    const splitTextNode = (textNode, parent) => {
      const text = textNode.textContent || "";
      if (!text) return;
      const frag = document.createDocumentFragment();
      const words = text.split(/(\s+)/);
      for (const w of words) {
        if (w === "") continue;
        if (/^\s+$/.test(w)) {
          frag.appendChild(document.createTextNode(w));
          continue;
        }
        const word = document.createElement("span");
        word.className = "pg-word";
        word.style.display = "inline-block";
        for (const ch of w) {
          const s = document.createElement("span");
          s.className = "pg-letter";
          s.style.display = "inline-block";
          s.style.willChange = "transform";
          s.textContent = ch;
          s.__pgIdx = charIdx++;
          word.appendChild(s);
          spans.push(s);
        }
        frag.appendChild(word);
      }
      parent.replaceChild(frag, textNode);
    };

    const walk = (node) => {
      // Snapshot children before mutating; walk in order.
      const kids = Array.from(node.childNodes);
      for (const k of kids) {
        if (k.nodeType === Node.TEXT_NODE) {
          splitTextNode(k, node);
        } else if (k.nodeType === Node.ELEMENT_NODE) {
          if (k.classList && (k.classList.contains("pg-word") || k.classList.contains("pg-letter"))) continue;
          // Don't descend into elements explicitly opted out of gravity.
          if (k.hasAttribute && k.hasAttribute("data-no-gravity")) continue;
          walk(k);
        }
      }
    };

    walk(el);
    el.__pgSplit = spans;
    return spans;
  };

  const enroll = (node, rule) => {
    if (shouldSkipNode(node)) return;
    if (!isNearViewport(node)) return;
    if (rule.mode === "letter" && node.closest(".site-footer")) return;
    if (rule.mode === "letter" && !hasUnsplitText(node) && node.querySelector?.(".pg-letter")) {
      return;
    }
    /* For letter mode there are several reasons we may need to re-enroll a
       node we've seen before:
       (1) the node was scanned while text was empty (React mid-mount), so
           splitToLetters returned [] and zero items were pushed.
       (2) React reused the SAME <p> DOM node for a different member's
           content (text changed underneath us). Our cached __pgSplit
           array points at letter spans that React has since removed
           from the DOM — so the items[] entries are tied to detached
           nodes, the engine writes transforms nobody can see, and the
           visible new text just sits there. We detect this by checking
           whether the first cached split-span still has the node as
           an ancestor; if not, the cache is stale and we must re-split.
       For drift/rotate the single-item path is fine and stays guarded
       by nodeSet. */
    if (nodeSet.has(node)) {
      if (rule.mode === "letter") {
        const empty = !node.__pgEnrolled || node.__pgEnrolled === 0;
        const stale =
          !empty &&
          (!node.__pgSplit || !node.__pgSplit.length || !node.contains(node.__pgSplit[0]));
        const hasText = hasUnsplitText(node);
        if ((empty || stale) && hasText) {
          // Drop the cached split so splitToLetters rebuilds against the
          // current children, and fall through to push the new letters
          // into items[].
          node.__pgSplit = undefined;
          node.__pgEnrolled = 0;
          // Note: old letter items in items[] now point to detached nodes;
          // they're harmless (the rect.width>0 guard skips them) and we
          // reap them lazily below.
        } else {
          return;
        }
      } else {
        return;
      }
    }
    nodeSet.add(node);

    const lerp = rule.lerp || 0.12;
    const baseT = node.style.transform || "";
    node.__pgBaseTransform = baseT;

    if (rule.mode === "letter") {
      const letters = splitToLetters(node);
      for (const l of letters) {
        items.push({
          node: l, mode: "letter", strength: rule.strength, lerp,
          idx: l.__pgIdx, total: letters.length,
          tx: 0, ty: 0, x: 0, y: 0,
        });
      }
      node.__pgEnrolled = letters.length;
      return;
    }
    node.style.willChange = "transform";
    items.push({
      node, mode: rule.mode, strength: rule.strength, lerp,
      yaw: rule.yaw || 0,
      pad: rule.pad,
      tx: 0, ty: 0, ra: 0, x: 0, y: 0, r: 0,
    });
    node.__pgEnrolled = 1;
  };

  let scanRaf = null;
  let scanning = false;
  let rescanQueued = false;
  let scanErrorCount = 0;

  const runScan = () => {
    scanRaf = null;
    if (scanning) {
      rescanQueued = true;
      return;
    }
    scanning = true;
    const before = items.length;
    try {
      for (const rule of RULES) {
        document.querySelectorAll(rule.sel).forEach((n) => enroll(n, rule));
      }
      scanErrorCount = 0;
    } catch (error) {
      scanErrorCount += 1;
      if (scanErrorCount >= 3) {
        window.__pgEnabled = false;
        try { console.warn("OLM motion paused after repeated scan errors.", error); } catch (_) {}
      } else {
        try { console.warn("OLM motion scan skipped once.", error); } catch (_) {}
      }
    } finally {
      scanning = false;
    }
    /* If new items were just enrolled (a card opened, a section mounted),
       wake the rAF tick so the new letters get an immediate first pass —
       otherwise they stay at transform:"" until the next pointermove,
       which feels like the cursor effect "doesn't apply" to freshly-
       mounted content. We don't change `active`; we just queue one frame.
       The frame will write transforms based on whatever cursor pos we
       last saw, then settle to zero if cursor isn't over anything. */
    if (items.length > before && raf == null) {
      raf = requestAnimationFrame(tick);
    }
    if (rescanQueued && window.__pgEnabled !== false) {
      rescanQueued = false;
      scheduleScan();
    }
  };

  const scheduleScan = () => {
    if (window.__pgEnabled === false) return;
    if (scanning) {
      rescanQueued = true;
      return;
    }
    if (scanRaf == null) scanRaf = requestAnimationFrame(runScan);
  };

  // Cursor as a normalized -1..+1 vector from viewport center.
  let cx = 0, cy = 0;
  let active = false;
  let raf = null;

  const onMove = (e) => {
    if (typeof window !== "undefined" && window.__pgEnabled === false) return;
    const vw = window.innerWidth || 1;
    const vh = window.innerHeight || 1;
    cx = (e.clientX - vw / 2) / (vw / 2);
    cy = (e.clientY - vh / 2) / (vh / 2);
    active = true;
    if (raf == null) raf = requestAnimationFrame(tick);
  };

  // Touch handler removed — mobile is now fully static (per user feedback:
  // finger-driven gravity caused scroll lag and didn't feel right). The
  // engine itself is gated above so this code path is desktop-only.

  const onLeave = () => {
    cx = 0; cy = 0; active = true;
    if (raf == null) raf = requestAnimationFrame(tick);
  };

  const tick = () => {
    raf = null;
    let stillMoving = false;
    const vw = window.innerWidth || 1;
    const vh = window.innerHeight || 1;
    // Cursor position in viewport pixels. When pointer leaves, cx/cy are
    // both 0 (treated as "no force") via the special-case below.
    const cursorX = (cx + 1) * 0.5 * vw;
    const cursorY = (cy + 1) * 0.5 * vh;
    const pointerActive = active || Math.abs(cx) > 0.001 || Math.abs(cy) > 0.001;

    for (let i = items.length - 1; i >= 0; i -= 1) {
      const it = items[i];
      if (!it.node.isConnected) {
        items.splice(i, 1);
        continue;
      }
      // Local field: each element samples its OWN position vs cursor,
      // so only what's near the pointer reacts. Reach scales with element
      // size so big blocks have a wider influence radius than tiny accents.
      const r = it.node.getBoundingClientRect();
      let force = 0; // 0..1 magnitude of the pull
      let dirX = 0, dirY = 0;
      if (pointerActive && r.width > 0 && r.height > 0) {
        const ecx = r.left + r.width / 2;
        const ecy = r.top + r.height / 2;
        const dx = cursorX - ecx;
        const dy = cursorY - ecy;
        const dist = Math.hypot(dx, dy);
        // Reach: half the element's larger dimension, plus a constant pad
        // so the field extends slightly past the element's edge. Letters
        // get a bigger pad relative to their size so the cascade feels
        // smooth as the cursor crosses a heading.
        const baseR = Math.max(r.width, r.height) / 2;
        const pad = it.pad != null ? it.pad : (it.mode === "letter" ? 90 : 110);
        const reach = baseR + pad;
        if (dist < reach) {
          // Smoothstep falloff: full at center, zero at reach.
          const u = 1 - dist / reach;
          force = u * u * (3 - 2 * u);
          if (dist > 0.001) { dirX = dx / dist; dirY = dy / dist; }
        }
      }

      if (it.mode === "letter") {
        // Subtle per-letter wobble so adjacent characters disagree slightly,
        // making the line read as elastic rather than rigid.
        const wobble = 1 + Math.sin(it.idx * 0.9) * 0.18;
        it.tx = dirX * force * it.strength * wobble;
        it.ty = dirY * force * it.strength * 0.65 * wobble;
      } else {
        it.tx = dirX * force * it.strength;
        it.ty = dirY * force * it.strength * 0.7;
        if (it.mode === "rotate") it.ra = dirX * force * it.yaw;
      }

      it.x += (it.tx - it.x) * it.lerp;
      it.y += (it.ty - it.y) * it.lerp;
      if (it.mode === "rotate") it.r += (it.ra - it.r) * it.lerp;
      const settled =
        Math.abs(it.tx - it.x) < 0.05 &&
        Math.abs(it.ty - it.y) < 0.05 &&
        (it.mode !== "rotate" || Math.abs(it.ra - it.r) < 0.01);
      if (!settled) stillMoving = true;
      const base = it.node.__pgBaseTransform || "";
      const rot = it.mode === "rotate" ? ` rotate(${it.r.toFixed(3)}deg)` : "";
      it.node.style.transform = `translate(${it.x.toFixed(2)}px, ${it.y.toFixed(2)}px)${rot} ${base}`;
    }
    if (active || stillMoving) {
      raf = requestAnimationFrame(tick);
      if (!stillMoving && Math.abs(cx) < 0.001 && Math.abs(cy) < 0.001) active = false;
    }
  };

  scheduleScan();
  const mo = new MutationObserver(() => scheduleScan());
  mo.observe(document.body, { childList: true, subtree: true });

  window.addEventListener("scroll", scheduleScan, { passive: true });
  window.addEventListener("resize", scheduleScan, { passive: true });
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerleave", onLeave, { passive: true });
  window.addEventListener("blur", onLeave);

  /* ── Public enable/disable hook ──
     The site exposes a "Motion" toggle (header + footer) so visitors can
     turn the cursor-gravity field off if it bothers them. When disabled
     we wipe every enrolled element's transform back to its base, ignore
     pointermove, and stop scheduling frames until re-enabled. We never
     unbind listeners — flipping back on must be instant. */
  const setEnabled = (on) => {
    if (window.__pgEnabled === on) return;
    window.__pgEnabled = on;
    if (!on) {
      cx = 0; cy = 0; active = false;
      // Reset every enrolled element to its captured base transform so
      // nothing is left visually leaning when the engine is paused.
      for (const it of items) {
        const base = it.node.__pgBaseTransform || "";
        it.tx = it.ty = it.x = it.y = 0;
        if (it.mode === "rotate") { it.ra = 0; it.r = 0; }
        it.node.style.transform = base;
      }
      if (raf != null) { cancelAnimationFrame(raf); raf = null; }
    } else {
      // Wake the loop so it picks up the current cursor position next move.
      if (raf == null) raf = requestAnimationFrame(tick);
    }
    try { window.dispatchEvent(new CustomEvent("olm:motion-changed", { detail: { on } })); } catch (_) {}
  };
  window.__pgEnabled = true;
  window.__pgSetEnabled = setEnabled;

  // Honour persisted preference set before the engine booted.
  try {
    const stored = localStorage.getItem("olm_motion");
    if (stored === "off") setEnabled(false);
  } catch (_) {}
}

function initPageAtmosphere() {
  initCloudReveal();
  initPointerGravity();
  initIdleAssetWarmup();
}

function initIdleAssetWarmup() {
  if (typeof window === "undefined") return;
  if (window.__olmAssetWarmupStarted) return;
  window.__olmAssetWarmupStarted = true;

  const decodeSrc = (src) => {
    if (!src) return;
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    if (img.decode) img.decode().catch(() => {});
  };

  const run = () => {
    decodeSrc("/assets/bg_descent_bottom.png");
    document.querySelectorAll(".site-footer img").forEach((img) => {
      if (img.complete) {
        decodeSrc(img.currentSrc || img.src);
        return;
      }
      if (img.decode) img.decode().catch(() => {});
    });
  };

  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(run, { timeout: 1800 });
  } else {
    window.setTimeout(run, 600);
  }
}

// ───────── Motion toggle ─────────
// Apple-style switch that lets visitors disable the cursor-gravity field
// (the soft pull text/blocks/vehicles get from the cursor) site-wide.
// Default ON; preference is persisted in localStorage("olm_motion") and
// honoured by the gravity engine on every page load.
//
// Variants: "header" (compact icon + tiny label, sits in the top bar) and
// "footer" (slightly more verbose row in the lower chrome). Both write
// the same key, so flipping in one place updates the other live via the
// "olm:motion-changed" event the engine dispatches.
function MotionToggle({ variant = "header" }) {
  const [on, setOn] = useState(true);
  const [explain, setExplain] = useState(false);

  // Hydrate from storage + engine state once mounted (default ON).
  useEffect(() => {
    let initial = true;
    try {
      const stored = localStorage.getItem("olm_motion");
      if (stored === "off") initial = false;
    } catch (_) {}
    setOn(initial);
    // Sync engine in case this component mounted before primitives' boot
    // path read the same value (race-safe — setEnabled is idempotent).
    if (typeof window !== "undefined" && window.__pgSetEnabled) {
      window.__pgSetEnabled(initial);
    }
    const onChange = (e) => setOn(!!(e.detail && e.detail.on));
    window.addEventListener("olm:motion-changed", onChange);
    return () => window.removeEventListener("olm:motion-changed", onChange);
  }, []);

  const toggle = () => {
    const next = !on;
    setOn(next);
    try { localStorage.setItem("olm_motion", next ? "on" : "off"); } catch (_) {}
    if (typeof window !== "undefined" && window.__pgSetEnabled) {
      window.__pgSetEnabled(next);
    }
  };

  return (
    <div className={"motion-toggle motion-toggle-" + variant} data-no-gravity>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={`Cursor-reactive motion ${on ? "on" : "off"}`}
        className={"motion-switch" + (on ? " is-on" : "")}
        onClick={toggle}
        onMouseEnter={() => setExplain(true)}
        onMouseLeave={() => setExplain(false)}
        onFocus={() => setExplain(true)}
        onBlur={() => setExplain(false)}>
        <span className="motion-switch-track" aria-hidden="true">
          <span className="motion-switch-knob" />
        </span>
        <span className="motion-switch-label">Motion</span>
      </button>
      <span className={"motion-tip" + (explain ? " open" : "")} role="tooltip" aria-hidden={!explain}>
        {on
          ? "Subtle cursor reactivity is on. Tap to calm the page."
          : "Page is calm. Tap to bring back the cursor reactivity."}
      </span>
    </div>
  );
}

// ───────── Header with scroll state ─────────
function Header({ routePath = "" }) {
  const [scrolled, setScrolled] = useState(false);
  // Mobile drawer state — only relevant at ≤860px (CSS hides toggle above).
  // Desktop look-and-feel is byte-identical; this state never affects it.
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // Lock body scroll when the mobile drawer is open so the page behind it
  // doesn't scroll under the user's thumb.
  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [menuOpen]);
  // Close the drawer on Escape — basic a11y, no design impact.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => { if (e.key === "Escape") setMenuOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);
  // Resolve href prefix so the same <Header/> works from root, pages/, and pages/<sub>/.
  const path = routePath || (typeof location !== "undefined" ? location.pathname : "");
  const inPages = /\/pages\//.test(path);
  const inPagesDeep = /\/pages\/[^/]+\//.test(path); // e.g. /pages/legal/foo.html
  const upToPages = inPagesDeep ? "../" : "";       // from pages/legal/ → up one to pages/
  const upToRoot = inPagesDeep ? "../../" : (inPages ? "../" : "");
  const pageHref = (file) => inPagesDeep ? `${upToPages}${file}` : (inPages ? file : `pages/${file}`);
  // Home link: use the calculated `upToRoot` directly so we get a valid
  // relative URL — `"../"` from /pages/, `"../../"` from /pages/legal/, and
  // `"#top"` (anchor scroll-to-top) on the root page itself. The earlier
  // form `${upToRoot}/` produced `"..//"`, a malformed double-slash URL that
  // some hosts 404'd on and others silently rewrote — the bug surfaced as
  // "the header logo doesn't go home from the location page."
  const homeHref = inPages ? upToRoot : "#top";
  const nav = [
  { href: pageHref("about.html"), label: "About us", match: /\/about\.html$/ },
  { href: pageHref("services.html"), label: "Services", match: /\/services\.html$/ },
  { href: pageHref("location.html"), label: "Our location", match: /\/location\.html$/ },
  { href: pageHref("roadmap.html"), label: "Roadmap", match: /\/roadmap\.html$/ },
  { href: pageHref("newsroom.html"), label: "Newsroom", match: /\/newsroom\.html$/ },
  { href: pageHref("contact.html"), label: "Contact", match: /\/contact\.html$/ }];

  // Resolve which nav item (if any) corresponds to the page we're currently
  // viewing — so the header can mark it with a persistent underline. The
  // homepage gets a separate, more discreet treatment (see .is-home below):
  // a thin line anchored to the top-left of the brand instead of underlining
  // any one nav link, since "home" isn't in the nav.
  const isHome = !inPages;
  const activeHref = isHome ? null : (nav.find((n) => n.match.test(path)) || {}).href;

  const openPartner = (e) => {
    e.preventDefault();
    setMenuOpen(false);
    window.openPartnerDialog?.();
  };

  return (
    <header className={"site-header site " + (scrolled ? "scrolled" : "") + (menuOpen ? " nav-open" : "") + (isHome ? " is-home" : "")}>
      <a href={homeHref} className={"brand" + (isHome ? " brand-current" : "")} aria-current={isHome ? "page" : undefined}>
        <img src={`${upToRoot}assets/logo_header_white.png`} alt="OLM — Orbital Launch Means" />
      </a>
      <nav>
        {nav.map((n) => <a key={n.href} href={n.href} aria-current={n.href === activeHref ? "page" : undefined}>{n.label}</a>)}
        <MotionToggle variant="header" />
      <a href="#contact" className="btn btn-outline desktop-cta" style={{ marginLeft: 8 }}
        data-partner-trigger
        role="button"
        aria-haspopup="dialog"
        onClick={openPartner}>
          <span>Partner with OLM</span>
        </a>
      </nav>
      {/* Mobile-only motion switch — REMOVED per feedback: page is fully
          static on mobile so the toggle has nothing to control. The
          desktop copy lives in <nav> above. */}
      {/* Mobile menu toggle — only visible at ≤860px via CSS. Three-line icon
          drawn with two pseudo-elements + the button's own border to keep DOM
          minimal and to inherit the same stroke colour as the rest of the
          header chrome. */}
      <button
        type="button"
        className="nav-toggle"
        aria-label={menuOpen ? "Close menu" : "Open menu"}
        aria-expanded={menuOpen}
        aria-controls="mobile-nav-drawer"
        onClick={() => setMenuOpen((v) => !v)}>
        <span className="nav-toggle-icon" data-open={menuOpen} />
      </button>
      {/* Mobile drawer — fixed-position slide-IN panel that mirrors the desktop
          nav as a stacked list. Hidden via CSS at ≥861px (desktop never shows it
          and the menuOpen state never matters there). The drawer carries the
          same atmospheric language as the rest of the site — a soft sky/dawn
          gradient backdrop, animated underline accent under each link as a
          callback to the cursor-gravity field, and a low orbital marker tucked
          in the corner so it never reads as "stock chrome".

          Behaviour: dedicated close button in the top-right + horizontal
          swipe-right gesture (handled below via touchstart/touchmove on the
          drawer itself) so the user can dismiss the panel either way. */}
      <div
        id="mobile-nav-drawer"
        className={"mobile-nav-drawer" + (menuOpen ? " open" : "")}
        role="dialog"
        aria-modal="true"
        aria-label="Site navigation"
        ref={(node) => {
          // Wire up swipe-to-close once per node. Using a ref callback
          // keeps state local to this DOM node and avoids React effects
          // for what's a leaf interaction.
          if (!node || node.__swipeWired) return;
          node.__swipeWired = true;
          let sx = 0, sy = 0, dx = 0, dy = 0, tracking = false;
          node.addEventListener("touchstart", (e) => {
            const t = e.touches[0];
            sx = t.clientX; sy = t.clientY; dx = 0; dy = 0;
            tracking = true;
            node.style.transition = "none";
          }, { passive: true });
          node.addEventListener("touchmove", (e) => {
            if (!tracking) return;
            const t = e.touches[0];
            dx = t.clientX - sx; dy = t.clientY - sy;
            // Only follow horizontal swipes; if the user is scrolling
            // vertically inside the drawer, abandon swipe-tracking and
            // restore the default transition.
            if (Math.abs(dy) > Math.abs(dx) + 8) {
              tracking = false;
              node.style.transition = "";
              node.style.transform = "";
              return;
            }
            if (dx > 0) {
              node.style.transform = `translateX(${dx}px)`;
            }
          }, { passive: true });
          const end = () => {
            if (!tracking) { node.style.transition = ""; return; }
            tracking = false;
            node.style.transition = "";
            node.style.transform = "";
            // Threshold: 80px or 25% of drawer width — whichever smaller.
            const threshold = Math.min(80, node.offsetWidth * 0.25);
            if (dx > threshold) {
              setMenuOpen(false);
            }
          };
          node.addEventListener("touchend",  end, { passive: true });
          node.addEventListener("touchcancel", end, { passive: true });
        }}>
        {/* Close button — sits top-right of the drawer, mirrors the
            hamburger position so the dismiss target is exactly where the
            user already looked. The hamburger itself ALSO toggles
            closed (it stays in the header above the drawer), but feedback
            was that it didn't always feel responsive on phones, so this
            in-drawer dedicated control is the primary close affordance. */}
        <button
          type="button"
          className="mobile-nav-close"
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}>
          <span aria-hidden="true">×</span>
        </button>
        {/* Drawer header — eyebrow only. The decorative coordinate row was
            removed per feedback; navigation labels carry the panel without
            extra chrome. */}
        <div className="mobile-nav-head" aria-hidden="true">
          <span className="mobile-nav-eyebrow">Navigate</span>
        </div>
        <ul className="mobile-nav-list">
          {nav.map((n, i) =>
            <li key={n.href} style={{ "--mn-i": i }}>
              <a href={n.href} onClick={() => setMenuOpen(false)} aria-current={n.href === activeHref ? "page" : undefined}>
                <span className="mn-num">{String(i + 1).padStart(2, "0")}</span>
                <span className="mn-label">{n.label}</span>
                <span className="mn-arrow" aria-hidden="true">→</span>
              </a>
            </li>
          )}
        </ul>
        <a href="#contact" className="btn btn-outline mobile-nav-cta" data-partner-trigger role="button" aria-haspopup="dialog" onClick={openPartner}
        style={{ "--mn-i": nav.length }}>
          <span>Partner with OLM</span>
        </a>
      </div>
      {/* Tap-out scrim — clicking outside the drawer closes it. */}
      {menuOpen && <div className="mobile-nav-scrim" onClick={() => setMenuOpen(false)} aria-hidden="true" />}
    </header>);

}

// ───────── Altitude rail ─────────
function AltitudeRail() {
  const [light, setLight] = useState(false);
  useEffect(() => {
    const onScroll = () => {
      // Turn dark when near the coastal/ground section
      const doc = document.documentElement;
      const frac = (window.scrollY + window.innerHeight * 0.5) / doc.scrollHeight;
      setLight(frac > 0.7);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const marks = [
  { v: "150 KM", n: "SPACE" },
  { v: "80 KM", n: "KÁRMÁN LINE" },
  { v: "50 KM", n: "STRATOSPHERE" },
  { v: "20 KM", n: "TROPOSPHERE" },
  { v: "2 KM", n: "BOUNDARY LAYER" },
  { v: "0", n: "GROUND" }];

  return (
    <aside className={"alt-rail " + (light ? "light" : "")}>
      <div className="line">
        {marks.map((_, i) =>
        <span key={i} className="tick" style={{ top: `${i / (marks.length - 1) * 100}%` }} />
        )}
      </div>
      <div className="marks">
        {marks.map((m) =>
        <div key={m.n} className="mark">
            <div className="v">{m.v}</div>
            <div className="n">{m.n}</div>
          </div>
        )}
      </div>
    </aside>);

}

// ───────── Partner contact dialog ─────────
// Short, branded, anti-spam contact form. On successful submit, saves the
// submission and shows a confirmation (human review / approval required).
//
// Backend wiring:
// - Set FORM_ENDPOINT to a POST URL (Formspree / Basin / your API).
// - As a safety net we ALSO append the submission to localStorage under
//   "olm_partner_submissions" so nothing is ever lost while the backend is
//   being set up. Export them from the browser console with:
//     JSON.parse(localStorage.getItem("olm_partner_submissions"))
//
// Front-end anti-abuse layers (see SECURITY.md for the full picture):
//   1. Honeypot field        — bots auto-fill it, humans never see it
//   2. Time-gate (3s)        — rejects scripted submissions
//   3. Per-browser rate limit — max 3 submissions per 10-minute rolling window
//   4. Payload caps          — every field has an explicit maxLength
//   5. Content gates         — strip HTML tags, reject URLs in name/org,
//                              reject common spam tokens
//   6. Email regex           — RFC-style format check
// These are NOT a substitute for server-side Turnstile + rate limit + WAF.
// They are the prerequisite floor that makes the lazy 95% of bots give up.
const FORM_ENDPOINT = import.meta.env.PUBLIC_OLM_FORM_ENDPOINT || "";
const DIRECT_CONTACT_EMAIL = "contact@launch-olm.com";

// Field length caps (chars). Server-side MUST re-validate these — never trust
// the browser. Anything beyond these caps is almost certainly a payload probe.
const FIELD_CAPS = { name: 80, email: 120, org: 120, role: 80, intent: 600 };

/* Qualification taxonomy — kept small and concrete so the form stays a
   2-minute commitment but each answer carries real triage signal:
   • orgType    — who is the asker (startup vs investor vs press vs research)
   • engagement — what they actually want from OLM (the most useful filter:
                  an investor conversation and a press inquiry need wildly
                  different routing).
   • timeline   — buys urgency context (covers both a deal-window and a
                  range-booking ask in plain language).
   • investorBg — only shown when orgType === "investor"; sharpens routing
                  to the right partner without bloating the form for
                  non-investor visitors. */
const PARTNER_ORG_TYPES = [
  { v: "investor",  label: "Investor / fund" },
  { v: "startup",   label: "Startup / scale-up" },
  { v: "company",   label: "Established company" },
  { v: "research",  label: "Research / academia" },
  { v: "agency",    label: "Government / agency" },
  { v: "press",     label: "Press / media" },
  { v: "other",     label: "Other" },
];
const PARTNER_ENGAGEMENT = [
  { v: "invest",     label: "Investment conversation" },
  { v: "strategic",  label: "Strategic partnership" },
  { v: "range",      label: "Use the range / facilities" },
  { v: "supplier",   label: "Supply / vendor introduction" },
  { v: "research",   label: "Research collaboration" },
  { v: "press",      label: "Press / media request" },
  { v: "explore",    label: "Just exploring" },
];
const PARTNER_TIMELINE = [
  { v: "<3mo",   label: "Active / next 3 months" },
  { v: "3-12mo", label: "Within the year" },
  { v: "12-24mo",label: "12–24 months" },
  { v: "later",  label: "Watching from the sidelines" },
];
/* Investor-only follow-up. Stage focus tells us which partner picks it up
   (pre-seed/seed conversations sit with the founders; growth/strategic
   conversations escalate to the board). Kept to four buckets so it
   stays a single tap. */
const PARTNER_INVESTOR_BG = [
  { v: "preseed",   label: "Pre-seed / seed" },
  { v: "venture",   label: "Series A–C" },
  { v: "growth",    label: "Growth / late-stage" },
  { v: "strategic", label: "Strategic / corporate" },
  { v: "family",    label: "Family office / angel" },
];

// Per-browser submission rate limit. Stored in localStorage so a refresh
// doesn't reset the counter; window is rolling.
const RATE_LIMIT = { max: 3, windowMs: 10 * 60 * 1000, key: "olm_partner_rl" };

// Reject if the user has hammered the form recently. Returns null when ok,
// or a human-readable message describing how long to wait.
function checkRateLimit() {
  try {
    const now = Date.now();
    const raw = JSON.parse(localStorage.getItem(RATE_LIMIT.key) || "[]");
    const recent = raw.filter((t) => now - t < RATE_LIMIT.windowMs);
    if (recent.length >= RATE_LIMIT.max) {
      const wait = Math.ceil((RATE_LIMIT.windowMs - (now - recent[0])) / 60000);
      return `Too many submissions — please try again in about ${wait} minute${wait === 1 ? "" : "s"}.`;
    }
  } catch (_) {/* private mode — fail open */}
  return null;
}
function noteSubmission() {
  try {
    const raw = JSON.parse(localStorage.getItem(RATE_LIMIT.key) || "[]");
    raw.push(Date.now());
    // keep only the last 10 to bound storage
    localStorage.setItem(RATE_LIMIT.key, JSON.stringify(raw.slice(-10)));
  } catch (_) {/* non-fatal */}
}

// Strip HTML / scripty tokens from any free-text input. Defence-in-depth —
// the server should escape on render, but we don't want to be the source
// of XSS-shaped payloads in the first place.
function sanitiseText(s) {
  if (typeof s !== "string") return "";
  return s
    .replace(/<[^>]*>/g, " ")           // strip HTML tags
    .replace(/[\u0000-\u001F\u007F]/g, "") // strip control chars
    .replace(/\s+/g, " ")                // collapse whitespace
    .trim();
}

// Common form-spam markers. Order matters — we check name/org against
// linkish patterns first (highest signal), then full text against tokens.
const URL_RE = /\b(?:https?:\/\/|www\.|[a-z0-9-]+\.(?:com|net|org|ru|cn|xyz|top|info|biz|click|live)\b)/i;
const SPAM_TOKENS = [
  "seo service", "seo services", "buy backlinks", "casino", "viagra",
  "loan offer", "crypto invest", "forex", "binary option", "make $",
  "earn $", "click here", "телеграм", "微信",
];

function looksSpammy({ name, org, intent }) {
  if (URL_RE.test(name) || URL_RE.test(org)) return "Submission rejected.";
  const blob = `${name} ${org} ${intent}`.toLowerCase();
  if (SPAM_TOKENS.some((t) => blob.includes(t))) return "Submission rejected.";
  return null;
}

function getSubmissionContext(surface) {
  if (typeof window === "undefined") return { surface, prototypeMode: !FORM_ENDPOINT };
  const params = new URLSearchParams(window.location.search);
  const utm = {};
  for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) {
    const value = params.get(key);
    if (value) utm[key] = value;
  }
  return {
    surface,
    prototypeMode: !FORM_ENDPOINT,
    page: window.location.pathname,
    url: window.location.href,
    referrer: document.referrer || "",
    utm,
    capturedAt: new Date().toISOString(),
  };
}

async function savePartnerSubmission(payload) {
  // 1) Always persist locally so a submission is never lost.
  try {
    const key = "olm_partner_submissions";
    const prior = JSON.parse(localStorage.getItem(key) || "[]");
    prior.push({ ...payload, ts: new Date().toISOString() });
    localStorage.setItem(key, JSON.stringify(prior));
  } catch (_) {/* quota / private mode — non-fatal */}
  // 2) Fire-and-await the network hook if configured.
  if (FORM_ENDPOINT) {
    try {
      const response = await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        return { local: true, network: "failed", status: response.status };
      }
      return { local: true, network: "sent" };
    } catch (_) {
      return { local: true, network: "failed" };
    }
  }
  return { local: true, network: "skipped" };
}

function ContactDialog({ open, onClose }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [org, setOrg] = useState("");
  const [role, setRole] = useState("");
  const [orgType, setOrgType] = useState("");
  const [engagement, setEngagement] = useState("");
  const [timeline, setTimeline] = useState("");
  const [investorBg, setInvestorBg] = useState("");
  const [intent, setIntent] = useState("");
  const [website, setWebsite] = useState(""); // honeypot — humans won't fill this
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [deliveryState, setDeliveryState] = useState("idle");
  const openedAtRef = useRef(0);

  useEffect(() => {
    if (open) {
      openedAtRef.current = Date.now();
      setName("");setEmail("");setOrg("");setRole("");
      setOrgType("");setEngagement("");setTimeline("");setInvestorBg("");
      setIntent("");setWebsite("");setError("");
      setSubmitting(false);setSubmitted(false);setDeliveryState("idle");
      document.body.style.overflow = "hidden";
      const onKey = (e) => {if (e.key === "Escape") onClose();};
      window.addEventListener("keydown", onKey);
      return () => {document.body.style.overflow = "";window.removeEventListener("keydown", onKey);};
    }
  }, [open, onClose]);

  if (!open) return null;

  const validEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    // ── Anti-abuse gates (defence-in-depth, client side) ──
    // Honeypot — bots fill the hidden `website` field; humans never see it.
    if (website.trim().length > 0) { setError("Submission rejected."); return; }
    // Time gate — submissions inside the first 3s after the dialog opens
    // are almost certainly scripted.
    if (Date.now() - openedAtRef.current < 3000) { setError("Please take a moment to review your details."); return; }
    // Per-browser rate limit — protects the local-storage relay from a
    // single browser hammering submissions.
    const rl = checkRateLimit();
    if (rl) { setError(rl); return; }
    // Field-level validation — required fields are the bare minimum the
    // triage team needs to route. The free-text "context" is now required
    // too — at our stage, the human signal in a sentence or two is the
    // single most useful filter for a triage call.
    if (!name.trim()) { setError("Please enter your name."); return; }
    if (!validEmail(email)) { setError("Please enter a valid email."); return; }
    if (!org.trim()) { setError("Please enter your organisation."); return; }
    if (!role.trim()) { setError("Please enter your role at the organisation."); return; }
    if (!orgType) { setError("Please pick the option that best describes your organisation."); return; }
    if (!engagement) { setError("Please pick what you'd like to explore with OLM."); return; }
    if (!intent.trim() || intent.trim().length < 20) {
      setError("A line or two of context is required — what's the ask, in plain English."); return;
    }
    // Length caps — payload probes try to exceed these to test the relay.
    if (name.length > FIELD_CAPS.name || email.length > FIELD_CAPS.email ||
        org.length > FIELD_CAPS.org   || role.length > FIELD_CAPS.role ||
        intent.length > FIELD_CAPS.intent) {
      setError("Submission too long — please shorten your details."); return;
    }
    // Content gates — strip HTML, then check against link/spam patterns.
    const clean = {
      name:       sanitiseText(name),
      email:      sanitiseText(email),
      org:        sanitiseText(org),
      role:       sanitiseText(role),
      orgType:    orgType, // already from a fixed allow-list
      engagement: engagement,
      timeline:   timeline || "",
      investorBg: orgType === "investor" ? (investorBg || "") : "",
      intent:     sanitiseText(intent),
      context:    getSubmissionContext("partner-dialog"),
      consent:    { reply: true, marketing: false },
    };
    const spam = looksSpammy(clean);
    if (spam) { setError(spam); return; }

    setSubmitting(true);
    noteSubmission();
    const result = await savePartnerSubmission(clean);
    setDeliveryState(result.network);
    setSubmitting(false);
    setSubmitted(true);
  };

  // Resolve paths that work from root, pages/, and pages/<sub>/.
  const path = typeof location !== "undefined" ? location.pathname : "";
  const inPages = /\/pages\//.test(path);
  const inPagesDeep = /\/pages\/[^/]+\//.test(path);
  const upToRoot = inPagesDeep ? "../../" : (inPages ? "../" : "");
  // See note in Header — `${upToRoot}/` produces `"..//"` which is
  // a malformed URL. Use `upToRoot` directly (or `"./"` on the root page).
  const homeHref = upToRoot || "./";
  // Partner dialog uses the overlook "OLM + trajectory" lockup — same mark
  // we use on the footer CTA, so the access request feels branded. Sized up
  // generously (140px) so it reads as a prominent moment, not chrome.
  const logoSrc = `${upToRoot}assets/logo_overlook_white.png`;

  return (
    <div className="partner-scrim" onClick={onClose}>
      <div className="partner-dialog" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="partner-h">
        <button type="button" className="partner-close" onClick={onClose} aria-label="Close">×</button>
          <a className="partner-lockup" href={homeHref} aria-label="OLM — Standardized. Scalable. Operational. (home — scroll to top)"
             onClick={(e) => {
               try {
                 const a = e.currentTarget;
                 const targetPath = new URL(a.href, location.href).pathname;
                 if (targetPath === location.pathname || location.pathname.endsWith("/index.html") || (!inPages && !inPagesDeep)) {
                   e.preventDefault();
                   window.scrollTo({ top: 0, behavior: "smooth" });
                 }
               } catch (_) {}
             }}>
          <img src={logoSrc} alt="OLM" />
        </a>

        {submitted ?
        <div className="partner-confirm">
            <h3 id="partner-h" className="partner-h">
              Cleared for handover.
            </h3>
            <p className="partner-sub">
              Thanks, {name.split(" ")[0] || "there"}. Every access request is reviewed and cleared by our team —
              you'll hear back at <strong>{email}</strong> once we're on the same trajectory.
            </p>
            <p className="partner-sub">
              Prefer a direct line? Write to
              {" "}<a className="link inline-link" href={`mailto:${DIRECT_CONTACT_EMAIL}`}>{DIRECT_CONTACT_EMAIL}</a>.
            </p>
            {deliveryState === "failed" && (
              <p className="partner-sub">
                The request was saved locally in this browser, but the external relay did not confirm receipt.
              </p>
            )}
            <div className="partner-actions" style={{ marginTop: 18 }}>
              <button type="button" className="btn btn-outline" onClick={onClose}>
                <span>Close</span>
              </button>
            </div>
          </div> :

        <>
            <h3 id="partner-h" className="partner-h" style={{ fontSize: "25px" }}>
              Request access to <span className="italic">more of our data.</span>
            </h3>
            <p className="partner-sub">
              This isn't a contact form — it's a short qualification we use to
              route serious enquiries (investors, partners, range users, press)
              to the right OLM lead. Cleared requests receive capability briefs,
              roadmap detail, and a direct line to the team. Two minutes; pick
              what fits, leave the rest.
            </p>
            <form className="partner-form" onSubmit={submit} noValidate>
              <div className="partner-hp" aria-hidden="true">
                <label>Website <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
              </div>

              {/* ── Identity ── */}
              <div className="partner-row">
                <div className="partner-field">
                  <label htmlFor="pf-name">Name</label>
                  <input id="pf-name" type="text" autoComplete="name" maxLength={FIELD_CAPS.name} value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div className="partner-field">
                  <label htmlFor="pf-email">Work email</label>
                  <input id="pf-email" type="email" autoComplete="email" maxLength={FIELD_CAPS.email} value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
              </div>
              <div className="partner-row">
                <div className="partner-field">
                  <label htmlFor="pf-org">Organisation</label>
                  <input id="pf-org" type="text" autoComplete="organization" maxLength={FIELD_CAPS.org} value={org} onChange={(e) => setOrg(e.target.value)} required />
                </div>
                <div className="partner-field">
                  <label htmlFor="pf-role">Your role</label>
                  <input id="pf-role" type="text" autoComplete="organization-title" maxLength={FIELD_CAPS.role}
                    placeholder="e.g. CTO, Test Engineer, Programme Lead"
                    value={role} onChange={(e) => setRole(e.target.value)} required />
                </div>
              </div>

              {/* ── Org type ── (chip radio) */}
              <fieldset className="partner-fieldset">
                <legend>Which best describes your organisation?</legend>
                <div className="partner-chips">
                  {PARTNER_ORG_TYPES.map(o => (
                    <label key={o.v} className={"partner-chip" + (orgType === o.v ? " on" : "")}>
                      <input type="radio" name="orgType" value={o.v}
                        checked={orgType === o.v}
                        onChange={() => setOrgType(o.v)} />
                      <span>{o.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {/* ── Engagement type ── */}
              <fieldset className="partner-fieldset">
                <legend>What would you like to explore with OLM?</legend>
                <div className="partner-chips">
                  {PARTNER_ENGAGEMENT.map(o => (
                    <label key={o.v} className={"partner-chip" + (engagement === o.v ? " on" : "")}>
                      <input type="radio" name="engagement" value={o.v}
                        checked={engagement === o.v}
                        onChange={() => setEngagement(o.v)} />
                      <span>{o.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {/* ── Optional sharpening signals ── */}
              <fieldset className="partner-fieldset">
                <legend>Timeline <span className="opt">(optional)</span></legend>
                <div className="partner-chips">
                  {PARTNER_TIMELINE.map(o => (
                    <label key={o.v} className={"partner-chip" + (timeline === o.v ? " on" : "")}>
                      <input type="radio" name="timeline" value={o.v}
                        checked={timeline === o.v}
                        onChange={() => setTimeline(timeline === o.v ? "" : o.v)} />
                      <span>{o.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {/* Investor-only follow-up. Renders inline when the user
                  picks "Investor / fund" so the routing partner knows
                  which conversation this is — without bloating the form
                  for non-investor visitors. */}
              {orgType === "investor" && (
                <fieldset className="partner-fieldset">
                  <legend>Where do you typically invest? <span className="opt">(optional)</span></legend>
                  <div className="partner-chips">
                    {PARTNER_INVESTOR_BG.map(o => (
                      <label key={o.v} className={"partner-chip" + (investorBg === o.v ? " on" : "")}>
                        <input type="radio" name="investorBg" value={o.v}
                          checked={investorBg === o.v}
                          onChange={() => setInvestorBg(investorBg === o.v ? "" : o.v)} />
                        <span>{o.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              <div className="partner-field">
                <label htmlFor="pf-intent">Tell us a little more</label>
                <textarea id="pf-intent" rows={4} maxLength={FIELD_CAPS.intent} required
                  placeholder={
                    orgType === "investor"
                      ? "Fund focus, ticket size, what drew you to OLM, any relevant portfolio."
                      : orgType === "press"
                      ? "Outlet, angle, deadline, and what specifically you're hoping to cover."
                      : "What you're working on, why OLM, and what a good first conversation looks like."
                  }
                  value={intent} onChange={(e) => setIntent(e.target.value)} />
                <div className="partner-counter" aria-hidden="true">
                  {intent.trim().length < 20
                    ? `A sentence or two — ${Math.max(0, 20 - intent.trim().length)} characters to go.`
                    : `${intent.length} / ${FIELD_CAPS.intent}`}
                </div>
              </div>

              {error && <div className="partner-error">{error}</div>}
              <div className="partner-actions">
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  <span>{submitting ? "Sending…" : "Request access"}</span>
                  <span className="arrow">→</span>
                </button>
                <a className="btn btn-outline" href={`mailto:${DIRECT_CONTACT_EMAIL}`}>
                  <span>Email us directly</span>
                </a>
              </div>
              <p className="partner-note">
                {FORM_ENDPOINT ? "Encrypted in transit" : "Prototype mode: saved locally until the endpoint is connected"} · reviewed by humans · never used for marketing. Your details route this request only.
              </p>
            </form>
          </>
        }
      </div>
    </div>);

}

// Global partner-dialog controller — lets any CTA (in any component file) open
// the dialog by calling `window.openPartnerDialog()`. Mount <PartnerDialogHost/>
// once at the app root.
function PartnerDialogHost() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const openDialog = () => setOpen(true);
    const onClick = (event) => {
      const trigger = event.target.closest?.("[data-partner-trigger]");
      if (!trigger) return;
      event.preventDefault();
      openDialog();
    };
    window.openPartnerDialog = openDialog;
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      delete window.openPartnerDialog;
    };
  }, []);
  return <ContactDialog open={open} onClose={() => setOpen(false)} />;
}

if (typeof window !== "undefined") {
  Object.assign(window, { Em, Label, Button, Reveal, Header, MotionToggle, AltitudeRail, ContactDialog, PartnerDialogHost });
}

export { Em, Label, Button, Reveal, Header, MotionToggle, AltitudeRail, ContactDialog, PartnerDialogHost, getSubmissionContext, initPageAtmosphere };
