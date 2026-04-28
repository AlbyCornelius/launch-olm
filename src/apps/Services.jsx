import React from "react";
import { Em, Reveal } from "../legacy/primitives.jsx";
import { Page, PageHead } from "../legacy/page_shell.jsx";

export default function ServicesPage({ routePath = "/pages/services.html" }) {
    // ───────── Altitude band — vehicles OLM supports ─────────
    // `img` points to a PNG with alpha; imgW is the render width in px so the
    // art can breathe past the column edge without deforming the layout.
    // When `img` is absent, the row falls back to the thin guide line.
    const ALTS = [
      { alt: "≈ 100 KM", h: "Suborbital flight",
        p: "Test and validate next-generation vehicles, flight profiles, and mission architectures.",
        imgs: [
          { src: "../assets/vehicles/spaceplane.png",
            alt: "OLM Aurora-1 spaceplane, three-quarter view",
            w: 72, x: -360, y: 18, r: -14 },
          { src: "../assets/vehicles/balloon.png",
            alt: "High-altitude stratospheric balloon",
            w: 26, x: -680, y: 130, r: 0 },
        ] },
      { alt: "≈ 20 KM", h: "Military drones",
        p: "Support endurance, systems, and mission testing for advanced unmanned platforms.",
        img: "../assets/vehicles/military-drone.png",
        imgAlt: "High-altitude long-endurance military drone, three-quarter view",
        imgW: 125, imgOffsetY: 0, imgOffsetX: -140, imgRotate: -3 },
      { alt: "≈ 15 KM", h: "Fighter-class aircraft",
        p: "Enable advanced flight testing, systems validation, and operational exercises.",
        img: "../assets/vehicles/fighter.png",
        imgAlt: "OLM Concept fighter-class aircraft, three-quarter view",
        imgW: 80, imgOffsetY: 0, imgOffsetX: -440, imgRotate: -4 },
      { alt: "≈ 10 KM", h: "Commercial aviation",
        p: "Support airspace integration, connectivity testing, and future aviation operations.",
        img: "../assets/vehicles/commercial.png",
        imgAlt: "Commercial airliner, three-quarter view",
        imgW: 95, imgOffsetY: 0, imgOffsetX: -240, imgRotate: -3 },
      { alt: "< 1 KM", h: "Small drones",
        p: "Provide reliable low-altitude testing and operational readiness environments.",
        img: "../assets/vehicles/small-drone.png",
        imgAlt: "Quadcopter inspection drone, three-quarter view",
        imgW: 70, imgOffsetY: 0, imgOffsetX: -480, imgRotate: 0 },
    ];
    const services = [
      { n: "01", h: "Regulatory Services",
        p: "Sandbox partner under Italian aerospace authorisation. We work with national and EU bodies to license each campaign, shape the framework around novel activity, and keep European chain-of-custody intact.",
        tags: ["Sandbox operator", "EASA / FAA-aware", "Authorisation"] },
      { n: "02", h: "Launch Operations",
        p: "Mission support, range coordination, site readiness, and campaign execution against published Range Safety procedures. Single-pad cadence today, scaling with our partners as authorisation broadens.",
        tags: ["Range safety", "Single-pad cadence", "Mission control"] },
      { n: "03", h: "Propulsion & Testing",
        p: "Test environments for small, medium, and large propulsion systems — hot-fire, qualification, and stage-level campaigns operated on site, to flight-grade telemetry.",
        tags: ["Hot-fire", "Stage qual", "Flight-grade telemetry"] },
      { n: "04", h: "Payload Testing Services",
        p: "ISO 8 (Class 100K) cleanrooms at 17–25 °C and 40–60 % RH. 30-day delivery window, horizontal mate, and a dedicated mission manager from arrival to fairing.",
        tags: ["ISO 8 cleanroom", "30-day flow", "Mission manager"] },
    ];
    // ────── "What's possible next" — innovation proposals
    const proposals = [
      { k: "Proposal", h: "Shared European test week",
        p: "A rotating week-long slot where 3–5 European propulsion teams share the same range, safety officer, and telemetry chain. Cuts per-test overhead for early-stage teams." },
      { k: "Proposal", h: "Digital twin of the range",
        p: "A live 3D model of the Sardinia range — hazard cones, no-go zones, traffic, weather — open to partners in read-only mode during campaigns." },
      { k: "Proposal", h: "Suborbital student programme",
        p: "Two reserved flight slots per year for European university payloads. Free site access in exchange for open-published flight data." },
    ];
    return (
      <Page routePath={routePath} title="Services — OLM">
        <PageHead
          eyebrow="02 / Services"
          title={<>Infrastructure, <Em>operated.</Em></>}
          lead="A single operating surface for the full European mission lifecycle — from propulsion test through payload integration to flight. Every service is staffed, scheduled, and licensed against published manuals."
        />

        <section className="band">
          <div className="container">
            <Reveal className="card-grid col-2">
              {services.map(s => (
                <div key={s.n} className="tcard">
                  <div className="tcard-num">{s.n} / 04</div>
                  <h3 className="tcard-h">{s.h}</h3>
                  <p className="tcard-p">{s.p}</p>
                  <div className="tcard-tags">
                    {s.tags.map(t => <span key={t} className="pill">{t}</span>)}
                  </div>
                </div>
              ))}
            </Reveal>
          </div>
        </section>

        {/* ─── Altitude band — vehicle rows (moved from applications) ─── */}
        <section className="band alt-band-wrap">
          <div className="services-hero-rocket-wrap" aria-hidden="true">
            <img
              className="services-hero-rocket"
              src="../assets/vehicles/sounding-rocket.png"
              alt="Sounding rocket on suborbital ascent"
              loading="lazy"
              decoding="async"
              style={{ transform: "rotate(8deg)" }}
            />
          </div>
          <div className="container">
            <Reveal className="alt-head-grid">
              <h2 className="h2">
                Across the full<br/><Em>altitude band.</Em>
              </h2>
              <p className="lead">
                From suborbital systems to unmanned aerial platforms, high-performance aircraft, commercial aviation, and small drones, OLM sites are designed to support aerospace and defence testing at multiple operational scales.
              </p>
            </Reveal>
            <Reveal className="alt-list">
              {ALTS.map(a => (
                <div key={a.h} className="alt-row">
                  <div>
                    <div className="alt-row-alt">{a.alt}</div>
                    <h3 className="alt-row-h">{a.h}</h3>
                    <p className="alt-row-p">{a.p}</p>
                  </div>
                  {a.imgs && a.imgs.length ? (
                    <div className="alt-row-art alt-row-art-multi" aria-hidden="false">
                      {a.imgs.map((v, i) => (
                        <img
                          key={i}
                          src={v.src}
                          alt={v.alt || ""}
                          style={{
                            width: v.w ? `${v.w}px` : "100%",
                            transform: [
                              "translateY(-50%)",
                              v.x ? `translateX(${v.x}px)` : null,
                              v.y ? `translateY(${v.y}px)` : null,
                              v.r ? `rotate(${v.r}deg)` : null,
                            ].filter(Boolean).join(" "),
                          }}
                          loading="lazy"
                          decoding="async"
                        />
                      ))}
                    </div>
                  ) : a.img ? (
                    <div className="alt-row-art" aria-hidden="false">
                      <img
                        src={a.img}
                        alt={a.imgAlt || ""}
                        style={{
                          width: a.imgW ? `${a.imgW}px` : "100%",
                          transform: [
                            a.imgOffsetX ? `translateX(${a.imgOffsetX}px)` : null,
                            a.imgOffsetY ? `translateY(${a.imgOffsetY}px)` : null,
                            a.imgRotate ? `rotate(${a.imgRotate}deg)` : null,
                          ].filter(Boolean).join(" ") || undefined,
                        }}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                  ) : (
                    <div className="alt-row-guide" aria-hidden="true"></div>
                  )}
                </div>
              ))}
            </Reveal>
          </div>
        </section>

        <section className="band">
          <div className="container">
            <Reveal style={{ marginBottom: 28 }}>
              <div className="sub-eyebrow">In the same spirit — what could come next</div>
              <h2 className="h2" style={{ maxWidth: "22ch" }}>Experimental proposals under review.</h2>
              <p className="lead" style={{ maxWidth: "62ch", marginTop: 18 }}>
                Not commitments — open ideas we're discussing with partners. If any would change the shape of your program, we'd like to hear about it.
              </p>
            </Reveal>
            <Reveal className="card-grid col-3">
              {proposals.map(p => (
                <div key={p.h} className="tcard">
                  <div className="tcard-num">{p.k}</div>
                  <h3 className="tcard-h">{p.h}</h3>
                  <p className="tcard-p">{p.p}</p>
                </div>
              ))}
            </Reveal>
          </div>
        </section>
      </Page>
    );
  }
