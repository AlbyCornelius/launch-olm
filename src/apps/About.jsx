import React from "react";
import { Em, Reveal } from "../legacy/primitives.jsx";
import { Page, PageHead } from "../legacy/page_shell.jsx";

// ───────── Org tree ─────────
  // Minimalist, expandable organigram. Today it's a 1-founder → 3-report
  // structure with placeholder avatars — once we have headshots and bios,
  // swap the `photo` field for an asset path and fill `bio` / `linkedin`.
  //
  // Visual design: each node is a small card with an avatar circle, name,
  // role, and a chevron that expands a short bio row beneath the tree.
  // SVG connectors draw the tree lines so everything stays aligned even as
  // cards resize.
  // Each member supports a richer detail card when expanded:
  //   photo       — square headshot path (rendered as circle)
  //   tagline     — one-line summary under the name
  //   bio         — array of paragraph strings
  //   timeline    — array of { year, title, org, place } in reverse-chrono
  //   education   — array of { school, degree, years }
  //   credentials — array of short credential strings (rendered as pills)
  //   location    — short locator string
  //   linkedin    — full URL
  // For members not yet released to public-facing detail, leave bio/timeline
  // empty — the card collapses gracefully and shows the placeholder summary.
  const TEAM = [
    { id: "founder",
      name: "Alberto De Iorio",
      role: "Chief Executive",
      title: "Founder & CEO",
      level: 0, parent: null,
      photo: "../assets/team/alberto_de_iorio.png",
      photoPos: "50% 30%",
      tagline: "Aerospace communicator turned founder. Building Europe's continental launch and test complex.",
      bio: [
        "Three years inside the European space ecosystem at ATG Europe — an ESA institutional services contractor near ESTEC — leading media and partner relations across the group's aerospace and defence labs. Earlier, global communications for ADP Ingénierie (Groupe ADP) at Paris-Orly and IPSA, one of France's aerospace engineering schools. DGAC BIA aeronautics-certified.",
        "Pushes the commercial agenda OLM exists for: vertical proximity, sustainability, reliability, standardization, STEM and iterative innovation. Works fluently across English, Italian, French, and Spanish."
      ],
      timeline: [
        { year: "2023 →",      title: "Founder & CEO",                  org: "OLM",                        place: "Rome / Sardinia" },
        { year: "2021 – 2023", title: "Media & Comms Officer",          org: "ATG Europe (ESA ecosystem)",  place: "Noordwijk" },
        { year: "2019 – 2020", title: "Communications Manager",         org: "IPSA",                        place: "Paris" },
        { year: "2017 – 2019", title: "Chief of Staff, Global Comms",   org: "ADP Ingénierie (Groupe ADP)", place: "Paris-Orly" },
      ],
      education: [
        { school: "Sup de Pub", degree: "MFA, International Brand Strategy & Digital Marketing", years: "2019 – 2021" },
        { school: "ISEFAC",     degree: "Bachelor, Communication & Media Studies",                years: "2018 – 2019" },
      ],
      credentials: ["Government Relations", "Regulations", "Institutional Liaison", "Defense Government Contracts", "Finance", "Public Speaking", "Commercial Operations", "DGAC BIA Certified"],
      location: "Rome, Italy · Operations in Sardinia",
      linkedin: "https://www.linkedin.com/in/alberto-d-459b17a6/" },

    { id: "ops",
      name: "Dragan De Iorio",
      role: "Operations & Range",
      title: "Chief Commercial Officer",
      level: 1, parent: "founder",
      photo: "../assets/team/dragan_de_iorio.png",
      photoPos: "50% 28%",
      tagline: "Runs OLM's commercial operations and partner pipeline — the person launch customers and institutional partners talk to first.",
      bio: [
        "Leads OLM's commercial side: customer pipeline, partner relationships, and turning infrastructure capability into launch service agreements. Brings the strategy-to-execution discipline of an enterprise B2B operator into a market — institutional defence programmes, funded launcher startups — where commercial rigour is rare."
      ],
      timeline: [
        { year: "2023 →",      title: "Chief Commercial Officer",      org: "OLM",         place: "Rome / Sardinia" },
        { year: "2025 →",      title: "Sales Development Rep",            org: "Planview",    place: "Paris (concurrent)" },
        { year: "2023 – 2024", title: "Business Development Rep",         org: "Artur'In",    place: "Paris" },
      ],
      education: [],
      credentials: ["Entrepreneurial Flair", "Commercial Operations", "Institutional Relations"],
      location: "Paris, France · Operations in Rome & Sardinia",
      linkedin: "https://www.linkedin.com/in/dragan-de-iorio-a6b1b3196/" },
    { id: "tech",
      name: "Mads Grønbech",
      role: "Propulsion & Test",
      title: "Co-Founder & CTO",
      level: 1, parent: "founder",
      photo: "../assets/team/mads_gronbech.png?v=2",
      photoPos: "50% 26%",
      tagline: "OLM's technical backbone — a physicist who bridges simulation, systems design, and hands-on hardware.",
      bio: [
        "Leads OLM's technical product development: systems engineering, simulation, and the infrastructure design that turns a site concept into an operating environment. Physicist by training, with hands-on FEA and Comsol multiphysics from his consulting work at Nautec. With OLM since day one."
      ],
      timeline: [
        { year: "2023 →", title: "Co-Founder & CTO", org: "OLM",    place: "Copenhagen / Sardinia" },
        { year: "2021",   title: "Consultant — Comsol FEA",    org: "Nautec", place: "Singapore" },
      ],
      education: [],
      credentials: ["Astrophysics", "Aerospace Engineering", "Interoperability", "FEA", "Product Engineering", "Research"],
      location: "Copenhagen, Denmark · Operations in Sardinia",
      linkedin: "https://www.linkedin.com/in/mads-grønbech-3b6aa2224/" },
    { id: "inst",
      name: "Soufyan Qaïni-Katz",
      role: "Institutional & Government",
      title: "Chief of Staff & Head of Institutional",
      level: 1, parent: "founder",
      photo: "../assets/team/soufyan_qaini_katz.png?v=2",
      photoPos: "50% 22%",
      tagline: "Believer from day one. The diplomatic and institutional spine of OLM — a jurist who turns government, defence, and EU relationships into authorisation.",
      bio: [
        "With OLM since the beginning, in every executive conversation that took the company from concept to authorised operator. Owns the institutional surface: regulators, ministries, defence interlocutors, and the EU programmes a European launch infrastructure cannot operate without.",
        "Trained at Paris-Panthéon-Assas (Licence de droit) and HEIP (Master 2, International Relations & Economic Diplomacy). Multilateral policy at the OECD; parliamentary process at the Assemblée nationale; bilateral protocol on a diplomatic stage at the Embassy of Brazil in Beirut. The exact profile OLM needs to navigate Italian and EU aerospace authorisation frameworks."
      ],
      timeline: [
        { year: "2023 →", title: "Chief of Staff & Head of Institutional", org: "OLM",                 place: "Paris / Rome" },
        { year: "2023",   title: "Research Analyst",                       org: "OECD",                place: "Paris" },
        { year: "2022",   title: "Parliamentary Intern",                    org: "Assemblée nationale", place: "Paris" },
        { year: "2021",   title: "Diplomatic Stage",                        org: "Embassy of Brazil",   place: "Beirut" },
      ],
      education: [
        { school: "HEIP",                 degree: "Master 2, International Relations & Economic Diplomacy", years: "2022 – 2023" },
        { school: "Paris-Panthéon-Assas", degree: "Licence de droit, Law",                                 years: "2016 – 2022" },
      ],
      credentials: ["Diplomacy", "International Law", "Public Policy", "Government Relations"],
      location: "Paris, France · Operations in Rome & Sardinia",
      linkedin: "https://www.linkedin.com/in/soufyan-qa%C3%AFni-katz-ba892a165/" },
  ];

  function OrgTree() {
    const { useState } = React;
    const [openId, setOpenId] = useState(null);
    const founder = TEAM.find(t => t.level === 0);
    const reports = TEAM.filter(t => t.level === 1);
    const toggle = (id) => setOpenId(cur => cur === id ? null : id);

    return (
      <div className="orgtree">
        <div className="orgtree-top">
          <OrgNode member={founder} open={openId === founder.id} onToggle={() => toggle(founder.id)} />
        </div>

        {/* Inverted-T connector down to the three reports. */}
        <svg className="orgtree-connectors" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
          <line x1="50" y1="0" x2="50" y2="16" />
          <line x1={100/6} y1="16" x2={500/6} y2="16" />
          <line x1={100/6} y1="16" x2={100/6} y2="40" />
          <line x1="50"    y1="16" x2="50"    y2="40" />
          <line x1={500/6} y1="16" x2={500/6} y2="40" />
        </svg>

        <div className="orgtree-row">
          {reports.map(m => (
            <OrgNode key={m.id} member={m}
              open={openId === m.id} onToggle={() => toggle(m.id)} />
          ))}
        </div>

        {openId && (() => {
          const m = TEAM.find(t => t.id === openId);
          if (!m) return null;
          const hasFullBio = m.bio && m.bio.length > 0;
          return (
            <div className={"orgtree-detail member-card" + (hasFullBio ? " member-card--full" : "")}>
              <MemberCard member={m} />
            </div>
          );
        })()}
      </div>
    );
  }

  // Reusable member detail card. Renders a compact summary when only a
  // tagline is set (placeholder seats), and a full institutional bio
  // — photo, narrative, career timeline, education, credentials, link —
  // once the member's content is filled in. Same template across all
  // org-tree entries so adding new people is a data edit, not a layout edit.
  function MemberCard({ member: m }) {
    const initials = (m.name || "")
      .replace(/^Placeholder\s*—\s*/, "")
      .split(/\s+/).filter(Boolean).slice(0, 2)
      .map(s => s[0] || "").join("").toUpperCase() || "—";
    const cleanName = m.name.replace(/^Placeholder\s*—\s*/, "");
    const titleLine = m.title || m.role;
    const hasFullBio = m.bio && m.bio.length > 0;

    // The career timeline is intentionally static — line + dots + cards.
    // Earlier per-member cursor effects (sweep / lift / warp / ripple) were
    // too easy to break visually (dots drifting off the rail, warp curves
    // tearing at the endpoints). Removed in favour of pure stillness.
    //
    // The only cursor reaction is a soft opacity lift on the nearest
    // card's text — written as a direct inline `opacity` value (CSS
    // calc(var()) doesn't reliably re-evaluate on opacity in some
    // browsers, so we skip the indirection). No transforms, no halos.
    // The rail and the dots NEVER move.
    const tlRef = React.useRef(null);
    React.useEffect(() => {
      if (!hasFullBio) return;
      const root = tlRef.current;
      if (!root) return;
      const nodes = Array.from(root.querySelectorAll(".mc-tl-h-node"));
      const cards = nodes.map(n => n.querySelector(".mc-tl-h-card"));
      if (!nodes.length) return;

      // Pre-compute each node's centre x in document coords once.
      let centres = [];
      const measure = () => {
        centres = nodes.map(n => {
          const r = n.getBoundingClientRect();
          return r.left + r.width / 2;
        });
      };
      measure();

      const writeOpacities = (nearestArr) => {
        for (let i = 0; i < cards.length; i++) {
          const card = cards[i];
          if (!card) continue;
          // Resting opacity 0.78, peak 1.0 — a 22% lift on the nearest
          // node, falling to 0 within one column-width.
          card.style.opacity = (0.78 + nearestArr[i] * 0.22).toFixed(3);
        }
      };

      const onMove = (e) => {
        const r = root.getBoundingClientRect();
        // Only react when the cursor is roughly over the timeline strip.
        if (e.clientY < r.top - 40 || e.clientY > r.bottom + 40 ||
            e.clientX < r.left - 40 || e.clientX > r.right + 40) {
          writeOpacities(new Array(nodes.length).fill(0));
          return;
        }
        const span = (r.width / Math.max(1, nodes.length)) * 0.9;
        const arr = new Array(nodes.length).fill(0);
        for (let i = 0; i < nodes.length; i++) {
          const dx = Math.abs(e.clientX - centres[i]);
          const k = Math.max(0, 1 - dx / span);
          arr[i] = Math.pow(k, 1.5);
        }
        writeOpacities(arr);
      };

      const onLeave = () => {
        writeOpacities(new Array(nodes.length).fill(0));
      };

      window.addEventListener("mousemove", onMove, { passive: true });
      window.addEventListener("mouseleave", onLeave);
      window.addEventListener("resize", measure);
      const t = setTimeout(measure, 250);
      return () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseleave", onLeave);
        window.removeEventListener("resize", measure);
        clearTimeout(t);
        for (const c of cards) if (c) c.style.opacity = "";
      };
    }, [m.id, hasFullBio]);

    return (
      <>
        <header className="mc-head">
          <div className="mc-photo" aria-hidden="true">
            {m.photo
              ? <img data-no-gravity src={m.photo} alt="" loading="lazy"
                     style={m.photoPos ? { objectPosition: m.photoPos } : undefined} />
              : <span className="mc-initials">{initials}</span>}
          </div>
          <div className="mc-id">
            <div className="mc-role">{m.role}</div>
            <h3 className="mc-name">{cleanName}</h3>
            <div className="mc-title">{titleLine}</div>
            {m.tagline && <p className="mc-tagline">{m.tagline}</p>}
            {m.location && <div className="mc-loc">{m.location}</div>}
          </div>
        </header>

        {hasFullBio && (
          <div className="mc-body">
            <div className="mc-bio">
              {m.bio.map((para, i) => <p key={i}>{para}</p>)}
            </div>

            {((m.education && m.education.length > 0) ||
              (m.credentials && m.credentials.length > 0)) && (
              <div className="mc-side">
                {m.education && m.education.length > 0 && (
                  <>
                    <div className="mc-side-h">Education</div>
                    <ul className="mc-edu">
                      {m.education.map((e, i) => (
                        <li key={i} className="mc-edu-row">
                          <div className="mc-edu-school">{e.school}</div>
                          <div className="mc-edu-degree">{e.degree}</div>
                          {e.years && <div className="mc-edu-years">{e.years}</div>}
                        </li>
                      ))}
                    </ul>
                  </>
                )}

                {m.credentials && m.credentials.length > 0 && (
                  <>
                    <div className="mc-side-h">Skills & credentials</div>
                    <div className="mc-creds">
                      {m.credentials.map((c, i) => (
                        <span key={i} className="mc-cred">{c}</span>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* Horizontal career timeline — runs full-width across the bottom of
            the card, taking the empty space under the photo. Each member has
            a custom cursor interaction (effect = m.id) handled by the script
            below: alberto/sweep, ops/lift, tech/warp, inst/ripple. */}
        {hasFullBio && m.timeline && m.timeline.length > 0 && (
          <div className="mc-tl-h-wrap">
            <div className="mc-side-h mc-tl-h-head">Career</div>
            <div ref={tlRef} className={"mc-tl-h mc-tl-h--" + m.id} data-no-gravity>
              <div className="mc-tl-h-rail" aria-hidden="true">
                <svg className="mc-tl-h-rail-svg" preserveAspectRatio="none" aria-hidden="true">
                  <line x1="0" y1="50%" x2="100%" y2="50%"
                        stroke="rgba(255,255,255,0.18)" strokeWidth="1"
                        vectorEffect="non-scaling-stroke" />
                </svg>
              </div>
              <ol className="mc-tl-h-list" role="list">
                {m.timeline.map((t, i) => (
                  <li key={i} className={"mc-tl-h-node" + (i === 0 ? " is-current" : "")}>
                    <span className="mc-tl-h-dot" aria-hidden="true" />
                    <div className="mc-tl-h-card">
                      <div className="mc-tl-h-year">{t.year}</div>
                      <div className="mc-tl-h-title">{t.title}</div>
                      <div className="mc-tl-h-org">
                        {t.org}{t.place ? <span className="mc-tl-h-place"> · {t.place}</span> : null}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}

        <footer className="mc-foot">
          {m.linkedin && m.linkedin !== "#" ? (
            <a className="mc-linkedin" href={m.linkedin} target="_blank" rel="noopener noreferrer"
               aria-label={`${cleanName} on LinkedIn`}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.07 2.07 0 1 1 0-4.13 2.07 2.07 0 0 1 0 4.13zm1.78 13.02H3.55V9h3.57v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0z"/>
              </svg>
              <span>LinkedIn</span>
            </a>
          ) : (
            <span className="mc-linkedin mc-linkedin--off" aria-hidden="true">Profile pending</span>
          )}
        </footer>
      </>
    );
  }

  function OrgNode({ member, open, onToggle }) {
    const cleanName = member.name.replace(/^Placeholder\s*—\s*/, "");
    /* Eyebrow shows the company title (e.g. "Co-Founder & CCO") rather than
       a functional domain label, per the team's preference. The org-tree
       structure still sorts members by domain, but each tile reads as a
       person-and-role card, not a department card. Placeholder seats with
       no `title` fall back to their `role`. Display row is the person's
       name; if there's no photo (placeholder seats), the tile shows the
       title twice would read odd, so we collapse to a single line. */
    const eyebrow = (member.photo && member.title) ? member.title : member.role;
    const display = member.photo ? cleanName : (member.title || cleanName);
    return (
      <button type="button"
        className={"orgnode" + (open ? " is-open" : "")}
        aria-expanded={open}
        onClick={onToggle}>
        <span className="on-text" data-no-gravity>
          <span className="on-role">{eyebrow}</span>
          <span className="on-name">{display}</span>
        </span>
        <span className="on-chev" aria-hidden="true" data-no-gravity>{open ? "−" : "+"}</span>
      </button>
    );
  }

  export default function AboutPage({ routePath = "/pages/about.html" }) {
    const principles = [
      { n: "01", h: "Institutional by design",
        p: "We build alongside regulators and public bodies, not around them. Licensing, safety, and sovereignty are first-class primitives." },
      { n: "02", h: "Hardware-literate operators",
        p: "Decades in propulsion testing, range safety, and aerospace program management. We run infrastructure like engineers, not landlords." },
      { n: "03", h: "European by gravity",
        p: "Sardinian footprint inside an existing restricted airspace and maritime envelope. Eastward trajectories cleared for short suborbital tests today; westward and broader corridors as authorisation broadens." },
      { n: "04", h: "Cadence over ceremony",
        p: "Testing is the backbone. We start small, prove cadence one campaign at a time, and let success expand the envelope." },
    ];
    return (
      <Page routePath={routePath} title="About us — OLM">
        <PageHead
          eyebrow="01 / Who we are"
          title={<>Operating the <Em>European</Em> approach to access.</>}
          lead="OLM operates Europe's first continental test and suborbital launch complex — anchored in Sardinia. Authorisation in hand for first campaigns; a clear regulatory path to orbital flight."
        />

        <section className="band">
          <div className="container">
            <Reveal style={{ marginBottom: 64, display: "flex", flexDirection: "column", alignItems: "flex-end", textAlign: "right" }}>
              <div className="sub-eyebrow">Leadership</div>
              <h2 className="h2" style={{ maxWidth: "22ch" }}>
                A small core team, <Em>operating</Em> the company.
              </h2>
              <p className="lead" style={{ maxWidth: "62ch", marginTop: 18 }}>
                Photographs and full bios go live once each member clears their public-affairs review. Click any node to expand the placeholder; the structure stays the same as we fill it in.
              </p>
            </Reveal>
            <Reveal>
              <OrgTree/>
            </Reveal>
          </div>
        </section>

        <section className="band">
          <div className="container">
            <Reveal style={{ marginBottom: 32 }}>
              <div className="sub-eyebrow">How we work</div>
              <h2 className="h2" style={{ maxWidth: "22ch" }}>Four principles that shape every OLM site.</h2>
            </Reveal>
            <Reveal className="card-grid col-2">
              {principles.map(p => (
                <div key={p.n} className="tcard">
                  <div className="tcard-num">{p.n}</div>
                  <h3 className="tcard-h">{p.h}</h3>
                  <p className="tcard-p">{p.p}</p>
                </div>
              ))}
            </Reveal>
          </div>
        </section>

        <section className="band">
          <div className="container">
            <Reveal style={{ marginBottom: 24 }}>
              <div className="sub-eyebrow">Regulatory status</div>
              <h2 className="h2" style={{ maxWidth: "20ch" }}>Authorisation slot, ready for counsel review.</h2>
            </Reveal>
            <Reveal className="kv-list" style={{ marginBottom: 64 }}>
              <div><span className="k">Reference</span><span className="v">[Pending final public reference]</span></div>
              <div><span className="k">Scope</span><span className="v">[Pending final reviewed scope]</span></div>
              <div><span className="k">Validity</span><span className="v">[Pending final reviewed validity]</span></div>
              <div><span className="k">Public register</span><span className="v">[Pending final register link, if public]</span></div>
            </Reveal>

            <Reveal style={{ marginBottom: 24 }}>
              <div className="sub-eyebrow">At a glance</div>
              <h2 className="h2" style={{ maxWidth: "18ch" }}>The company in numbers.</h2>
            </Reveal>
            <Reveal className="kv-list">
              <div><span className="k">Founded</span><span className="v">2024 — Rome, Italy</span></div>
              <div><span className="k">Legal form</span><span className="v">Orbital Launch Means S.r.l.</span></div>
              <div><span className="k">Headquarters</span><span className="v">48 Via Antonio Gramsci, 00197 Rome</span></div>
              <div><span className="k">Operations</span><span className="v">Elmas, Cagliari — Sardinia</span></div>
              <div><span className="k">Regulatory posture</span><span className="v">Sandbox operator, Italy</span></div>
              <div><span className="k">Current focus</span><span className="v">Propulsion test · qualification · suborbital flight · range services</span></div>
            </Reveal>
          </div>
        </section>
      </Page>
    );
  }
