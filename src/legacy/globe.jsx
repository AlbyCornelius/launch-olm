import React from "react";
import * as d3 from "d3";
import { feature } from "topojson-client";
import land110m from "world-atlas/land-110m.json";

/* ─────────────────────────────────────────────────────────────────────────
   Sardinia globe — sleek wireframe orthographic, physics-driven spin,
   wheel/pinch zoom, HUD-style framing.

     • Auto-rotates slowly on its own (like Earth), ~90s per revolution.
     • Drag-spin carries momentum: flick fast → keeps spinning and decays.
     • Wheel / pinch zooms (sphere radius scales 0.7× – 3.2×), so users can
       see country-level detail even though the overall frame stays small.
     • All strokes white or brand-red at low opacity — wireframe only, no
       filled landmasses. Tiny dots at graticule intersections read as
       "sensor points" at a distance, giving it a technical feel.
     • Two overlays: Sardinia (red pulse dot) and the launch trajectory to
       a Mediterranean splashdown ~150 km south-east. The 39°N latitude
       ring is drawn as a continuous red parallel.

   Only the globe + markers + labels — no cycling caption. The caller
   provides surrounding text separately.
   ───────────────────────────────────────────────────────────────────────── */

const { useState, useEffect, useRef, useMemo, useCallback, useLayoutEffect } = React;

  // ── module-level singleton for the world atlas ──────────────────────────
  let _landPromise = null;
  function loadLand() {
    if (_landPromise) return _landPromise;
    _landPromise = Promise.resolve(feature(land110m, land110m.objects.land))
      .catch(err => { console.warn('[globe] atlas load failed:', err); return null; });
    return _landPromise;
  }

  // ── constants ───────────────────────────────────────────────────────────
  const VB = 600;                 // SVG viewBox side (square)
  const CX = VB / 2, CY = VB / 2; // center
  const BASE_R  = 232;            // base sphere radius in SVG units (scaled by zoom)

  const SARDINIA  = [9.05, 39.22];
  const SPLASH    = [10.80, 38.55];  // ~150km ESE of Sardinia, Mediterranean

  // Peer launch sites. Each has a rough trajectory-endpoint used to draw a
  // typical launch corridor when the dot is clicked. Endpoints are stylised
  // (direction + plausible ground-track distance) — not flight-accurate.
  const SITES = [
    { id: 'esrange',   name: 'SSC Esrange',            meta: 'Kiruna, Sweden',
      coord: [21.10, 67.88],  target: [23.20, 70.40],
      corridor: 'Polar north · sub-orbital' },
    { id: 'saxavord',  name: 'SaxaVord',               meta: 'Unst, Shetland',
      coord: [-0.83, 60.81],  target: [1.80, 63.90],
      corridor: 'Polar / SSO · orbital' },
    { id: 'azores',    name: 'Atlantic Spaceport',     meta: 'Santa Maria, Azores',
      coord: [-25.09, 36.97], target: [-27.90, 33.20],
      corridor: 'Atlantic polar · orbital' },
    { id: 'kourou',    name: 'Guiana Space Centre',    meta: 'Kourou, French Guiana',
      coord: [-52.69, 5.17],  target: [-46.40, 5.80],
      corridor: 'Equatorial east · GTO / GEO' },
  ];

  // Physics knobs
  const AUTO_DEG_PER_MS = 0.0045;   // slow Earth-like drift on lambda
  const VEL_TAU_MS      = 1100;     // momentum decay time-constant (~half-life 760ms)
  const DRAG_SENS       = 0.35;     // deg per px at zoom=1
  const ZOOM_MIN        = 0.8;
  const ZOOM_MAX        = 6.0;
  const ZOOM_WHEEL      = 0.0018;   // per deltaY unit
  const VEL_EPSILON     = 0.00018;

  // ── visibility test (orthographic hidden-face culling) ──────────────────
  function visible([lon, lat], rotate) {
    return d3.geoDistance([lon, lat], [-rotate[0], -rotate[1]]) < Math.PI / 2 - 0.02;
  }

  function project(proj, p) { return proj(p) || [NaN, NaN]; }

  function trajectoryPath(proj, a, b, liftPx = 46) {
    const pa = proj(a), pb = proj(b);
    if (!pa || !pb) return '';
    const mid = proj(d3.geoInterpolate(a, b)(0.5));
    if (!mid) return '';
    const dx = mid[0] - CX, dy = mid[1] - CY;
    const len = Math.hypot(dx, dy) || 1;
    const mx = mid[0] + (dx / len) * liftPx;
    const my = mid[1] + (dy / len) * liftPx;
    return `M${pa[0].toFixed(2)},${pa[1].toFixed(2)} Q${mx.toFixed(2)},${my.toFixed(2)} ${pb[0].toFixed(2)},${pb[1].toFixed(2)}`;
  }

  function parallelPath(proj, lat, steps = 140) {
    let d = '', pen = false;
    for (let i = 0; i <= steps; i++) {
      const lon = -180 + (360 * i) / steps;
      const p = proj([lon, lat]);
      if (!p) { pen = false; continue; }
      d += (pen ? 'L' : 'M') + p[0].toFixed(2) + ',' + p[1].toFixed(2);
      pen = true;
    }
    return d;
  }

  // Generate visible graticule intersection dots for a HUD-like texture.
  // Sampled every 20° lat × 20° lon, culled behind the sphere.
  function gridDots(projection, rotate) {
    const out = [];
    for (let lat = -80; lat <= 80; lat += 20) {
      for (let lon = -180; lon < 180; lon += 20) {
        if (!visible([lon, lat], rotate)) continue;
        const p = projection([lon, lat]);
        if (p) out.push(p);
      }
    }
    return out;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // <SardiniaGlobe />
  // ═══════════════════════════════════════════════════════════════════════
  function SardiniaGlobe() {
    const svgRef = useRef(null);
    const wrapRef = useRef(null);
    const [land, setLand] = useState(null);
    const [rotate, setRotate] = useState([-9, -18]);
    const [zoom, setZoom] = useState(2.0);
    const [ready, setReady] = useState(false);
    const [activeSite, setActiveSite] = useState(null);   // id of clicked peer site

    // Rotation is driven by refs to avoid stale-closure headaches inside
    // the single rAF integration loop. React state is updated at the end
    // of each frame so the SVG actually re-renders.
    const rotateRef = useRef(rotate);
    rotateRef.current = rotate;
    const velRef    = useRef([0, 0]);   // degrees per ms (λ, φ)
    const dragRef   = useRef(null);
    const zoomRef   = useRef(zoom);
    zoomRef.current = zoom;

    const reduced = useMemo(() =>
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);

    useEffect(() => {
      let alive = true;
      loadLand().then(fc => { if (alive) { setLand(fc); setReady(true); } });
      return () => { alive = false; };
    }, []);

    // ── unified rotation loop ────────────────────────────────────────────
    // Integrates: slow auto-rotate (λ only) + residual user velocity,
    // with exponential decay on velocity. Skipped while the user drags.
    useEffect(() => {
      if (reduced) return;
      let raf, prev = performance.now();
      const tick = (now) => {
        const dt = Math.min(now - prev, 64); prev = now;
        if (!dragRef.current) {
          let [vLam, vPhi] = velRef.current;
          const decay = Math.exp(-dt / VEL_TAU_MS);
          vLam *= decay; vPhi *= decay;
          if (Math.abs(vLam) < VEL_EPSILON) vLam = 0;
          if (Math.abs(vPhi) < VEL_EPSILON) vPhi = 0;
          velRef.current = [vLam, vPhi];

          const [lam, phi] = rotateRef.current;
          const newLam = lam + (AUTO_DEG_PER_MS + vLam) * dt;
          let   newPhi = phi + vPhi * dt;
          // Clamp phi; kill velocity on clamp so we don't "push" against a wall.
          if (newPhi >  80) { newPhi =  80; velRef.current[1] = 0; }
          if (newPhi < -80) { newPhi = -80; velRef.current[1] = 0; }
          setRotate([newLam, newPhi]);
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }, [reduced]);

    // ── arc animation (0 → 1 → restart) ──────────────────────────────────
    const [arcT, setArcT] = useState(0);
    useEffect(() => {
      if (reduced) { setArcT(1); return; }
      let raf, start = performance.now();
      const period = 5200;
      const loop = (now) => {
        const t = ((now - start) % period) / period;
        setArcT(t);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(raf);
    }, [reduced]);

    // ── projection (depends on rotate + zoom) ────────────────────────────
    const projection = useMemo(() => {
      if (!window.d3) return null;
      return d3.geoOrthographic()
        .scale(BASE_R * zoom)
        .translate([CX, CY])
        .clipAngle(90)
        .rotate(rotate);
    }, [rotate, zoom]);

    const pathGen = useMemo(() =>
      (projection && window.d3) ? d3.geoPath(projection) : null, [projection]);

    const paths = useMemo(() => {
      if (!projection || !pathGen) return null;
      const graticule = d3.geoGraticule().step([20, 20])();
      return {
        graticule: pathGen(graticule),
        land: land ? pathGen(land) : '',
        equator: parallelPath(projection, 0),
        p39:     parallelPath(projection, 39.22),
        arcFull: trajectoryPath(projection, SARDINIA, SPLASH, 46 * zoom),
      };
    }, [projection, pathGen, land, zoom]);

    const dots = useMemo(() => projection ? gridDots(projection, rotate) : [],
      [projection, rotate]);

    const markers = useMemo(() => {
      if (!projection) return null;
      return {
        sardinia: { p: project(projection, SARDINIA), visible: visible(SARDINIA, rotate) },
        splash:   { p: project(projection, SPLASH),   visible: visible(SPLASH,   rotate) },
      };
    }, [projection, rotate]);

    // Peer sites — projected + visibility + trajectory path. Pre-computed
    // for every site; only the active one actually renders its trajectory.
    const siteRenders = useMemo(() => {
      if (!projection) return [];
      return SITES.map(s => ({
        ...s,
        p: project(projection, s.coord),
        tp: project(projection, s.target),
        visible: visible(s.coord, rotate),
        targetVisible: visible(s.target, rotate),
        arc: trajectoryPath(projection, s.coord, s.target, 40 * zoom),
      }));
    }, [projection, rotate, zoom]);

    const arcHead = useMemo(() => {
      if (!projection || !markers || !markers.sardinia.visible) return null;
      if (arcT <= 0.02 || arcT >= 0.98) return null;
      const interp = d3.geoInterpolate(SARDINIA, SPLASH);
      return project(projection, interp(arcT));
    }, [projection, markers, arcT]);

    const arcPartial = useMemo(() => {
      if (!projection || !markers) return '';
      if (arcT <= 0.02) return '';
      if (!markers.sardinia.visible) return '';
      const interp = d3.geoInterpolate(SARDINIA, SPLASH);
      return trajectoryPath(projection, SARDINIA, interp(Math.min(arcT, 1)), 46 * zoom);
    }, [projection, markers, arcT, zoom]);

    // ── drag with momentum ───────────────────────────────────────────────
    const onPointerDown = useCallback((e) => {
      if (!svgRef.current) return;
      svgRef.current.setPointerCapture?.(e.pointerId);
      dragRef.current = {
        x: e.clientX, y: e.clientY,
        startLam: rotateRef.current[0], startPhi: rotateRef.current[1],
        samples: [{ t: performance.now(), lam: rotateRef.current[0], phi: rotateRef.current[1] }],
      };
      // Grabbing the globe kills any residual momentum.
      velRef.current = [0, 0];
    }, []);

    const onPointerMove = useCallback((e) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      // Drag sensitivity decreases as we zoom in, so a 20px drag doesn't
      // whip the globe across half the world at 3× zoom.
      const sens = DRAG_SENS / zoomRef.current;
      const lam = d.startLam + dx * sens;
      let   phi = d.startPhi - dy * sens;
      phi = Math.max(-80, Math.min(80, phi));
      setRotate([lam, phi]);
      const now = performance.now();
      d.samples.push({ t: now, lam, phi });
      // Keep only last ~140ms for velocity estimation.
      while (d.samples.length > 2 && now - d.samples[0].t > 140) d.samples.shift();
    }, []);

    const onPointerUp = useCallback((e) => {
      const d = dragRef.current;
      if (!d) return;
      svgRef.current?.releasePointerCapture?.(e.pointerId);
      // Velocity = total change over sample window / elapsed time.
      if (d.samples.length >= 2) {
        const a = d.samples[0];
        const b = d.samples[d.samples.length - 1];
        const dt = Math.max(1, b.t - a.t);
        velRef.current = [(b.lam - a.lam) / dt, (b.phi - a.phi) / dt];
      }
      dragRef.current = null;
    }, []);

    // ── wheel zoom ───────────────────────────────────────────────────────
    // Attach non-passive so we can preventDefault and keep page scroll
    // from being stolen by a small zoom gesture. Also supports pinch on
    // trackpads (ctrlKey + wheel).
    useEffect(() => {
      const el = svgRef.current;
      if (!el) return;
      const onWheel = (e) => {
        e.preventDefault();
        const factor = Math.exp(-e.deltaY * ZOOM_WHEEL);
        setZoom(z => Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z * factor)));
      };
      el.addEventListener('wheel', onWheel, { passive: false });
      return () => el.removeEventListener('wheel', onWheel);
    }, []);

    // Click a site dot — stop propagation so we don't also start a drag.
    const onSiteDown  = useCallback((e) => { e.stopPropagation(); }, []);
    const onSiteClick = useCallback((id) => (e) => {
      e.stopPropagation();
      setActiveSite(prev => prev === id ? null : id);
    }, []);

    // ── label helper ─────────────────────────────────────────────────────
    const Label = ({ at, dx = 18, dy = -22, anchor = 'start', k, v }) => {
      if (!at || !at[0]) return null;
      const [x, y] = at;
      return (
        <g className="sg-label">
          <line className="sg-label-leader" x1={x} y1={y} x2={x + dx} y2={y + dy} />
          <text className="sg-label-k"
                x={x + dx + (anchor === 'end' ? -4 : 4)} y={y + dy - 10}
                textAnchor={anchor}>{k}</text>
          <text className="sg-label-v"
                x={x + dx + (anchor === 'end' ? -4 : 4)} y={y + dy + 3}
                textAnchor={anchor}>{v}</text>
        </g>
      );
    };

    // Outer-ring ticks every 30° (for the HUD feel).
    const outerTicks = useMemo(() => {
      const ticks = [];
      const outerR = BASE_R * zoom + 14;
      for (let a = 0; a < 360; a += 30) {
        const rad = (a * Math.PI) / 180;
        const long = a % 90 === 0 ? 9 : 5;
        ticks.push({
          x1: CX + Math.cos(rad) * outerR,
          y1: CY + Math.sin(rad) * outerR,
          x2: CX + Math.cos(rad) * (outerR + long),
          y2: CY + Math.sin(rad) * (outerR + long),
          strong: a % 90 === 0,
        });
      }
      return ticks;
    }, [zoom]);

    // Sphere radius used for the visible disc outline.
    const R = BASE_R * zoom;

    return (
      <div className="sardinia-globe-wrap" ref={wrapRef}>
        {/* HUD corner brackets around the whole frame — sit in CSS so they
            don't need to be re-measured on zoom. */}
        <div className="sg-hud-bracket sg-hud-tl" aria-hidden="true" />
        <div className="sg-hud-bracket sg-hud-tr" aria-hidden="true" />
        <div className="sg-hud-bracket sg-hud-bl" aria-hidden="true" />
        <div className="sg-hud-bracket sg-hud-br" aria-hidden="true" />

        <svg
          ref={svgRef}
          className="sardinia-globe-svg"
          viewBox={`0 0 ${VB} ${VB}`}
          role="img"
          aria-label="Interactive wireframe globe. Drag to spin, scroll to zoom. Sardinia marked, with an animated launch trajectory over the Mediterranean."
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}>

          <defs>
            {/* Just a very faint body wash so the sphere has a subtle
                lit-side hint. Wireframe reads as wireframe, but this keeps
                the orb from being invisible on the sky band. */}
            <radialGradient id="sg-sphere-fill" cx="40%" cy="36%" r="72%">
              <stop offset="0%"  stopColor="rgba(255,255,255,0.04)" />
              <stop offset="55%" stopColor="rgba(8,18,32,0.18)" />
              <stop offset="100%" stopColor="rgba(4,10,18,0.36)" />
            </radialGradient>
          </defs>

          <circle cx={CX} cy={CY} r={R} fill="url(#sg-sphere-fill)" />

          {ready && paths && (
            <>
              <path className="sg-graticule" d={paths.graticule} />

              {/* Intersection dots — tiny "sensor points" at graticule
                  crossings. Gives the wireframe its HUD texture. */}
              <g className="sg-grid-dots">
                {dots.map((p, i) => (
                  <circle key={i} cx={p[0]} cy={p[1]} r={0.9} />
                ))}
              </g>

              <path className="sg-land" d={paths.land} />
              <path className="sg-equator" d={paths.equator} />

              <g className="sg-overlay">
                <path className="sg-parallel" d={paths.p39} />
              </g>

              <g className="sg-overlay">
                <path className="sg-arc-trail" d={paths.arcFull} />
                <path className="sg-arc" d={arcPartial} />
                {arcHead && (
                  <circle className="sg-arc-head" cx={arcHead[0]} cy={arcHead[1]} r={3.4} />
                )}
              </g>
            </>
          )}

          {/* Outer ring ticks — decorative HUD cadence. */}
          <g className="sg-outer-ticks">
            {outerTicks.map((t, i) => (
              <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2}
                    className={t.strong ? 'strong' : ''} />
            ))}
          </g>

          {/* Sphere outline on top of everything */}
          <circle className="sg-sphere-outline" cx={CX} cy={CY} r={R} />

          {!ready && (
            <text className="sg-loading" x={CX} y={CY} textAnchor="middle">
              Loading atlas…
            </text>
          )}

          {markers && markers.sardinia.visible && (
            <g className="sg-overlay">
              <circle
                className="sg-pulse"
                cx={markers.sardinia.p[0]} cy={markers.sardinia.p[1]} r={6}
                style={{ transformOrigin: `${markers.sardinia.p[0]}px ${markers.sardinia.p[1]}px` }}
              />
              <circle
                className="sg-dot-accent"
                cx={markers.sardinia.p[0]} cy={markers.sardinia.p[1]} r={4}
              />
              <Label at={markers.sardinia.p} dx={22} dy={-26} anchor="start"
                     k="SARDINIA · 39.22° N" v="OLM operations" />
            </g>
          )}

          {markers && markers.splash.visible && (
            <g className="sg-overlay">
              <circle
                className="sg-splash-ring"
                cx={markers.splash.p[0]} cy={markers.splash.p[1]} r={6}
                style={{ transformOrigin: `${markers.splash.p[0]}px ${markers.splash.p[1]}px` }}
              />
              <circle className="sg-splash"
                      cx={markers.splash.p[0]} cy={markers.splash.p[1]} r={3} />
              <Label at={markers.splash.p} dx={18} dy={24} anchor="start"
                     k="~150 KM · SPLASH" v="Mediterranean" />
            </g>
          )}

          {/* Peer launch sites. Each has a back-hemisphere hit area that
              expands when active so it's easier to click. Trajectory +
              label appear only when the site is active. */}
          {siteRenders.map(s => {
            const isActive = activeSite === s.id;
            if (!s.visible) return null;
            return (
              <g key={s.id}
                 className={`sg-site sg-overlay ${isActive ? 'is-active' : ''}`}>
                {isActive && s.targetVisible && (
                  <>
                    <path className="sg-site-arc" d={s.arc} />
                    <circle className="sg-site-target"
                            cx={s.tp[0]} cy={s.tp[1]} r={2.6} />
                  </>
                )}
                {/* invisible larger hit area */}
                <circle className="sg-site-hit"
                        cx={s.p[0]} cy={s.p[1]} r={12}
                        onPointerDown={onSiteDown}
                        onClick={onSiteClick(s.id)} />
                <circle className="sg-site-ring"
                        cx={s.p[0]} cy={s.p[1]} r={isActive ? 6 : 4.5} />
                <circle className="sg-site-dot"
                        cx={s.p[0]} cy={s.p[1]} r={2.2} />
                {isActive && (
                  <Label at={s.p} dx={20} dy={-22} anchor="start"
                         k={s.name.toUpperCase()} v={s.corridor} />
                )}
              </g>
            );
          })}
        </svg>

        {/* Active-site info card \u2014 appears bottom-left with details. */}
        {activeSite && (() => {
          const s = SITES.find(x => x.id === activeSite);
          if (!s) return null;
          return (
            <div className="sg-sitecard" role="status">
              <div className="sg-sitecard-k">LAUNCH SITE</div>
              <div className="sg-sitecard-name">{s.name}</div>
              <div className="sg-sitecard-meta">{s.meta}</div>
              <div className="sg-sitecard-corridor">{s.corridor}</div>
              <button className="sg-sitecard-close"
                      onClick={() => setActiveSite(null)}
                      aria-label="Close">×</button>
            </div>
          );
        })()}

        {/* Zoom readout & hint — small, monospace, bottom-right. */}
        <div className="sg-readout" aria-hidden="true">
          <span className="sg-readout-k">ZOOM</span>
          <span className="sg-readout-v">{zoom.toFixed(2)}×</span>
          <span className="sg-readout-hint">scroll · drag</span>
        </div>
      </div>
    );
  }

  // Back-compat shim.
  function SardiniaGateway() { return <SardiniaGlobe />; }

if (typeof window !== "undefined") {
  Object.assign(window, { SardiniaGlobe, SardiniaGateway });
}

export { SardiniaGlobe, SardiniaGateway };
