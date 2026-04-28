import React from "react";
import { Page } from "../legacy/page_shell.jsx";

function LocationGlobeMarkup() {
    return (
      <section className="location-page olm-location-host" aria-label="OLM location globe sandbox">
        <section className="location-stage" aria-label="Interactive Earth to OLM location sandbox">
          <div id="stage" className="stage-canvas" aria-label="Interactive Earth scene"></div>
          <div className="stage-vignette" aria-hidden="true"></div>
          <div className="orbit-instructions" data-chrome>
            Drag to rotate. Scroll to pull back. Click a marker to enter.
          </div>

          <div className="hud hud-top" data-chrome>
            <span id="modeReadout">Earth view</span>
            <span className="hud-divider"></span>
            <span id="rangeReadout">ALT 18,200 KM</span>
            <span className="hud-divider"></span>
            <span id="timeReadout">--:--:--</span>
          </div>

          <div className="hud hud-right" data-chrome aria-label="Zoom controls">
            <button id="zoomIn" type="button" aria-label="Zoom in">+</button>
            <div className="zoom-rail" aria-hidden="true"><span id="zoomThumb"></span></div>
            <button id="zoomOut" type="button" aria-label="Zoom out">-</button>
          </div>

          <div id="labels" className="label-layer" aria-label="Map markers"></div>

          {/* Left-anchored title overlay — shown only while in orbit
              view, fades on scroll-into-descent via --stage-ui-opacity,
              and clears entirely when the stage zooms into a site. */}
          <div className="stage-title" data-chrome aria-label="Page title">
            <h1 className="stage-title-h1">
              Sardinia. Our launch <em>gateway.</em>
            </h1>
            <p className="stage-title-lead">
              Located in the heart of the Mediterranean — open-sea corridors,
              existing restricted airspace, and industrial proximity to the
              European aerospace ecosystem.
            </p>
          </div>

          <aside className="site-panel" id="sitePanel" data-chrome hidden>
            <p className="hud-kicker" id="panelKicker">Sardinia</p>
            <h2 id="panelTitle">Island overview.</h2>
            <p id="panelBody">The sandbox narrows to Sardinia and its surrounding sea.</p>
            <div className="phase-actions">
              <button id="backPhase" type="button">Back</button>
              <button id="returnOrbit" type="button">Return to Earth view</button>
            </div>
          </aside>
        </section>
      </section>
    );
  }

  export default function LocationPage({ routePath = "/pages/location.html" }) {
    React.useEffect(() => {
      document.querySelector('main.subpage')?.classList.add('location-shell');
      return () => document.querySelector('main.subpage')?.classList.remove('location-shell');
    }, []);

    React.useEffect(() => {
      const script = document.createElement('script');
      script.type = 'module';
      script.src = '../modules/olm-location-globe/assets/location-stage.js?v=20260427-git-extract1';
      document.body.appendChild(script);
      return () => script.remove();
    }, []);

    return (
      <Page routePath={routePath} title="Our location — OLM">
        <LocationGlobeMarkup/>
        <section className="band" style={{ paddingTop: 88 }}>
          <div className="container">
            <div className="two-col">
              <div>
                <div className="sub-eyebrow">Location rationale</div>
                <h2 className="h2" style={{ maxWidth: "18ch" }}>
                  A Mediterranean sandbox, ready for final evidence.
                </h2>
              </div>
              <div className="kv-list">
                <div><span className="k">Primary site</span><span className="v">Sardinia — coordinates and envelope pending final reviewed release</span></div>
                <div><span className="k">Range context</span><span className="v">PISQ / Sardinian aerospace testing context — source slot reserved</span></div>
                <div><span className="k">Corridor logic</span><span className="v">Open-sea trajectory rationale — source slot reserved</span></div>
                <div><span className="k">Comparative marker</span><span className="v">Kourou remains visible by design as a benchmark reference point</span></div>
              </div>
            </div>
          </div>
        </section>
      </Page>
    );
  }
