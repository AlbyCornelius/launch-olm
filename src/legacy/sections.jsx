import React from "react";
import { Em, Reveal, MotionToggle } from "./primitives.jsx";
import { SardiniaGateway } from "./globe.jsx";

// ───────── Hero ─────────
function Hero() {
  return (
    <section id="top" className="hero" data-screen-label="01 Standardized. Scalable. Operational.">
      {/* Clean satellite lights — rendered as CSS/JSX, the PNG asset has baked-in text */}
      <div className="sat-field" aria-hidden="true">
        {[
        { top: "14%", left: "8%", d: "0s", r: true },
        { top: "22%", left: "32%", d: "1.4s" },
        { top: "11%", left: "54%", d: "0.6s" },
        { top: "26%", left: "72%", d: "2.1s", r: true },
        { top: "18%", left: "88%", d: "1.1s" },
        { top: "36%", left: "18%", d: "0.3s" },
        { top: "42%", left: "48%", d: "1.8s" },
        { top: "32%", left: "78%", d: "0.9s" },
        { top: "48%", left: "12%", d: "2.5s" },
        { top: "54%", left: "66%", d: "1.6s" }].
        map((s, i) =>
        <span key={i}
        className={"sat " + (s.r ? "red" : "")}
        style={{ top: s.top, left: s.left, animationDelay: s.d }} />
        )}
      </div>

      <div className="container" style={{ position: "relative" }}>
        <h1 className="h1-display">
          Standardized.<br />
          Scalable.<br />
          <Em>Operational.</Em>
        </h1>

        <p className="sub">
          OLM operates the ground infrastructure behind Europe's first continental, test and
          suborbital launch complex — a regulatory operator and central platform for access to
          space, with authorisation in hand for first campaigns and a pragmatic path toward
          orbital flight on European soil.
        </p>

        <div className="cta-row">
          <a href="pages/services.html" className="btn btn-primary">
            <span>See what we're up to</span><span className="arrow">→</span>
          </a>
          <a href="#contact" className="btn btn-outline" data-partner-trigger role="button" aria-haspopup="dialog"
          onClick={(e) => {e.preventDefault();window.openPartnerDialog?.();}}>
            <span>Partner with OLM</span>
          </a>
        </div>
      </div>
    </section>);

}

// ───────── What we build ─────────
function WhatWeBuild() {
  const services = [
  { n: "01", icon: "icon_launch_infrastructure", title: "Regulatory Services",
    copy: "OLM operates as a sandbox partner under Italian aerospace authorisation — working with national and EU bodies to license each campaign and keep European chain-of-custody intact end to end." },
  { n: "02", icon: "icon_launch_operations", title: "Launch Operations",
    copy: "Mission support, range coordination, site readiness, and campaign execution — run against published Range Safety procedures, starting at single-pad cadence and growing with our partners' programs." },
  { n: "03", icon: "icon_propulsion_testing", title: "Propulsion & Testing",
    copy: "Hot-fire, qualification, and stage-level campaigns operated on site with our institutional partners and to flight-grade telemetry standards." },
  { n: "04", icon: "icon_payload_services", title: "Payload Testing Services",
    copy: "ISO 8 cleanroom integration, climate-controlled, with a 30-day delivery window, horizontal mate, and a dedicated mission manager from arrival to fairing." }];

  return (
    <section id="services" className="band" data-screen-label="02 What We Build">
      <div className="container">
        <Reveal className="two-col">
          <h2 className="h2">Infrastructure for<br />launch operations.</h2>
          <p className="lead">
            The physical, technical, and operational backbone behind Europe's continental launch complex — supporting launcher, defence, payload, and research programs on a single licensed surface.
          </p>
        </Reveal>
        <Reveal className="services">
          {services.map((s) =>
          <div className="service" key={s.n}>
              {/* Icon PNGs not yet shipped — numeric badge below reads clean on its own */}
              <div className="num">{s.n} / 04</div>
              <div className="title">{s.title}</div>
              <p className="copy">{s.copy}</p>
            </div>
          )}
        </Reveal>
        <Reveal className="certifications-row">
          <span className="cert-label">Certifications on site</span>
          <div className="cert-slots">
            <div className="cert-slot">ENAC</div>
            <div className="cert-slot">EASA</div>
            <div className="cert-slot">ISO 9001</div>
            <div className="cert-slot">ISO 14001</div>
            <div className="cert-slot">AS9100</div>
          </div>
        </Reveal>
      </div>
    </section>);

}

