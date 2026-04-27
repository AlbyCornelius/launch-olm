export const EARTH_RADIUS_KM = 6371;

const HIGH_EARTH_ALTITUDE_KM = 18200;
const DESCENT_ALTITUDE_KM = 1020;

export const altitudeToDistance = (altitudeKm) => 1 + altitudeKm / EARTH_RADIUS_KM;

// ---------------------------------------------------------------------------
// Legacy exports — kept for backwards compatibility with current location-stage.js.
// New code should read from LOCATION_REGISTRY below.
// ---------------------------------------------------------------------------

export const LOCATIONS = {
  sardiniaFocus: {
    id: "sardinia-focus",
    label: "Sardinia",
    lon: 9.25,
    lat: 39.65,
    status: "",
    summary: "Click to descend toward the Sardinia operations view."
  }
};

export const CAMERA_PRESETS = {
  /* Default orbit pose — the very first frame the user sees, and
     the camera position the page returns to after zooming out from
     a stage. Tuned April 2026 by user direction:

     Originally this was centered on Sardinia (9.25°E, 39.65°N)
     since Sardinia is the home base. The framing was perfect for
     showcasing Sardinia, but it placed CSG Kourou (52°W, 5°N) on
     the visible western limb, which (combined with the new stricter
     marker-visibility threshold) still occasionally let the Kourou
     etiquette flicker on at the edge of frame.

     Recentering the orbit on (13.25°E, 10.87°N) — central Africa
     just above the equator — accomplishes two things:
     • Sardinia sits in the upper-left of the visible disc, still
       clearly identifiable as a marker, but no longer dominating.
     • Kourou is now firmly off the visible hemisphere (great-circle
       distance from the new anchor ≈ ~73°, dot ≈ 0.30 — well below
       the 0.55 threshold), so its etiquette is reliably hidden in
       the default pose. The user has to drag west to bring South
       America into clear view, which is the intended affordance.

     `returnOrbit` mirrors `orbitStart` so the camera returns to the
     same composition after a Sardinia/Kourou stage zoom-out.

     Distance / altitude unchanged — the user only adjusted lon/lat
     when freezing the new default frame. */
  orbitStart: {
    lon: 13.25,
    lat: 10.87,
    altitudeKm: HIGH_EARTH_ALTITUDE_KM,
    distance: altitudeToDistance(HIGH_EARTH_ALTITUDE_KM)
  },
  descentEnd: {
    lon: 9.4333,
    lat: 39.6,
    altitudeKm: DESCENT_ALTITUDE_KM,
    distance: altitudeToDistance(DESCENT_ALTITUDE_KM)
  },
  returnOrbit: {
    lon: 13.25,
    lat: 10.87,
    altitudeKm: HIGH_EARTH_ALTITUDE_KM,
    distance: altitudeToDistance(HIGH_EARTH_ALTITUDE_KM)
  }
};

export const VIEW_STATES = {
  ORBIT: "orbit",
  DESCENT: "sardinia-descent",
  REGION_VIEW: "region-view",
  SARDINIA_VIEW: "sardinia-view",
  RETURNING: "return-orbit"
};

// ---------------------------------------------------------------------------
// LOCATION REGISTRY — the expandable, data-driven location system.
//
// Each entry is a globe marker. Each marker has a staged descent chain.
// Adding a new explorable point = adding an entry here.
// ---------------------------------------------------------------------------

