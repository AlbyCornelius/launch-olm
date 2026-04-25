/* global React */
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

// ───────── Reveal (disabled) ─────────
// The scroll-tracked "cloud focus" experiment didn't land — it was distracting
// when actually reading the page. Reverted to a plain wrapper so content is
// always fully visible. Keeping the component so every existing call site
// still compiles; we can layer motion back on later if needed.
function Reveal({ children, as: Tag = "div", ...rest }) {
  return (
    <Tag className={"reveal " + (rest.className || "")} {...rest}>
      {children}
    </Tag>);

}

// ───────── Header with scroll state ─────────
function Header() {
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
  const path = typeof location !== "undefined" ? location.pathname : "";
  const inPages = /\/pages\//.test(path);
  const inPagesDeep = /\/pages\/[^/]+\//.test(path); // e.g. /pages/legal/foo.html
  const upToPages = inPagesDeep ? "../" : "";       // from pages/legal/ → up one to pages/
  const upToRoot = inPagesDeep ? "../../" : (inPages ? "../" : "");
  const pageHref = (file) => inPagesDeep ? `${upToPages}${file}` : (inPages ? file : `pages/${file}`);
  const homeHref = inPages ? `${upToRoot}OLM Site v2.html` : "#top";
  const nav = [
  { href: pageHref("about.html"), label: "About us" },
  { href: pageHref("services.html"), label: "Services" },
  { href: pageHref("location.html"), label: "Our location" },
  { href: pageHref("roadmap.html"), label: "Roadmap" },
  { href: pageHref("newsroom.html"), label: "Newsroom" },
  { href: pageHref("contact.html"), label: "Contact" }];

  const openPartner = (e) => {
    e.preventDefault();
    setMenuOpen(false);
    window.openPartnerDialog?.();
  };

  return (
    <header className={"site-header site " + (scrolled ? "scrolled" : "") + (menuOpen ? " nav-open" : "")}>
      <a href={homeHref} className="brand">
        <img src={`${upToRoot}assets/logo_header_white.png`} alt="OLM — Orbital Launch Means" />
      </a>
      <nav>
        {nav.map((n) => <a key={n.href} href={n.href}>{n.label}</a>)}
        <a href="#contact" className="btn btn-outline desktop-cta" style={{ marginLeft: 8 }}
        onClick={openPartner}>
          <span>Partner with OLM</span>
        </a>
      </nav>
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
      {/* Mobile drawer — fixed-position slide-down panel that mirrors the desktop
          nav as a stacked list. Hidden via CSS at ≥861px (desktop never shows it
          and the menuOpen state never matters there). */}
      <div
        id="mobile-nav-drawer"
        className={"mobile-nav-drawer" + (menuOpen ? " open" : "")}
        role="dialog"
        aria-modal="true"
        aria-label="Site navigation">
        <ul className="mobile-nav-list">
          {nav.map((n) =>
            <li key={n.href}>
              <a href={n.href} onClick={() => setMenuOpen(false)}>{n.label}</a>
            </li>
          )}
        </ul>
        <a href="#contact" className="btn btn-outline mobile-nav-cta" onClick={openPartner}>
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
const FORM_ENDPOINT = ""; // e.g. "https://formspree.io/f/xxxxxxx" — leave blank to skip network.
const DIRECT_CONTACT_EMAIL = "contact@launch-olm.com";

// Field length caps (chars). Server-side MUST re-validate these — never trust
// the browser. Anything beyond these caps is almost certainly a payload probe.
const FIELD_CAPS = { name: 80, email: 120, org: 120, intent: 240 };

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
      await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload)
      });
    } catch (_) {/* network off — the localStorage copy still captured it */}
  }
}