// ───────── Applications ─────────
function Applications() {
  const rows = [
  { alt: "≈ 100 KM", title: "Suborbital Flight", copy: "Test and validate next-generation vehicles, flight profiles, and mission architectures.", img: "vehicle_suborbital", h: 48 },
  { alt: "≈ 20 KM", title: "Military Drones", copy: "Support endurance, systems, and mission testing for advanced unmanned platforms.", img: "vehicle_military_drone", h: 38 },
  { alt: "≈ 15 KM", title: "Fighter-Class Aircraft", copy: "Enable advanced flight testing, systems validation, and operational exercises.", img: "vehicle_fighter", h: 46 },
  { alt: "≈ 10 KM", title: "Commercial Aviation", copy: "Support airspace integration, connectivity testing, and future aviation operations.", img: "vehicle_commercial", h: 40 },
  { alt: "< 1 KM", title: "Small Drones", copy: "Provide reliable low-altitude testing and operational readiness environments.", img: "vehicle_small_drone", h: 32 }];

  return (
    <section id="applications" className="band" data-screen-label="03 Applications">
      <div className="container">
        <Reveal className="two-col">
          <h2 className="h2">Applications<br />we support.</h2>
          <p className="lead">
            From suborbital systems to unmanned aerial platforms, high-performance aircraft, commercial
            aviation, and small drones, OLM sites are designed to support aerospace and defence testing
            at multiple operational scales.
          </p>
        </Reveal>
        <Reveal className="apps">
          {rows.map((r) =>
          <div className="app-row" key={r.title}>
              <div>
                <div className="alt">{r.alt}</div>
                <div className="title">{r.title}</div>
                <div className="copy">{r.copy}</div>
              </div>
              <div className="guide" />
              {/* Vehicle imagery not yet shipped — row reads on its own */}
            </div>
          )}
        </Reveal>
      </div>
    </section>);

}

// ───────── Sardinia — pale coastal text band (no image) ─────────
function Sardinia() {
  return (
    <section id="about" className="sardinia" data-screen-label="07 Sardinia">
      <div className="container" style={{ position: "relative" }}>
        <Reveal className="two-col" style={{ alignItems: "start" }}>
          <div className="sardinia-left">
            <h2 className="h2">
              Sardinia.<br />Our launch <Em>gateway.</Em>
            </h2>
            <div className="sardinia-coords">
              <div className="coord-row">
                <span className="k">Latitude</span>
                <span className="v">39.2238° N</span>
              </div>
              <div className="coord-row">
                <span className="k">Longitude</span>
                <span className="v">9.1217° E</span>
              </div>
              <div className="coord-row">
                <span className="k">Timezone</span>
                <span className="v">CET / UTC+1</span>
              </div>
              <div className="coord-row">
                <span className="k">Sea corridor</span>
                <span className="v">Tyrrhenian · </span>
              </div>
            </div>
          </div>
          <div className="copy-col">
            <p className="lead">
              An obvious location for an obvious need. The Sardinian footprint sits inside an
              existing restricted airspace and maritime envelope, with industrial proximity to
              the European aerospace ecosystem — the natural place for defence, aerospace,
              aviation, and drone programs to come and iterate the technologies of tomorrow.
            </p>
            {/* Interactive wireframe globe — replaces the old Position / Corridor
                / Proximity stat cards. The cycling caption beneath the globe
                carries the same three facts in text, one at a time, in sync
                with what the globe foregrounds. Defined in assets/globe.jsx. */}
            <div style={{ marginTop: 28 }}>
              <SardiniaGateway />
            </div>
          </div>
        </Reveal>
      </div>
    </section>);

}

