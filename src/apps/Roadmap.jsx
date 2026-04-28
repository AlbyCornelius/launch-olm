import React from "react";
import { Em, Reveal } from "../legacy/primitives.jsx";
import { Page } from "../legacy/page_shell.jsx";

// ───────── DEMO-phase timeline ─────────
  // Ported from the internal "Agile & Modular Commercial Spaceport" slide.
  // Three anchored milestones on a 2025 → 2029 rail, with the partner/role
  // attribution sitting BELOW each node so the top band reads as dates and
  // titles, the bottom band reads as who's involved.
  //
  // `position` is the milestone's X% along the rail (0 = 2025, 100 = 2029).
  // This way a future milestone (e.g. Q3 2027) just needs a sensible %; the
  // rail doesn't have to be evenly spaced.
  const MILESTONES = [
    {
      n: "01",
      year: "2025",
      position: 22,
      title: "Commercial static tests",
      sub:   "First commercial launch",
      partner: "Elara Aerospace",
      role:    "Starlight-1 demonstrator",
      body: "Static-test campaign at Elmas under the Italian regulatory sandbox. First paying launch window with Elara Aerospace on the Starlight-1 vehicle — the opening flight of the DEMO phase.",
      status: "Prototype disclosure",
      evidence: "Final public proof point pending review",
      nextProof: "Dated campaign note or partner-approved release",
      dependency: "Authorisation language and campaign window clearance",
    },
    {
      n: "02",
      year: "2026",
      position: 52,
      title: "Static firing · PISQ",
      sub:   "Qualification block",
      partner: "DASS",
      role:    "Institutional range partner",
      body: "Full-stage static firing campaign at the PISQ range, run with DASS. Proves the sandbox model with a live qualification program at flight-grade telemetry — and a higher-energy envelope.",
      status: "Planned qualification block",
      evidence: "Partner and range references held for reviewed release",
      nextProof: "Static-firing campaign notice or technical summary",
      dependency: "Range calendar, safety case, and regulatory coordination",
    },
    {
      n: "03",
      year: "2029",
      position: 88,
      title: "EU-Space Law",
      sub:   "East & West trajectories",
      partner: "European airspace",
      role:    "Multi-state corridor",
      body: "Transition from national sandbox to EU-Space Law framework — unlocking eastward and westward Mediterranean corridors, with the second pad online for routine commercial and institutional traffic.",
      status: "Framework-dependent",
      evidence: "Legal and corridor assumptions to be reviewed before publication",
      nextProof: "Public regulatory milestone or corridor scoping note",
      dependency: "EU Space Law framework and multi-state airspace coordination",
      accent: true,
    },
  ];

  export default function RoadmapPage({ routePath = "/pages/roadmap.html" }) {
    const { useState, useEffect, useRef } = React;
    const [openIdx, setOpenIdx] = useState(0);
    const [hoverIdx, setHoverIdx] = useState(null);

    // Visible "head" of the rail — the position the progress fill animates to.
    // On hover we preview that node's position so the rail visibly tracks the
    // pointer; on leave it snaps back to the active milestone. This is the
    // single biggest "sleek + interactive" lever — the line itself is alive.
    const headIdx = hoverIdx ?? openIdx;
    const headPct = MILESTONES[headIdx].position;

    // Keyboard nav — left / right cycles milestones. Lets the timeline feel
    // like a first-class control, not a passive diagram.
    useEffect(() => {
      const onKey = (e) => {
        if (e.target.closest("input, textarea, [contenteditable]")) return;
        if (e.key === "ArrowRight") {
          e.preventDefault();
          setOpenIdx((i) => Math.min(MILESTONES.length - 1, i + 1));
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          setOpenIdx((i) => Math.max(0, i - 1));
        }
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }, []);

    return (
      <Page routePath={routePath} title="Roadmap — OLM">
        {/* Custom head — title + lead on the left, OLM mark pinned top-right
            like the source slide. Tighter vertical padding than the default
            PageHead so the timeline sits closer to the intro instead of
            floating in empty space. */}
        <section className="subpage-head rm-head">
          <div className="container rm-head-grid">
            <Reveal className="rm-head-text">
              <h1 className="subpage-h1">
                A one-year <Em>DEMO phase,</Em> then a standing European envelope.
              </h1>
              <p className="subpage-lead">
                A coordinated sequence: stimulate commercial entities, trigger national strategies, foster technical ecosystems, and grow toward an agile, modular commercial spaceport. Single-pad cadence today; the second pad and bidirectional trajectories arrive as authorisation broadens.
              </p>
            </Reveal>
          </div>
        </section>

        {/* ─── Horizontal timeline ─── */}
        <section className="band rm-band">
          <div className="container">
            <Reveal className="rm-timeline" role="list" aria-label="Roadmap milestones"
                    onMouseLeave={() => setHoverIdx(null)}>
              {/* Rail — base line + animated progress fill that stretches from
                  the start to the active (or hovered) milestone, so the rail
                  itself reflects state instead of sitting passively. */}
              <div className="rm-rail" aria-hidden="true">
                <div className="rm-rail-line">
                  {/* Filled progress segment — the "lit" part of the rail */}
                  <div className="rm-rail-fill"
                       style={{ width: `${headPct}%` }} />
                  {/* Glow head that travels with the active node */}
                  <div className="rm-rail-head"
                       style={{ left: `${headPct}%` }} />
                  {/* Endpoint caps for visual closure */}
                  <span className="rm-rail-cap rm-rail-cap-start" />
                  <span className="rm-rail-cap rm-rail-cap-end" />
                  {/* Passive tick marks — visual rhythm between anchors */}
                  {[10,30,40,60,70,80].map(p => (
                    <span key={p} className="rm-rail-tick" style={{ left: `${p}%` }} />
                  ))}
                </div>
              </div>

              {/* Milestone nodes — dot + label stack centred on the rail. The
                  detail card below carries the long-form copy, so the rail
                  itself stays uncluttered: just YEAR and TITLE. */}
              <div className="rm-nodes">
                {MILESTONES.map((m, i) => (
                  <button key={m.n}
                    type="button"
                    role="listitem"
                    aria-expanded={openIdx === i}
                    aria-label={`${m.year} — ${m.title}`}
                    className={"rm-node"
                      + (openIdx === i ? " is-open" : "")
                      + (hoverIdx === i ? " is-hover" : "")
                      + (m.accent ? " is-accent" : "")
                      + (i <= headIdx ? " is-passed" : "")}
                    style={{ left: `${m.position}%` }}
                    onClick={() => setOpenIdx(i)}
                    onMouseEnter={() => setHoverIdx(i)}
                    onFocus={() => setHoverIdx(i)}
                    onBlur={() => setHoverIdx(null)}>
                    <span className="rm-node-label rm-node-label-top">
                      <span className="rm-node-year">{m.year}</span>
                      <span className="rm-node-title">{m.title}</span>
                    </span>
                    <span className="rm-node-dot" aria-hidden="true">
                      <span className="rm-node-n">{m.n}</span>
                    </span>
                    {/* Connector — drops from the active dot down toward the
                        detail card, physically tying the two together. */}
                    <span className="rm-node-tether" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </Reveal>

            {/* Subtle keyboard-nav hint beneath the timeline — but the
                arrow chips are real buttons too, so users on touch / mouse
                can step through without needing a keyboard. The hint stays
                low-key (small mono chips) so it reads as guidance, not a
                primary control. */}
            <div className="rm-hint">
              <button type="button"
                className="rm-hint-key rm-hint-btn"
                aria-label="Previous milestone"
                disabled={openIdx === 0}
                onClick={() => setOpenIdx((i) => Math.max(0, i - 1))}>←</button>
              <button type="button"
                className="rm-hint-key rm-hint-btn"
                aria-label="Next milestone"
                disabled={openIdx === MILESTONES.length - 1}
                onClick={() => setOpenIdx((i) => Math.min(MILESTONES.length - 1, i + 1))}>→</button>
              <span className="rm-hint-text" aria-hidden="true">to step through</span>
            </div>

            {/* Active-milestone detail — swaps in place as you click anchors. */}
            <Reveal className="rm-detail" key={openIdx}>
              <div className="rm-detail-tag">
                <span className="rm-detail-n">{MILESTONES[openIdx].n}</span>
                <span className="rm-detail-year">{MILESTONES[openIdx].year}</span>
              </div>
              <div className="rm-detail-body">
                <h3 className="rm-detail-h">
                  {MILESTONES[openIdx].title}
                  <span className="rm-detail-sub"> — {MILESTONES[openIdx].sub}.</span>
                </h3>
                <p className="rm-detail-p">{MILESTONES[openIdx].body}</p>
                <div className="rm-detail-partner">
                  <span className="k">Status</span>
                  <span className="v">{MILESTONES[openIdx].status}</span>
                  <span className="k">Evidence</span>
                  <span className="v">{MILESTONES[openIdx].evidence}</span>
                  <span className="k">Next proof</span>
                  <span className="v">{MILESTONES[openIdx].nextProof}</span>
                  <span className="k">Dependency</span>
                  <span className="v">{MILESTONES[openIdx].dependency}</span>
                  <span className="k">Partner</span>
                  <span className="v">{MILESTONES[openIdx].partner}</span>
                  <span className="k">Role</span>
                  <span className="v">{MILESTONES[openIdx].role}</span>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </Page>
    );
  }