export const LOCATION_REGISTRY = [
  {
    id: "sardinia",
    label: "Sardinia",
    lon: 9.25,
    lat: 39.65,
    status: "",
    summary: "Click to descend toward the Sardinia operations view.",

    // Descent camera target (where the camera aims during the initial drop)
    descent: {
      targetLon: 9.25,
      targetLat: 39.65,
      altitudeKm: DESCENT_ALTITUDE_KM,
      distance: altitudeToDistance(DESCENT_ALTITUDE_KM),
      duration: 2550,
      pulseIntensity: 0.64
    },

    stages: [
      // --- Stage 0: Mediterranean regional approach ---
      {
        id: "region",
        mode: "region-view",
        label: "Mediterranean approach",
        hud: {
          readout: "Mediterranean",
          range: "Sardinia vector",
          copy: "Click Sardinia to continue from the regional approach into the island view."
        },
        panel: {
          kicker: "Mediterranean approach",
          title: "Regional approach.",
          body: "A first high-altitude pass over the Mediterranean and Tyrrhenian context. Click Sardinia to continue.",
          backLabel: null
        },
        entry: { duration: 1320, durationFromNav: 1500, pulseIntensity: 0.34, pulseIntensityFromEntry: 0.38 },
        ground: {
          planeWidth: 4.78,
          planeHeight: 3.18,
          bounds: { minLon: -4, maxLon: 22, minLat: 31, maxLat: 48 },
          sourceBounds: { minLon: -9, maxLon: 23, minLat: 26, maxLat: 47 },
          surfaceScale: 2.18,
          segments: { width: 196, height: 132 }
        },
        imagery: "./geo/imagery/mediterranean-s2cloudless-2017-overscan.jpg",
        textureTuning: { displacementScale: 0.02, shininess: 24, specular: 0x253f4c, maxWidth: 2048 },
        camera: {
          desktop: { position: [0.02, -1.42, 6.18], lookAt: [0, 0.02, 0], fov: 38 },
          mobile: { position: [0.02, -1.36, 5.18], lookAt: [0, 0.02, 0], fov: 43 }
        },
        driftStrength: 0.16,
        hideEarth: true,
        targets: [
          {
            id: "sardinia-region-target",
            label: "Sardinia",
            lon: 9.25,
            lat: 39.65,
            detail: "",
            nextStageIndex: 1,
            pinRadius: 0.038,
            hitRadius: 0.16
          }
        ]
      },

      // --- Stage 1: Sardinia island overview ---
      {
        id: "sardinia",
        mode: "sardinia-view",
        label: "Sardinia overview",
        hud: {
          readout: "Sardinia",
          range: "island view",
          copy: "Sardinia and surrounding sea."
        },
        panel: {
          kicker: "Sardinia",
          title: "Island overview.",
          body: "The sandbox narrows to Sardinia and its surrounding sea.",
          backLabel: "Step back"
        },
        entry: { duration: 2300, durationFromNav: 2300, pulseIntensity: 0.42 },
        ground: {
          planeWidth: 4.14,
          planeHeight: 3.08,
          bounds: { minLon: 7.56, maxLon: 10.56, minLat: 38.26, maxLat: 41.46 },
          sourceBounds: { minLon: 6, maxLon: 12.1, minLat: 37.2, maxLat: 42.6 },
          surfaceScale: 1.44,
          segments: { width: 220, height: 170 }
        },
        imagery: "./geo/imagery/sardinia-s2cloudless-2017-overscan.jpg",
        textureTuning: { displacementScale: 0.06, shininess: 18, specular: 0x203744, maxWidth: 2304 },
        camera: {
          desktop: { position: [0.02, -0.82, 6.18], lookAt: [0, -0.08, 0], fov: 39 },
          mobile: { position: [0.02, -0.9, 6.42], lookAt: [0, -0.08, 0], fov: 42 }
        },
        driftStrength: 0.18,
        hideEarth: false,
        targets: [
          {
            id: "tortoli",
            label: "Tortoli",
            lon: 9.704,
            lat: 39.936,
            detail: "",
            pinRadius: 0.026,
            hitRadius: 0.11
          },
          {
            id: "alpha",
            label: "Zona Alpha",
            lon: 9.653,
            lat: 39.592,
            detail: "",
            pinRadius: 0.026,
            hitRadius: 0.11
          },
          {
            id: "cagliari-elmas",
            label: "Cagliari Elmas",
            lon: 9.074,
            lat: 39.259,
            detail: "",
            pinRadius: 0.026,
            hitRadius: 0.11
          }
        ]
      }
    ]
  },

  // ----- Secondary location: Kourou / CSG -----
  {
    id: "kourou",
    // Available in v1 — CSG is an OLM-relevant location
    label: "CSG Kourou Spaceport",
    lon: -52.7686,
    lat: 5.236,
    status: "",
    summary: "Centre Spatial Guyanais — Europe's spaceport.",

    descent: {
      targetLon: -52.7686,
      targetLat: 5.236,
      altitudeKm: DESCENT_ALTITUDE_KM,
      distance: altitudeToDistance(DESCENT_ALTITUDE_KM),
      duration: 2550,
      flightMode: "straight",
      pulseIntensity: 0.64
    },

    stages: [
      {
        id: "kourou-site",
        mode: "kourou-site-view",
        label: "CSG launch complex",
        hud: {
          readout: "Kourou / CSG",
          range: "ALT 180 KM",
          copy: "Centre Spatial Guyanais — Europe's access to space."
        },
        panel: {
          kicker: "Kourou / CSG",
          title: "Europe's spaceport.",
          body: "The Centre Spatial Guyanais near Kourou, French Guiana. Launch operations, telemetry, and range data will be surfaced here.",
          backLabel: null
        },
        entry: { duration: 2300, durationFromNav: 2300, pulseIntensity: 0.44 },
        ground: {
          planeWidth: 4.42,
          planeHeight: 3.16,
          bounds: { minLon: -53.42, maxLon: -52.08, minLat: 4.62, maxLat: 5.58 },
          sourceBounds: { minLon: -53.42, maxLon: -52.08, minLat: 4.62, maxLat: 5.58 },
          anchor: { lon: -52.7686, lat: 5.236 },
          surfaceScale: 1.56,
          segments: { width: 220, height: 168 }
        },
        imagery: "./geo/imagery/kourou-s2cloudless-2017-overscan.jpg",
        textureTuning: { displacementScale: 0.052, shininess: 24, specular: 0x203846 },
        camera: {
          desktop: { position: [-0.03, -0.48, 3.62], lookAt: [-0.05, 0.46, 0], fov: 31 },
          mobile: { position: [-0.02, -0.44, 3.96], lookAt: [-0.05, 0.42, 0], fov: 35 }
        },
        driftStrength: 0.14,
        hideEarth: true,
        targets: [
          {
            id: "kourou-site-pin",
            label: "CSG Kourou Spaceport",
            lon: -52.7686,
            lat: 5.236,
            detail: "",
            pinRadius: 0.032,
            hitRadius: 0.13
          }
        ]
      }
    ]
  }
];

// ---------------------------------------------------------------------------
// Registry helpers
// ---------------------------------------------------------------------------

export function getLocationById(id) {
  return LOCATION_REGISTRY.find((loc) => loc.id === id) || null;
}

export function getOrbitLocations() {
  return LOCATION_REGISTRY
    .filter((loc) => !loc.hidden)
    .map(({ id, label, lon, lat, status, summary }) => ({ id, label, lon, lat, status, summary }));
}

export function findLocationByMode(mode) {
  for (const loc of LOCATION_REGISTRY) {
    const stageIndex = loc.stages.findIndex((s) => s.mode === mode);
    if (stageIndex >= 0) return { location: loc, stageIndex, stage: loc.stages[stageIndex] };
  }
  return null;
}

export function isRegisteredGroundMode(mode) {
  return LOCATION_REGISTRY.some((loc) => loc.stages.some((s) => s.mode === mode));
}