// ───────── Strategic Rationale ─────────
function ValueStrip() {
  const values = [
  { icon: "icon_sovereign_access", title: "Sovereign Access for Europe", copy: "Independent, licensed access to space under a European regulatory framework." },
  { icon: "icon_built_for_frequency", title: "Built for Frequency", copy: "Pragmatic single-pad cadence first — small campaigns, then bigger ones, with the second pad and faster recycle on the roadmap." },
  { icon: "icon_safety_reliability", title: "Safety & Reliability", copy: "Operational discipline, published Range Safety procedures, and site control as a first principle." },
  { icon: "icon_strategic_advantage", title: "Strategic Advantage", copy: "Mediterranean positioning with eastward trajectories cleared today for short suborbital tests — westward and broader corridors arrive as cadence and commerciability prove out." }];

  return (
    <section className="band-narrow" data-screen-label="05 Strategic Rationale">
      <div className="container">
        <Reveal style={{ marginBottom: 40 }}>
          <h2 className="h2" style={{ maxWidth: "22ch" }}>
            Strategic rationale.
          </h2>
        </Reveal>
        <Reveal className="values">
          {values.map((v) =>
          <div className="value" key={v.title}>
              {/* Value icon PNGs not yet shipped */}
              <div className="title">{v.title}</div>
              <p className="copy">{v.copy}</p>
            </div>
          )}
        </Reveal>
      </div>
    </section>);

}

// ───────── Roadmap ─────────
// Mirrors the dedicated /roadmap page: the one-year DEMO phase, then the
// EU-Space Law envelope. We reuse the same .rm-* classes the subpage uses so
// both surfaces stay visually identical — the only difference is the homepage
// omits the click-to-expand detail panel (not enough room / not the job of a
// teaser) and adds a "Full roadmap" link at the end.
function Roadmap() {
  const milestones = [
  { n: "01", year: "2025", position: 22,
    title: "Commercial static tests", sub: "First commercial launch",
    partner: "Elara Aerospace", role: "Starlight-1 demonstrator" },
  { n: "02", year: "2026", position: 52,
    title: "Static firing · PISQ", sub: "Qualification block",
    partner: "DASS", role: "Institutional range partner" },
  { n: "03", year: "2029", position: 88,
    title: "EU-Space Law", sub: "East & West trajectories",
    partner: "European airspace", role: "Multi-state corridor",
    accent: true }];


  return (
    <section id="roadmap" className="band roadmap" data-screen-label="06 Roadmap">
      <div className="container">
        {/* Head — title + lead (OLM mark/role block removed per feedback: it
                                  read as chrome, not information, and the /about page already
                                  attributes OLM's role). */}
        <div className="rm-head-grid" style={{ marginBottom: 20 }}>
          <Reveal className="rm-head-text">
            <h2 className="h2" style={{ maxWidth: "18ch" }}>
              A one-year <Em>DEMO phase,</Em> then a standing European envelope.
            </h2>
            <p className="lead" style={{ maxWidth: "58ch", marginTop: 18 }}>
              A coordinated sequence — stimulate commercial entities, trigger national strategies,
              foster technical ecosystems, and move toward an agile, modular commercial spaceport.
            </p>
          </Reveal>
        </div>

        {/* Horizontal timeline — same markup as the subpage, minus the
                                  interactive button wrapper (homepage is a static summary). */}
        <Reveal className="rm-timeline rm-timeline-static" role="list" aria-label="Roadmap milestones">
          <div className="rm-rail" aria-hidden="true">
            {/* Rail endpoints used to carry "2025" / "2029" labels, but they sat
                at 0% / 100% of the rail while the nodes themselves are at 22% /
                88% with matching year labels — so the rail endpoints read as
                orphaned, misaligned duplicates. Removed: each node now owns its
                own year. */}
            <div className="rm-rail-line">
              <div className="rm-rail-accent" />
              {[10, 30, 40, 60, 70, 80].map((p) =>
              <span key={p} className="rm-rail-tick" style={{ left: `${p}%` }} />
              )}
            </div>
          </div>
          <div className="rm-nodes">
            {milestones.map((m) =>
            <div key={m.n} role="listitem"
            className={"rm-node is-open" + (m.accent ? " is-accent" : "")}
            style={{ left: `${m.position}%` }}>
                <span className="rm-node-dot"><span className="rm-node-n">{m.n}</span></span>
                <span className="rm-node-meta rm-node-meta-top">
                  <span className="rm-node-year">{m.year}</span>
                  <span className="rm-node-title">{m.title}</span>
                  <span className="rm-node-sub">{m.sub}</span>
                </span>
                <span className="rm-node-meta rm-node-meta-bot">
                  <span className="rm-node-partner">{m.partner}</span>
                  <span className="rm-node-role">{m.role}</span>
                </span>
              </div>
            )}
          </div>
        </Reveal>
      </div>
    </section>);

}

