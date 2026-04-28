import React from "react";
import { Em, Reveal } from "../legacy/primitives.jsx";
import { Page, PageHead } from "../legacy/page_shell.jsx";

export default function NewsroomPage({ routePath = "/pages/newsroom.html" }) {
    const posts = [
      { d: "— / — / —", k: "Operations letter",
        h: "Q1 operations letter in preparation",
        s: "Proof slot: partner register",
        p: "Our first quarterly operations letter — site activation, safety plan progress, and the shape of the initial propulsion campaign — will be distributed to partners on the register." },
      { d: "— / — / —", k: "Regulatory",
            h: "Sandbox scoping with Italian authorities",
        s: "Proof slot: reviewed authority reference",
        p: "Ongoing work with regulators to shape the first Italian regulatory sandbox for propulsion testing and suborbital flight — so novel activity can move forward under clear, institutional authorisation." },
      { d: "— / — / —", k: "Partnerships",
        h: "Sardinian institutional MoUs signed",
        s: "Proof slot: signed MoU / release",
        p: "Initial memoranda signed with Sardinian regional institutions and aerospace partners, anchoring OLM operations around Cagliari." },
      { d: "— / — / —", k: "Company",
        h: "OLM founded in Rome",
        s: "Proof slot: registration record",
        p: "Orbital Launch Means S.r.l. incorporated in Rome as the operating company behind the Sardinia program." },
    ];
    return (
      <Page routePath={routePath} title="Newsroom — OLM">
        <PageHead
          eyebrow="05 / Newsroom"
          title={<>What's <Em>shipping,</Em> what's next.</>}
          lead="We publish sparingly — only when there's something concrete to say. Partners on our register get the quarterly operations letter, with more detail."
        />

        {/* Partner CTA strip — two clickable blocks that invite readers onto
            the register (quarterly ops letter + dated updates) or ask for a
            capability brief. Both open the Partner with OLM dialog. Sits
            between the lead and the news list so readers who want "more"
            have an obvious next step without having to scroll to the foot. */}
        <section className="band" style={{ paddingTop: 0, paddingBottom: 0 }}>
          <div className="container">
            <Reveal className="nr-cta-row">
              <a className="nr-cta"
                 href="#"
                 data-partner-trigger
                 role="button"
                 aria-haspopup="dialog"
                 onClick={(e) => { e.preventDefault(); window.openPartnerDialog?.(); }}>
                Become a partner · Request form
              </a>
            </Reveal>
          </div>
        </section>

        <section className="band" style={{ paddingTop: 0 }}>
          <div className="container">
            <Reveal className="news-list">
              {posts.map((n, i) => (
                <article key={i} className="news-row">
                  <div className="news-meta">
                    <div className="news-date">{n.d}</div>
                    <div className="news-kind">{n.k}</div>
                  </div>
                  <div className="news-body">
                    <h3 className="news-h">{n.h}</h3>
                    <div className="news-kind" style={{ marginBottom: 10 }}>{n.s}</div>
                    <p className="news-p">{n.p}</p>
                  </div>
                </article>
              ))}
            </Reveal>

            <Reveal style={{ marginTop: 48 }}>
              <div className="note">
                Public dates are intentionally omitted while the first campaign window is finalised. Partners on the register receive dated versions.
              </div>
            </Reveal>
          </div>
        </section>
      </Page>
    );
  }