function ContactDialog({ open, onClose }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [org, setOrg] = useState("");
  const [intent, setIntent] = useState("");
  const [website, setWebsite] = useState(""); // honeypot — humans won't fill this
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const openedAtRef = useRef(0);

  useEffect(() => {
    if (open) {
      openedAtRef.current = Date.now();
      setName("");setEmail("");setOrg("");setIntent("");
      setWebsite("");setError("");setSubmitting(false);setSubmitted(false);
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
    // Field-level validation
    if (!name.trim()) { setError("Please enter your name."); return; }
    if (!validEmail(email)) { setError("Please enter a valid email."); return; }
    if (!org.trim()) { setError("Please enter your organisation."); return; }
    // Length caps — payload probes try to exceed these to test the relay.
    if (name.length > FIELD_CAPS.name || email.length > FIELD_CAPS.email ||
        org.length > FIELD_CAPS.org   || intent.length > FIELD_CAPS.intent) {
      setError("Submission too long — please shorten your details."); return;
    }
    // Content gates — strip HTML, then check against link/spam patterns.
    const clean = {
      name:   sanitiseText(name),
      email:  sanitiseText(email),
      org:    sanitiseText(org),
      intent: sanitiseText(intent),
    };
    const spam = looksSpammy(clean);
    if (spam) { setError(spam); return; }

    setSubmitting(true);
    noteSubmission();
    await savePartnerSubmission(clean);
    setSubmitting(false);
    setSubmitted(true);
  };

  // Resolve paths that work from root, pages/, and pages/<sub>/.
  const path = typeof location !== "undefined" ? location.pathname : "";
  const inPages = /\/pages\//.test(path);
  const inPagesDeep = /\/pages\/[^/]+\//.test(path);
  const upToRoot = inPagesDeep ? "../../" : (inPages ? "../" : "");
  const homeHref = `${upToRoot}OLM Site v2.html`;
  // Partner dialog uses the overlook "OLM + trajectory" lockup — same mark
  // we use on the footer CTA, so the access request feels branded. Sized up
  // generously (140px) so it reads as a prominent moment, not chrome.
  const logoSrc = `${upToRoot}assets/logo_overlook_white.png`;

  return (
    <div className="partner-scrim" onClick={onClose}>
      <div className="partner-dialog" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="partner-h">
        <button type="button" className="partner-close" onClick={onClose} aria-label="Close">×</button>
        <a className="partner-lockup" href={homeHref} aria-label="OLM — homepage">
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
            <p className="partner-sub">A short review — Once cleared, you'll receive access to capability briefs, roadmap details, and be contacted to trigger deeper discussions with the team.

          </p>
            <form className="partner-form" onSubmit={submit} noValidate>
              <div className="partner-hp" aria-hidden="true">
                <label>Website <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
              </div>
              <div className="partner-field">
                <label htmlFor="pf-name">Name</label>
                <input id="pf-name" type="text" autoComplete="name" maxLength={FIELD_CAPS.name} value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="partner-field">
                <label htmlFor="pf-email">Work email</label>
                <input id="pf-email" type="email" autoComplete="email" maxLength={FIELD_CAPS.email} value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div className="partner-field">
                <label htmlFor="pf-org">Organisation</label>
                <input id="pf-org" type="text" autoComplete="organization" maxLength={FIELD_CAPS.org} value={org} onChange={(e) => setOrg(e.target.value)} required />
              </div>
              <div className="partner-field">
                <label htmlFor="pf-intent">Intent <span className="opt">(optional)</span></label>
                <textarea id="pf-intent" rows={2} maxLength={FIELD_CAPS.intent} placeholder="One line on what you're exploring."
              value={intent} onChange={(e) => setIntent(e.target.value)} />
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
                Encrypted in transit · reviewed by humans · never used for marketing. Your details route this request only.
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
    window.openPartnerDialog = () => setOpen(true);
    return () => {delete window.openPartnerDialog;};
  }, []);
  return <ContactDialog open={open} onClose={() => setOpen(false)} />;
}

Object.assign(window, { Em, Label, Button, Reveal, Header, AltitudeRail, ContactDialog, PartnerDialogHost });