// ───────── Investor Thesis ─────────
function Thesis() {
  return (
    <section className="band thesis" data-screen-label="07 Investor Thesis">
      <div className="container">
        <Reveal style={{ marginBottom: 32 }}>
          <h2 className="h2"
              style={{ maxWidth: "none", textAlign: "left", margin: 0,
                       whiteSpace: "nowrap", fontSize: "clamp(20px, 2.2vw, 34px)",
                       letterSpacing: "-0.01em" }}>
            A platform business for Europe's next aerospace decade.
          </h2>
        </Reveal>
        <Reveal className="frame">
          <div className="left">
            <p>
              OLM is not a rocket manufacturer. It is an infrastructure operator — developing,
              financing, building, and operating the ground layer that enables launchers, defence
              systems, aviation platforms, and research missions to move from concept to flight.
            </p>
            <p>
              Europe does not only need new rockets. It needs the ground systems, safety
              architecture, operating procedures, and launch environments that allow those
              rockets — and the aerospace systems around them — to fly reliably.
            </p>
            <p style={{ color: "#fff" }}>
              OLM exists to build that regulatory & infrastructure <Em>layer.</Em>
            </p>
          </div>
          <div className="right">
            <div className="k">Category</div>
            <div className="v">Launch & aerospace infrastructure operator</div>
            <hr />
            <div className="k">Geography</div>
            <div className="v">Mediterranean, Spaceport Sardinia operating concept</div>
            <hr />
            <div className="k">Services</div>
            <div className="v">Regulations · Propulsion & testing · Payload · Range & safety</div>
            <hr />
            <div className="k">Stage</div>
            <div className="v">Site validation · operations underway</div>
          </div>
        </Reveal>
      </div>
    </section>);

}

// ───────── Footer CTA — full-bleed Sardinian overlook ─────────
function FooterCTA() {
  return (
    <section id="contact" className="overlook" data-screen-label="08 Overlook">
      <div className="overlook-inner">
        <Reveal>
          {/* Overlook lockup removed — feedback was the OLM mark here is
              redundant with the header lockup and footer mark already on
              page. Heading + body now carry the section on their own. */}
          <h2 className="overlook-h" style={{ fontSize: "70.008px" }}>
            Making Europe multiplanetary. <Em>Together.</Em>
          </h2>
          <p className="overlook-p">
            Partner with OLM to build Europe's first continental, test and suborbital launch complex — and the regulatory path toward orbital flight beyond it.
          </p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <a href="mailto:contact@launch-olm.com" className="btn btn-primary" data-partner-trigger role="button" aria-haspopup="dialog"
            onClick={(e) => { e.preventDefault(); window.openPartnerDialog?.(); }}>
              <span>Partner with OLM</span><span className="arrow">→</span>
            </a>
            <a href="pages/contact.html" className="btn btn-outline"><span>Contact</span></a>
          </div>
        </Reveal>
      </div>
    </section>);

}

function SiteFooter({ routePath = "" }) {
  // Placeholder partner slots — replace src with real logo paths when provided.
  // Keep names short; pass null for a plain placeholder box.
  const path = routePath || (typeof location !== "undefined" ? location.pathname : "");
  const inPages = /\/pages\//.test(path);
  const inPagesDeep = /\/pages\/[^/]+\//.test(path);
  const upToPages = inPagesDeep ? "../" : "";
  const upToRoot = inPagesDeep ? "../../" : (inPages ? "../" : "");
  const pageHref = (file) => inPagesDeep ? `${upToPages}${file}` : (inPages ? file : `pages/${file}`);
  const legalHref = (file) => inPagesDeep ? file : (inPages ? `legal/${file}` : `pages/legal/${file}`);
  const iconPath = (file) => `${upToRoot}assets/${file}`;
  // See Header in primitives.jsx — `${upToRoot}/` produces `"..//"` (malformed
  // double-slash URL). Use `upToRoot` itself or `"./"` on the root page.
  const homeHref = upToRoot || "./";
  const partners = [
  { name: "Elara Aerospace", logo: iconPath("partner_extra.png"), href: "https://www.elara-aerospace.com/", small: true },
  { name: "DASS", logo: iconPath("partner_dass.jpg"), href: "https://www.dassardegna.eu/en/", nofilter: true },
  { name: "TUM Venture Labs", logo: iconPath("partner_tum.png"), href: "https://www.tum-venture-labs.de/", wordmark: true }];

  return (
    <footer className="site-footer site">
      <div className="container">
        <div className="partners">
          <span className="partners-label">Currently working closely with</span>
          <div className="partners-row">
            {partners.map((p, i) => {
              const imgClass = [
                p.nofilter && "nofilter",
                p.small && "small",
                p.medium && "medium",
                p.large && "large",
                p.wordmark && "wordmark"
              ].filter(Boolean).join(" ");
              const inner = p.logo ?
                <img src={p.logo} alt={p.name} className={imgClass} /> :
                <span>{p.name}</span>;
              return p.href ?
                <a key={i} href={p.href} className="partner-slot" title={p.name}
                   target="_blank" rel="noopener noreferrer">{inner}</a> :
                <div key={i} className="partner-slot" title={p.name}>{inner}</div>;
            })}
          </div>
        </div>
        <div className="top">
          <div>
            <h5>Company</h5>
            <ul>
              <li><a className="link" href={pageHref("about.html")}>About us</a></li>
              <li><a className="link" href={pageHref("services.html")}>Services</a></li>
              <li><a className="link" href={pageHref("location.html")}>Our location</a></li>
              <li><a className="link" href={pageHref("roadmap.html")}>Roadmap</a></li>
            </ul>
          </div>
          <div>
            <h5>Resources</h5>
            <ul>
              <li><a className="link" href={pageHref("newsroom.html")}>Newsroom</a></li>
              <li><a className="link" href={pageHref("contact.html")}>Contact</a></li>
              {/* Press kit — emails the press contact instead of serving a
                  PDF. The brand has no consolidated press-kit PDF yet; rather
                  than ship a broken `download` link to /assets/OLM-Press-Kit.pdf
                  (which doesn't exist), we route journalists to the press
                  inbox so requests land with a human and we can send the
                  current materials. Swap to a direct PDF download when the
                  kit is finalised. */}
              <li>
                <a className="link"
                   href="mailto:communication@launch-olm.com?subject=Press%20kit%20request"
                   rel="noopener">Press kit</a>
              </li>
            </ul>
          </div>
          <div>
            <h5>Follow</h5>
            {/* Social row — Instagram / YouTube / X (Twitter) / LinkedIn /
                Crunchbase. Icons are inline SVG monochromes so they inherit
                footer color and stay crisp at any density without extra
                asset files. Hrefs are placeholder targets — swap to real
                profile URLs when channels go live. */}
            <ul className="social-row" role="list">
              <li>
                <a href="https://www.instagram.com/olm_launch/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.6" cy="6.4" r="0.9" fill="currentColor" stroke="none" />
                  </svg>
                </a>
              </li>
              <li>
                <a href="https://www.youtube.com/@launch-OLM" target="_blank" rel="noopener noreferrer" aria-label="YouTube">
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="2.5" y="5.5" width="19" height="13" rx="3" />
                    <path d="M10.5 9.5 L15.5 12 L10.5 14.5 Z" fill="currentColor" stroke="none" />
                  </svg>
                </a>
              </li>
              <li>
                <a href="https://x.com/launch_olm" target="_blank" rel="noopener noreferrer" aria-label="X (Twitter)">
                  {/* X / Twitter — current "X" wordmark glyph. Two crossing
                      strokes in a square frame so it reads at the same
                      visual weight as the other icons. */}
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                    <path d="M17.53 3H20.5l-6.49 7.41L21.75 21h-6.02l-4.71-6.16L5.6 21H2.62l6.95-7.94L2.25 3h6.17l4.26 5.63L17.53 3zm-1.05 16.2h1.66L7.6 4.7H5.83l10.65 14.5z" />
                  </svg>
                </a>
              </li>
              <li>
                <a href="https://www.linkedin.com/company/94142008" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
                    <path d="M4.98 3.5a2.5 2.5 0 1 1-.02 5.001A2.5 2.5 0 0 1 4.98 3.5ZM3 9.75h4v11.25H3V9.75Zm7 0h3.84v1.54h.06c.53-1 1.84-2.05 3.79-2.05 4.05 0 4.8 2.66 4.8 6.13V21h-4v-4.98c0-1.19-.02-2.72-1.66-2.72-1.66 0-1.91 1.3-1.91 2.63V21H10V9.75Z" />
                  </svg>
                </a>
              </li>
              <li>
                <a href="https://www.crunchbase.com/organization/olm-86d3" target="_blank" rel="noopener noreferrer" aria-label="Crunchbase">
                  {/* Crunchbase mark — official "CB" monogram. Filled rounded
                      square with a hollow "C" punched out via an even-odd
                      compound path. Earlier versions tried <text> and
                      multi-path constructions; both rendered inconsistently
                      against the dark footer (text didn't pick up
                      currentColor in Safari, the second path was hidden by
                      browser fill-rule defaults). This single-path,
                      explicit-evenodd version draws reliably everywhere. */}
                  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                    <path
                      fill="currentColor"
                      fillRule="evenodd"
                      d="M5.5 3h13A2.5 2.5 0 0 1 21 5.5v13a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5v-13A2.5 2.5 0 0 1 5.5 3zM12 8.6a3.4 3.4 0 0 0-3.4 3.4 3.4 3.4 0 0 0 3.4 3.4 3.4 3.4 0 0 0 2.93-1.68l-1.36-.79a1.83 1.83 0 0 1-1.57.91 1.84 1.84 0 0 1 0-3.68 1.83 1.83 0 0 1 1.57.91l1.36-.79A3.4 3.4 0 0 0 12 8.6z"
                    />
                  </svg>
                </a>
              </li>
            </ul>
          </div>
          {/* Brand column — clickable OLM mark pinned to the bottom-right of
              the footer top-row, echoing the header lockup and giving users
              a clear way back to home from the deepest point on the page.
              Behaviour: on the homepage we scroll-to-top in place; on any
              subpage we navigate to the home and then scroll to its top.
              Earlier versions left this as a plain <a> with the wrong href
              level so it appeared dead — the inline onClick now handles
              both cases explicitly. */}
          <a className="footer-brand" href={homeHref}
             aria-label="OLM — Standardized. Scalable. Operational. (home — scroll to top)"
             onClick={(e) => {
               // If the homeHref resolves to the page we're already on
               // (compare pathname), prevent navigation and scroll back to
               // the top of the document instead. The href stays correct
               // for right-click / open-in-new-tab and for non-JS users.
               try {
                 const a = e.currentTarget;
                 const targetPath = new URL(a.href, location.href).pathname;
                 if (targetPath === location.pathname || location.pathname.endsWith("/index.html") || (!inPages && !inPagesDeep)) {
                   e.preventDefault();
                   window.scrollTo({ top: 0, behavior: "smooth" });
                 }
               } catch (_) {}
             }}>
            <img src={iconPath("logo_secondary_white_notagline.png")} alt="OLM" />
          </a>
        </div>
        <div className="bottom">
          <span>© 2026 OLM — Orbital Launch Means S.r.l.</span>
          <MotionToggle variant="footer" />
          <span className="legal">
            <a href={legalHref("privacy.html")}>Privacy</a>
            <a href={legalHref("cookies.html")}>Cookies</a>
            <a href={legalHref("imprint.html")}>Imprint</a>
          </span>
        </div>
      </div>
    </footer>);

}

if (typeof window !== "undefined") {
  Object.assign(window, { Hero, WhatWeBuild, Applications, Sardinia, ValueStrip, Roadmap, Thesis, FooterCTA, SiteFooter });
}

export { Hero, WhatWeBuild, Applications, Sardinia, ValueStrip, Roadmap, Thesis, FooterCTA, SiteFooter };
