import * as THREE from "./vendor/three/three.module.js";
import {
  CAMERA_PRESETS,
  EARTH_RADIUS_KM,
  LOCATIONS,
  VIEW_STATES,
  LOCATION_REGISTRY,
  getLocationById,
  findLocationByMode,
  isRegisteredGroundMode,
  getOrbitLocations
} from "./location-data.js?v=20260427-orbit-ui-return1";

const ASSETS = {
  earthColor: new URL("./textures/earth_atmos_2048.jpg", import.meta.url).href
};

const OWNED_GEO_IMAGERY = {
  region: new URL("./geo/imagery/mediterranean-s2cloudless-2017-overscan.jpg", import.meta.url).href,
  sardinia: new URL("./geo/imagery/sardinia-s2cloudless-2017-overscan.jpg", import.meta.url).href,
  "kourou-site": new URL("./geo/imagery/kourou-s2cloudless-2017-overscan.jpg", import.meta.url).href
};
const ORBIT_MIN_DISTANCE = CAMERA_PRESETS.orbitStart.distance;
const ORBIT_MAX_ALTITUDE_KM = 35680;
const ORBIT_MAX_DISTANCE = altitudeKmToDistance(ORBIT_MAX_ALTITUDE_KM);
const DRAG_DEG_PER_PX = 0.145;
const DRAG_LAT_FACTOR = 0.92;
const ORBIT_LAT_LIMIT = 89;
const ORBIT_ROLL_LIMIT = 10;
const VELOCITY_DECAY = 0.952;
const MAX_SPIN_VELOCITY = 0.128;
const MAX_TILT_VELOCITY = 0.112;
const MAX_ROLL_VELOCITY = 0.018;
/* Marker visibility threshold — dot product between the location's
   surface normal and the camera direction. Higher = stricter (the
   marker has to be more centered on the visible hemisphere before
   its label shows).

   Tuning history:
   • 0.10 — original; markers visible all the way out to the limb (~84°)
   • 0.30 — first tighten; still showed limb-adjacent labels too eagerly
   • 0.55 — current; ~57° cone from sub-camera point, requires the
            marker to be solidly toward the center of the visible face
            before appearing.

   Reference points at the default orbit anchor (lon 9.25°E, lat 39.65°N):
     • Sardinia (~9°E, 40°N)  → dot ≈ 1.0   (always visible, anchor)
     • CSG Kourou (~52°W, 5°N) → dot ≈ 0.44  (excluded at 0.55, as the
       user wants Kourou treated as out-of-frame in the default pose
       to keep the initial composition uncluttered).

   Picking, hover and click logic share this threshold so users can
   only target what their eye treats as clearly in frame. */
const TARGET_VISIBLE_DOT = 0.55;
/* Labels use a stricter cone than marker visibility. This keeps limb markers
   available as visual references while preventing edge labels from cluttering
   the default composition or receiving keyboard focus while visually hidden. */
const ORBIT_LABEL_VISIBLE_DOT = 0.68;
const SCROLL_HANDOFF_VIEWPORT_FACTOR = 0.72;
const REDUCED_MOTION = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || false;
const ORBIT_CAMERA_ANCHOR = {
  lon: CAMERA_PRESETS.orbitStart.lon,
  lat: CAMERA_PRESETS.orbitStart.lat
};
// Globe position: slightly right, raised higher so equatorial points are visible
const ORBIT_RIGHT_LOOK_TARGET = new THREE.Vector3(-0.82, 0.38, 0);
const ORBIT_CENTER_LOOK_TARGET = new THREE.Vector3(-0.06, 0.08, 0);
const ORBIT_RIGHT_LOOK_TARGET_MOBILE = new THREE.Vector3(-0.54, 0.22, 0);
const ORBIT_CENTER_LOOK_TARGET_MOBILE = new THREE.Vector3(-0.02, 0.04, 0);

if ("scrollRestoration" in window.history) {
  window.history.scrollRestoration = "manual";
}

/* ───────── Session persistence + entry choreography ─────────
   We want first arrival in a session (hard refresh / new tab) to play
   the entry choreography — sky cross-fade + globe gliding in from the
   right — but subsequent navigations away and back should drop the
   user exactly where they left off in orbit. Sessionstorage scopes
   that to the tab; closing it resets and the entry plays again.

   What we persist:
     • state.camera (lon/lat/distance/roll) — only while the user is
       in pure orbit. Descent / Returning / ground views are transient
       and we deliberately don't try to rehydrate them — too many
       moving timers / dynamic targets, and the value to the user of
       landing back at their orbit anchor is most of the benefit.
     • state.scrollProgress — so the page-scroll offset is preserved.

   How it gets used:
     • On init, if a saved camera is present we skip the entry phase
       and rehydrate immediately.
     • If not, we spawn the camera off-axis west and animate to
       orbitStart while a CSS class on <html> drives the sky/title
       fade-in. */
const SESSION_KEY_CAMERA = "olm:location:camera";
const SESSION_KEY_SCROLL = "olm:location:scrollProgress";

function loadSessionCamera() {
  try {
    const raw = window.sessionStorage?.getItem(SESSION_KEY_CAMERA);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Validate — if any field is missing or NaN, ignore the saved
    // state and let the entry play. Cheap insurance against schema
    // changes between deploys.
    if (
      typeof parsed?.lon === "number" && Number.isFinite(parsed.lon) &&
      typeof parsed?.lat === "number" && Number.isFinite(parsed.lat) &&
      typeof parsed?.distance === "number" && Number.isFinite(parsed.distance)
    ) {
      return {
        lon: parsed.lon,
        lat: parsed.lat,
        distance: parsed.distance,
        roll: typeof parsed.roll === "number" ? parsed.roll : 0
      };
    }
  } catch (e) { /* sessionStorage disabled / quota / parse error — fall through */ }
  return null;
}

function saveSessionCamera() {
  // Only persist while in pure orbit. During descent/return/ground we
  // leave the last orbit value intact so the user lands back there
  // when they re-open the page mid-flight.
  if (state.mode !== VIEW_STATES.ORBIT) return;
  if (!state.camera) return;
  try {
    window.sessionStorage?.setItem(SESSION_KEY_CAMERA, JSON.stringify({
      lon: state.camera.lon,
      lat: state.camera.lat,
      distance: state.camera.distance,
      roll: state.camera.roll || 0
    }));
    if (typeof state.scrollProgress === "number") {
      window.sessionStorage?.setItem(SESSION_KEY_SCROLL, String(state.scrollProgress));
    }
  } catch (e) { /* ignore — non-persistent fallback is fine */ }
}

const locationStage = document.querySelector(".location-stage");
const stage = document.getElementById("stage");
const labels = document.getElementById("labels");
const zoomIn = document.getElementById("zoomIn");
const zoomOut = document.getElementById("zoomOut");
const zoomThumb = document.getElementById("zoomThumb");
const modeReadout = document.getElementById("modeReadout");
const rangeReadout = document.getElementById("rangeReadout");
const sitePanel = document.getElementById("sitePanel");
const panelKicker = document.getElementById("panelKicker");
const panelTitle = document.getElementById("panelTitle");
const panelBody = document.getElementById("panelBody");
const backPhase = document.getElementById("backPhase");
const returnOrbit = document.getElementById("returnOrbit");
const siteHeader = document.querySelector(".site-header");
const navToggle = document.querySelector(".nav-toggle");
const mobileNavDrawer = document.getElementById("mobile-nav-drawer");
const mobileNavClose = document.querySelector(".mobile-nav-close");
const mobileNavScrim = document.querySelector("[data-nav-scrim]");

const state = {
  width: 1,
  height: 1,
  mode: VIEW_STATES.ORBIT,
  camera: { ...CAMERA_PRESETS.orbitStart, roll: 0 },
  drag: null,
  velocity: { lon: 0, lat: 0, roll: 0 },
  lastInteraction: performance.now(),
  movedDuringPointer: 0,
  transition: null,
  scrollLockUntil: 0,
  scrollProgress: 0,
  assets: null,
  activeLocationId: null,
  activeStageIndex: -1,
  descentFlight: null,
  groundStage: null,
  groundTransition: null,
  groundDrift: {
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    lastMove: performance.now()
  },
  groundMounted: false,
  lastFrame: performance.now(),
  returnToken: 0
};

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x000000, 0.024);

const camera = new THREE.PerspectiveCamera(34, 1, 0.01, 120);
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true,
  powerPreference: "high-performance"
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.26;
stage.appendChild(renderer.domElement);

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const interactive = [];
const htmlLabels = [];

const earthGroup = new THREE.Group();
earthGroup.rotation.order = "YXZ";
let groundAdapter;
scene.add(earthGroup);

const ambient = new THREE.AmbientLight(0xd8ecff, 1.18);
scene.add(ambient);
// Sun and rim lights inside earthGroup so illumination stays fixed
// relative to Earth's surface when the user drags/rotates the globe
const sun = new THREE.DirectionalLight(0xffffff, 3.55);
sun.position.set(-5.2, 2.4, 4.4);
const rim = new THREE.DirectionalLight(0x7ccfff, 1.65);
rim.position.set(4.8, -1.2, -3.8);
earthGroup.add(sun, rim);

let earth;
let atmosphere;
let atmosphereGlow;
const orbitMarkers = [];
const groundImageCache = new Map();
const groundImagePromises = new Map();
const groundSurfaceCache = new Map();
const groundSurfacePromises = new Map();
let animationFrame = null;
let stageInViewport = true;
let forceRenderUntil = performance.now() + 1800;

function wakeRender(duration = 900) {
  forceRenderUntil = Math.max(forceRenderUntil, performance.now() + duration);
  if (animationFrame == null) {
    animationFrame = requestAnimationFrame(animate);
  }
}

function shouldRenderFrame(now = performance.now()) {
  if (document.visibilityState === "hidden") return false;
  return (
    stageInViewport ||
    state.drag ||
    state.transition ||
    state.descentFlight ||
    state.groundTransition ||
    state.scrollLockUntil > now ||
    now < forceRenderUntil
  );
}

function createGroundRenderer() {
  return new SelfHostedTerrainGroundRenderer();
}

async function init() {
  initSiteChrome();
  document.documentElement.dataset.mode = state.mode;

  /* Try to rehydrate a previous orbit camera from this session.
     If we find one the user is mid-session — we drop them back at
     their last position with no entry choreography. If not, stamp
     the doc with data-entry="playing" so the page CSS can pre-hide
     the title and show the dawn-gradient sky, and spawn the camera
     off-axis west so the entry animation has somewhere to glide
     in from. */
  const restoredCamera = loadSessionCamera();
  let runEntry = false;
  if (restoredCamera) {
    state.camera = { ...CAMERA_PRESETS.orbitStart, ...restoredCamera };
    document.documentElement.dataset.entry = "restored";
    const savedScroll = parseFloat(window.sessionStorage?.getItem(SESSION_KEY_SCROLL) || "0");
    state.scrollProgress = Number.isFinite(savedScroll) ? clamp(savedScroll, 0, 1) : 0;
  } else {
    // First arrival in this session — entry plays.
    document.documentElement.dataset.entry = "playing";
    state.camera = { ...CAMERA_PRESETS.orbitStart, roll: 0 };
    state.scrollProgress = 0;
    /* Pre-stamp a large negative entry offset on state so the FIRST
       paint already shows the globe pushed off-screen right. The
       entry animator below eases this value back to 0. The choice
       of -2.6 was tuned empirically — orbitStart's natural look
       target X is around -0.82, and at distance 1.x the camera FOV
       is roughly ±0.6 in NDC-equivalent units, so -2.6 puts the
       sphere safely past the right edge with margin to glide. */
    state.entryLookOffset = -2.6;
    runEntry = true;
  }
  forceStageTop();
  setCameraFromGeo(state.camera);
  state.assets = preloadSceneAssets();
  groundAdapter = createGroundRenderer();
  await createEarth(state.assets.textures);

  resize();
  bindEvents();
  updateHud();
  updateSimpleClock();
  window.setInterval(updateSimpleClock, 1000);
  wakeRender(1800);
  // Show scene immediately — don't wait for textures
  renderer.render(scene, camera);
  preloadGroundImage("region");
  preloadGroundImage("sardinia");
  scheduleIdleWork(() => preloadGroundImage("kourou-site"), 420, 2600);

  /* Drive the entry animation. We don't use animateCamera here —
     the camera itself stays at orbitStart for the duration; what
     animates is state.entryLookOffset (read by getOrbitLookTarget),
     which biases the camera's look target so the globe slides in
     from the right edge of the screen. setCameraFromGeo is invoked
     every frame inside animate(), so we just mutate state and the
     render loop picks it up. */
  if (runEntry) {
    const startOffset = state.entryLookOffset;
    const duration = REDUCED_MOTION ? 0 : 1100;
    const startTime = performance.now();
    const tick = (now) => {
      const t = clamp((now - startTime) / Math.max(1, duration), 0, 1);
      const k = easeOutCubic(t);
      state.entryLookOffset = startOffset * (1 - k);
      setCameraFromGeo(state.camera); // re-apply now that look target moved
      updateHud(); // refresh --globe-screen-x so chrome tracks during entry
      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        state.entryLookOffset = 0;
        document.documentElement.dataset.entry = "settled";
        // First post-entry persistence — saves the rest pose so an
        // immediate refresh during the first 100ms after settle still
        // lands the user back at orbitStart.
        saveSessionCamera();
      }
    };
    requestAnimationFrame(tick);
  }

  // Persist the camera as soon as we're idle so an immediate refresh
  // before any user interaction still lands back here. We re-save on
  // every pointerup / wheel-settle / mode change too (wired below).
  window.addEventListener("beforeunload", saveSessionCamera);
  // visibilitychange covers the tab-hide / mobile-background cases
  // beforeunload doesn't reliably fire on (Safari, mobile Chrome).
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") saveSessionCamera();
  });

  /* Dev helper: window.replayLocationEntry() clears the saved
     session camera and reloads. Surfaced on window so it can be
     called from the console while iterating on the choreography
     (the entry only plays on a fresh session, which is otherwise
     a tab-close / private-window dance to test). */
  window.replayLocationEntry = () => {
    try {
      window.sessionStorage?.removeItem(SESSION_KEY_CAMERA);
      window.sessionStorage?.removeItem(SESSION_KEY_SCROLL);
    } catch (e) {}
    window.location.reload();
  };
}

function updateSimpleClock() {
  const readout = document.getElementById("timeReadout");
  if (readout) readout.textContent = getTimeHudLabel(new Date());
}

function preloadSceneAssets() {
  // First paint must not wait on network. The Earth starts with procedural
  // materials and upgrades as same-origin assets arrive.
  return { textures: {} };
}

function scheduleIdleWork(task, delay = 0, timeout = 1800) {
  window.setTimeout(() => {
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(() => task(), { timeout });
    } else {
      task();
    }
  }, delay);
}

function preloadGroundImage(stageId) {
  const url = OWNED_GEO_IMAGERY[stageId];
  if (!url) return Promise.resolve(null);
  if (groundImageCache.has(stageId)) return Promise.resolve(groundImageCache.get(stageId));
  if (groundImagePromises.has(stageId)) return groundImagePromises.get(stageId);
  const promise = loadImageEventually(url)
    .then((image) => {
      groundImageCache.set(stageId, image);
      return image;
    })
    .catch((error) => {
      console.warn(`[OLM location] Local ${stageId} imagery unavailable; generated fallback remains active.`, error);
      return null;
    });
  groundImagePromises.set(stageId, promise);
  return promise;
}

function preloadLocationImages(locationOrId) {
  const location = typeof locationOrId === "string" ? getLocationById(locationOrId) : locationOrId;
  if (!location) return Promise.resolve([]);
  return Promise.all(location.stages.map((stageConfig) => prepareGroundSurface(stageConfig.id)));
}

function prepareGroundSurface(stageId) {
  if (groundSurfaceCache.has(stageId)) return Promise.resolve(groundSurfaceCache.get(stageId));
  if (groundSurfacePromises.has(stageId)) return groundSurfacePromises.get(stageId);
  const promise = preloadGroundImage(stageId).then((image) => {
    if (!image) return null;
    const prepared = {
      surface: createOwnedStageTexture(stageId, image),
      backdrop: createImageBackdropTexture(stageId, image)
    };
    groundSurfaceCache.set(stageId, prepared);
    return prepared;
  });
  groundSurfacePromises.set(stageId, promise);
  return promise;
}

function applyCachedStageImagery(stageId) {
  if (!groundAdapter || !state.groundMounted) return false;
  if (groundAdapter.hasStageImagery?.(stageId)) return true;
  const prepared = groundSurfaceCache.get(stageId);
  if (!prepared) return false;
  groundAdapter.applyPreparedStageImagery(stageId, prepared);
  return true;
}

function mountGroundRenderer() {
  if (!groundAdapter || state.groundMounted) return;
  groundAdapter.mount(scene);
  groundAdapter.hide();
  state.groundMounted = true;
}

async function createEarth(preloaded = {}) {
  const earthMaterial = new THREE.MeshBasicMaterial({
    map: preloaded.earthColor || createProceduralEarthTexture(),
    color: 0xffffff
  });

  earth = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), earthMaterial);
  earth.rotation.y = -Math.PI / 2;
  earthGroup.add(earth);

  atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.052, 80, 56),
    createAtmosphereMaterial()
  );
  earthGroup.add(atmosphere);

  atmosphereGlow = new THREE.Mesh(
    new THREE.SphereGeometry(1.018, 80, 56),
    new THREE.MeshBasicMaterial({
      color: 0x8ed8ff,
      transparent: true,
      opacity: 0.055,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  earthGroup.add(atmosphereGlow);

  for (const loc of LOCATION_REGISTRY) {
    if (loc.hidden) continue; // skip hidden dev fixtures
    const markerItem = { id: loc.id, label: loc.label, lon: loc.lon, lat: loc.lat, status: loc.status, summary: loc.summary };
    const marker = createOrbitMarker(markerItem);
    earthGroup.add(marker.group);
    interactive.push(marker.hit);
    orbitMarkers.push(marker);
    addHtmlLabel({
      mode: "orbit",
      label: loc.label,
      detail: loc.status,
      getWorldPosition: () => marker.group.getWorldPosition(new THREE.Vector3()),
      action: () => {
        if (isOrbitMode() && isLocationFacingCamera(loc.lon, loc.lat)) {
          startDescent(markerItem);
        }
      }
    });
  }

  queuePhotorealEarthTextures(preloaded, earthMaterial);
}

function bindEvents() {
  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  renderer.domElement.addEventListener("pointermove", onPointerMove);
  renderer.domElement.addEventListener("pointerup", onPointerUp);
  renderer.domElement.addEventListener("pointercancel", endDrag);
  renderer.domElement.addEventListener("pointerleave", resetGroundPointer);
  locationStage.addEventListener("wheel", onWheel, { passive: false });
  zoomIn.addEventListener("click", () => zoomBy(-0.34, { animated: true }));
  zoomOut.addEventListener("click", () => zoomBy(0.42, { animated: true, recenter: true }));
  backPhase.addEventListener("click", stepBackPhase);
  returnOrbit.addEventListener("click", returnToOrbitView);
  // Right-click to step back one stage when in ground/low-altitude mode
  locationStage.addEventListener("contextmenu", (event) => {
    if (isGroundMode()) {
      event.preventDefault();
      stepBackPhase();
    }
  });
  window.addEventListener("resize", resize);
  window.addEventListener("scroll", updateHeaderChrome, { passive: true });
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      stageInViewport = entries.some((entry) => entry.isIntersecting);
      if (stageInViewport) wakeRender(1200);
    }, { rootMargin: "520px 0px" });
    observer.observe(locationStage);
  }
  updateHeaderChrome();
}

function initSiteChrome() {
  if (!siteHeader || !navToggle || !mobileNavDrawer) return;
  const closeNav = () => {
    siteHeader.classList.remove("nav-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Open menu");
    mobileNavDrawer.classList.remove("open");
    mobileNavDrawer.hidden = true;
    if (mobileNavScrim) mobileNavScrim.hidden = true;
    document.body.style.overflow = "";
  };
  const openNav = () => {
    siteHeader.classList.add("nav-open");
    navToggle.setAttribute("aria-expanded", "true");
    navToggle.setAttribute("aria-label", "Close menu");
    mobileNavDrawer.hidden = false;
    requestAnimationFrame(() => mobileNavDrawer.classList.add("open"));
    if (mobileNavScrim) mobileNavScrim.hidden = false;
    document.body.style.overflow = "hidden";
  };
  navToggle.addEventListener("click", () => {
    if (siteHeader.classList.contains("nav-open")) closeNav();
    else openNav();
  });
  mobileNavClose?.addEventListener("click", closeNav);
  mobileNavScrim?.addEventListener("click", closeNav);
  mobileNavDrawer.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeNav);
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeNav();
  });
  window.addEventListener("resize", () => {
    if (!isCompactViewport()) closeNav();
  });
}

function onPointerDown(event) {
  if (event.button !== 0) return;
  if (!isOrbitMode() && !isGroundClickableMode()) return;
  wakeRender(1400);
  focusStage({ immediate: true });
  state.transition = null;
  state.drag = {
    x: event.clientX,
    y: event.clientY,
    lastX: event.clientX,
    lastY: event.clientY,
    lon: state.camera.lon,
    lat: state.camera.lat,
    roll: state.camera.roll || 0,
    t: performance.now()
  };
  state.velocity.lon = 0;
  state.velocity.lat = 0;
  state.velocity.roll = 0;
  state.movedDuringPointer = 0;
  state.lastInteraction = performance.now();
  renderer.domElement.setPointerCapture?.(event.pointerId);
}

function onPointerMove(event) {
  wakeRender(500);
  if (isGroundMode()) updateGroundPointer(event);
  if (!state.drag || !isOrbitMode()) return;
  event.preventDefault?.();
  const samples = typeof event.getCoalescedEvents === "function" ? event.getCoalescedEvents() : [event];
  for (const sample of samples.length ? samples : [event]) {
    applyOrbitDragSample(sample.clientX, sample.clientY, sample.timeStamp || performance.now());
  }
  setCameraFromGeo(state.camera);
}

function applyOrbitDragSample(clientX, clientY, sampleTime) {
  const dx = clientX - state.drag.lastX;
  const dy = clientY - state.drag.lastY;
  const totalDx = clientX - state.drag.x;
  const totalDy = clientY - state.drag.y;
  state.movedDuringPointer = Math.max(state.movedDuringPointer, Math.hypot(totalDx, totalDy));
  if (Math.abs(dx) + Math.abs(dy) < 0.01) return;

  const distanceScale = clamp(Math.sqrt(state.camera.distance / CAMERA_PRESETS.orbitStart.distance), 0.78, 1.18);
  const pointerX = clamp((state.drag.lastX / Math.max(1, state.width)) * 2 - 1, -1, 1);
  const pointerY = clamp(1 - (state.drag.lastY / Math.max(1, state.height)) * 2, -1, 1);
  const edgeDamping = clamp(1 - Math.hypot(pointerX, pointerY) * 0.12, 0.84, 1);
  const scale = DRAG_DEG_PER_PX * distanceScale * edgeDamping;
  const nextLon = state.camera.lon - dx * scale;
  const nextLat = clamp(state.camera.lat + dy * scale * DRAG_LAT_FACTOR, -ORBIT_LAT_LIMIT, ORBIT_LAT_LIMIT);
  const rollIntent = (dy * pointerX - dx * pointerY) * scale * 0.055;
  const nextRoll = clamp(lerp(state.camera.roll || 0, rollIntent, 0.18), -ORBIT_ROLL_LIMIT, ORBIT_ROLL_LIMIT);
  const now = performance.now();
  const dt = Math.max(8, Math.min(42, sampleTime ? Math.abs(sampleTime - state.drag.t) : now - state.drag.t));
  const instantLon = clamp((nextLon - state.camera.lon) / dt, -MAX_SPIN_VELOCITY, MAX_SPIN_VELOCITY);
  const instantLat = clamp((nextLat - state.camera.lat) / dt, -MAX_TILT_VELOCITY, MAX_TILT_VELOCITY);
  const instantRoll = clamp((nextRoll - (state.camera.roll || 0)) / dt, -MAX_ROLL_VELOCITY, MAX_ROLL_VELOCITY);

  state.velocity.lon = lerp(state.velocity.lon, instantLon, 0.84);
  state.velocity.lat = lerp(state.velocity.lat, instantLat, 0.8);
  state.velocity.roll = lerp(state.velocity.roll || 0, instantRoll, 0.45);
  state.camera.lon = nextLon;
  state.camera.lat = nextLat;
  state.camera.roll = nextRoll;
  state.drag.lastX = clientX;
  state.drag.lastY = clientY;
  state.drag.t = now;
}

function onPointerUp(event) {
  const shouldSelect = event.button === 0;
  if (state.drag) {
    renderer.domElement.releasePointerCapture?.(event.pointerId);
  }
  const moved = Math.max(
    state.movedDuringPointer,
    state.drag ? Math.hypot(event.clientX - state.drag.x, event.clientY - state.drag.y) : 0
  );
  endDrag();
  if (shouldSelect && moved < 6 && (isOrbitMode() || isGroundClickableMode())) {
    selectAt(event.clientX, event.clientY);
  }
}

function endDrag() {
  state.drag = null;
  state.lastInteraction = performance.now();
  // Persist orbit pose after the user releases — sessionStorage write
  // is a no-op outside ORBIT mode (saveSessionCamera guards itself).
  saveSessionCamera();
}

function updateGroundPointer(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  const nx = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
  const ny = ((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
  const edgeX = Math.max(0, Math.abs(nx) - 0.38) / 0.62;
  const edgeY = Math.max(0, Math.abs(ny) - 0.38) / 0.62;
  state.groundDrift.targetX = clamp(Math.sign(nx) * edgeX, -1, 1);
  state.groundDrift.targetY = clamp(Math.sign(ny) * edgeY, -1, 1);
  state.groundDrift.lastMove = performance.now();
}

function resetGroundPointer() {
  state.groundDrift.targetX = 0;
  state.groundDrift.targetY = 0;
}

function onWheel(event) {
  const delta = normalizeWheelDelta(event);
  if (!isOrbitMode()) return;
  if (delta < 0 && window.scrollY > 2) return;
  const canExitToPage = delta > 0 && state.camera.distance >= ORBIT_MAX_DISTANCE - 0.02 && !state.transition;
  if (canExitToPage) return;

  event.preventDefault();
  focusStage({ immediate: true });
  state.transition = null;
  wakeRender(700);
  zoomBy(delta, { animated: false, source: "wheel" });
}

function zoomBy(delta, options = {}) {
  if (!isOrbitMode()) return;
  state.lastInteraction = performance.now();
  const from = { ...state.camera };
  const targetDistance = clamp(state.camera.distance + delta, ORBIT_MIN_DISTANCE, ORBIT_MAX_DISTANCE);
  const isZoomOut = delta > 0;
  const shouldRecenter = options.recenter && isZoomOut;
  const to = {
    ...state.camera,
    distance: targetDistance,
    lon: shouldRecenter ? state.camera.lon + clamp(delta * 14, 3, 8) : state.camera.lon,
    lat: shouldRecenter ? lerp(state.camera.lat, ORBIT_CAMERA_ANCHOR.lat, 0.28) : state.camera.lat,
    roll: shouldRecenter ? lerp(state.camera.roll || 0, 0, 0.34) : state.camera.roll || 0
  };
  const finish = () => {
    if (state.mode !== VIEW_STATES.ORBIT) setMode(VIEW_STATES.ORBIT);
    updateHud();
    // Persist after a wheel/zoom-button settle so sessionStorage
    // reflects the user's chosen orbit altitude.
    saveSessionCamera();
  };

  if (options.animated) {
    animateCamera(from, to, REDUCED_MOTION ? 1 : isZoomOut ? 560 : 320, easeOutCubic, finish);
    return;
  }

  state.camera = to;
  setCameraFromGeo(state.camera);
  if (state.mode !== VIEW_STATES.ORBIT) setMode(VIEW_STATES.ORBIT);
  updateHud();
}

function normalizeWheelDelta(event) {
  let delta = event.deltaY;
  if (event.deltaMode === 1) delta *= 16;
  if (event.deltaMode === 2) delta *= Math.max(1, state.height);
  return clamp(delta * 0.002, -0.24, 0.28);
}

function selectAt(x, y) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((x - rect.left) / rect.width) * 2 - 1;
  pointer.y = -(((y - rect.top) / rect.height) * 2 - 1);
  raycaster.setFromCamera(pointer, camera);
  if (isOrbitMode()) {
    const hit = raycaster.intersectObjects(interactive, true)[0];
    const item = hit?.object.userData.item || findNearestOrbitTarget(x - rect.left, y - rect.top);
    if (!item || !isLocationFacingCamera(item.lon, item.lat)) return;
    startDescent(item);
    return;
  }

  const hit = raycaster.intersectObjects(groundAdapter.getInteractiveForMode(state.mode), true)[0];
  if (hit?.object.userData.action) {
    hit.object.userData.action();
    return;
  }

  groundAdapter.getNearestScreenAction(
    state.mode,
    x - rect.left,
    y - rect.top,
    camera,
    { width: state.width, height: state.height }
  )?.();
}

// ---------------------------------------------------------------------------
// Generic descent & stage system — reads from LOCATION_REGISTRY
// ---------------------------------------------------------------------------

function startDescent(target = LOCATIONS.sardiniaFocus) {
  if (!isOrbitMode()) return;

  const location = LOCATION_REGISTRY.find(
    (loc) => loc.lon === target.lon && loc.lat === target.lat
  ) || LOCATION_REGISTRY.find((loc) => loc.id === target.id);
  if (!location || !location.stages.length) return;

  state.returnToken += 1;
  state.activeLocationId = location.id;
  state.activeStageIndex = -1;
  preloadLocationImages(location);

  clearStageFocus();
  lockStageTop();
  wakeRender(3600);
  setMode(VIEW_STATES.DESCENT);
  state.velocity.lon = 0;
  state.velocity.lat = 0;

  // --- True 3D descent: camera flies from current position to above the target ---
  const startPos = camera.position.clone();
  const startQuat = camera.quaternion.clone();
  const startFov = camera.fov;

  // Compute the target position: above the target location on the globe surface
  // The Earth may be rotated, so we need the world-space position of the target
  earthGroup.updateMatrixWorld(true);
  const surfaceLocal = latLonToVector(location.descent.targetLon, location.descent.targetLat, 1.0);
  const surfaceWorld = surfaceLocal.clone().applyMatrix4(earthGroup.matrixWorld);
  const surfaceNormal = surfaceWorld.clone().normalize();

  // Camera arrives at ~1.25 radii above surface (close enough for ground handoff)
  const arrivalDistance = 1.25;
  const endPos = surfaceNormal.clone().multiplyScalar(arrivalDistance);

  // Camera looks at the surface point
  const ghostCam = camera.clone();
  ghostCam.position.copy(endPos);
  ghostCam.lookAt(surfaceWorld);
  ghostCam.fov = isCompactViewport() ? 42 : 36;
  ghostCam.updateProjectionMatrix();
  const endQuat = ghostCam.quaternion.clone();
  const endFov = ghostCam.fov;

  // Create a curved flight path (arc above the surface, not a straight line)
  const midPoint = startPos.clone().lerp(endPos, 0.45);
  const midHeight = Math.max(startPos.length(), endPos.length()) * 1.1;
  midPoint.normalize().multiplyScalar(midHeight);

  const duration = REDUCED_MOTION ? 1 : (location.descent.duration || 2800);
  const flightMode = location.descent.flightMode || "arc";
  const descentStart = performance.now();

  // Override the normal animate loop with a direct 3D flight
  state.descentFlight = {
    active: true,
    startPos, endPos, midPoint, flightMode,
    startQuat, endQuat,
    startFov, endFov,
    start: descentStart,
    duration,
    location,
    onComplete: () => {
      state.descentFlight = null;
      enterStage(location.id, 0, { fromEntry: true });
    }
  };
}

function enterStage(locationId, stageIndex, options = {}) {
  wakeRender(1600);
  mountGroundRenderer();
  const location = getLocationById(locationId);
  if (!location) return;
  const stageConfig = location.stages[stageIndex];
  if (!stageConfig) return;
  const hasImagery = applyCachedStageImagery(stageConfig.id);
  if (!hasImagery && !options.imageryGateTried) {
    prepareGroundSurface(stageConfig.id).then((prepared) => {
      if (prepared) applyCachedStageImagery(stageConfig.id);
      enterStage(locationId, stageIndex, {
        ...options,
        imageryGateTried: true,
        fromEntry: false,
        fromPose: {
          position: camera.position.clone(),
          quaternion: camera.quaternion.clone(),
          fov: camera.fov
        },
        duration: REDUCED_MOTION ? 1 : 760
      });
    });
    return;
  }

  const prevStageIndex = state.activeStageIndex;
  const prevStageId = prevStageIndex >= 0 ? location.stages[prevStageIndex]?.id : null;

  const direction = options.direction || "descent";
  const entryConfig = stageConfig.entry || {};
  const duration = options.duration
    || (options.fromEntry ? entryConfig.duration : entryConfig.durationFromNav)
    || entryConfig.duration
    || 1200;
  const phaseChange = Boolean(prevStageId && prevStageId !== stageConfig.id);
  const shouldAnimateGround = !REDUCED_MOTION && options.fromEntry;
  const handoffPose = shouldAnimateGround
    ? options.fromPose || cameraPoseFromPreset(getGroundHandoffPreset(stageConfig.id, direction))
    : null;

  state.activeLocationId = locationId;
  state.activeStageIndex = stageIndex;

  clearStageFocus();
  lockStageTop();

  if (handoffPose) applyCameraPose(handoffPose);

  setMode(stageConfig.mode);
  const panel = stageConfig.panel;
  setPanel(panel.kicker, panel.title, panel.body, { backLabel: panel.backLabel });
  sitePanel.hidden = false;
  updateHud();

  earthGroup.visible = false;
  groundAdapter.showStage(stageConfig.id);
  groundAdapter.setMapPinsVisible(true);

  setGroundCamera(stageConfig.id, {
    animated: shouldAnimateGround,
    duration,
    direction,
    fromPose: handoffPose
  });
}

// Legacy delegates — keep named functions so existing call sites and
// the ground renderer's hardcoded action references still work.
function enterRegionalView(options = {}) { enterStage("sardinia", 0, options); }
function enterSardiniaView(options = {}) { enterStage("sardinia", 1, options); }

function returnToOrbitView() {
  if (!isGroundMode()) return;
  const returnToken = ++state.returnToken;
  clearStageFocus();
  lockStageTop(3600);
  wakeRender(3600);
  sitePanel.hidden = true;

  const location = getLocationById(state.activeLocationId);
  groundAdapter.setMapPinsVisible(false);
  beginOrbitReturnFlight(location, returnToken);
}

function beginOrbitReturnFlight(location, returnToken = state.returnToken) {
  if (returnToken !== state.returnToken) return;
  wakeRender(3200);
  setMode(VIEW_STATES.RETURNING);
  const targetCam = { ...CAMERA_PRESETS.returnOrbit };

  // --- Ascent: switch to orbit scene, then animate camera from low altitude to orbit ---
  groundAdapter.hide();
  earthGroup.visible = true;
  setOrbitMarkersVisible(false);
  state.camera = targetCam;
  orientEarthFromCameraState(targetCam);

  // Compute a starting position just above the target location on the globe
  earthGroup.updateMatrixWorld(true);
  const targetLon = location?.descent?.targetLon || CAMERA_PRESETS.descentEnd.lon;
  const targetLat = location?.descent?.targetLat || CAMERA_PRESETS.descentEnd.lat;
  const surfaceWorld = latLonToVector(targetLon, targetLat, 1.0)
    .applyMatrix4(earthGroup.matrixWorld);
  const surfaceNormal = surfaceWorld.clone().normalize();
  const startPos = surfaceNormal.clone().multiplyScalar(2.45);
  const startFov = isCompactViewport() ? 36 : 31;

  // Ghost camera at start: looking down at the surface
  const ghostStart = camera.clone();
  ghostStart.position.copy(startPos);
  ghostStart.lookAt(surfaceWorld);
  ghostStart.updateProjectionMatrix();
  const startQuat = ghostStart.quaternion.clone();

  // Compute orbit end position using the same final camera state that will
  // remain active after the flight, avoiding end-of-ascent snapbacks.
  const endFov = isCompactViewport() ? 39 : 34;
  const endPos = latLonToVector(ORBIT_CAMERA_ANCHOR.lon, ORBIT_CAMERA_ANCHOR.lat, targetCam.distance);
  const ghostEnd = camera.clone();
  ghostEnd.position.copy(endPos);
  ghostEnd.fov = endFov;
  ghostEnd.lookAt(getOrbitLookTarget(targetCam.distance));
  ghostEnd.updateProjectionMatrix();
  const endQuat = ghostEnd.quaternion.clone();

  // Set camera to start position immediately (above target, looking down)
  camera.position.copy(startPos);
  camera.quaternion.copy(startQuat);
  camera.fov = startFov;
  camera.updateProjectionMatrix();

  // Arc midpoint: high above the surface for a natural pull-out
  const midPoint = startPos.clone().lerp(endPos, 0.4);
  midPoint.normalize().multiplyScalar(Math.max(startPos.length(), endPos.length()) * 1.32);

  state.descentFlight = {
    active: true,
    startPos, endPos, midPoint,
    startQuat, endQuat,
    startFov, endFov,
    start: performance.now(),
    duration: REDUCED_MOTION ? 1 : 2600,
    location,
    onComplete: () => {
      if (returnToken !== state.returnToken) return;
      state.descentFlight = null;
      state.activeLocationId = null;
      state.activeStageIndex = -1;
      setCameraFromGeo(state.camera);
      setOrbitMarkersVisible(true);
      setMode(VIEW_STATES.ORBIT);
      lockStageTop(3200);
      updateHud();
    }
  };
}

function stepBackPhase() {
  if (state.activeStageIndex <= 0) {
    returnToOrbitView();
    return;
  }
  enterStage(state.activeLocationId, state.activeStageIndex - 1, { direction: "ascent", duration: 1250 });
}

function setPanel(kicker, title, body, options = {}) {
  panelKicker.textContent = kicker;
  panelTitle.textContent = title;
  panelBody.textContent = body;
  backPhase.textContent = options.backLabel || "Back";
  backPhase.hidden = !options.backLabel;
  returnOrbit.hidden = options.showReturn === false;
}

function focusStage({ immediate = false } = {}) {
  const top = Math.max(0, locationStage.offsetTop || 0);
  if (immediate || REDUCED_MOTION) {
    forceStageTop();
    return;
  }
  window.scrollTo({
    top,
    behavior: "smooth"
  });
}

function forceStageTop() {
  const top = Math.max(0, locationStage.offsetTop || 0);
  window.scrollTo(0, top);
  const scroller = document.scrollingElement || document.documentElement;
  scroller.scrollTop = top;
  document.documentElement.scrollTop = top;
  document.body.scrollTop = top;
}

function lockStageTop(duration = 900) {
  state.scrollLockUntil = Math.max(state.scrollLockUntil, performance.now() + duration);
  forceStageTop();
  window.requestAnimationFrame(forceStageTop);
  window.setTimeout(forceStageTop, 180);
}

function clearStageFocus() {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
}

function getGroundCameraPreset(stageId) {
    const presets = isCompactViewport()
      ? {
        region: { position: [0.02, -1.36, 5.18], lookAt: [0, 0.02, 0], fov: 43 },
        sardinia: { position: [0, 0.42, 7.72], lookAt: [0, 0.42, 0], fov: 38 }
      }
    : {
        region: { position: [0.02, -1.42, 6.18], lookAt: [0, 0.02, 0], fov: 38 },
        sardinia: { position: [0, 0.45, 7.64], lookAt: [0, 0.45, 0], fov: 35 }
      };
  if (presets[stageId]) return presets[stageId];
  // Fall back to registry camera presets for stages not in the hardcoded map
  for (const loc of LOCATION_REGISTRY) {
    const stageConfig = loc.stages.find((s) => s.id === stageId);
    if (stageConfig?.camera) {
      return isCompactViewport() ? stageConfig.camera.mobile : stageConfig.camera.desktop;
    }
  }
  return presets.region;
}

function setGroundCamera(stageId, options = {}) {
  state.groundStage = stageId;
  state.groundDrift.x = 0;
  state.groundDrift.y = 0;
  state.groundDrift.targetX = 0;
  state.groundDrift.targetY = 0;
  const preset = getGroundCameraPreset(stageId);
  if (options.animated && !REDUCED_MOTION) {
    animateGroundCameraTo(stageId, options.duration || 1100, options.direction || "descent", options.fromPose || null);
    return;
  }
  state.groundTransition = null;
  applyGroundCameraPose(stageId, 0, 0, preset);
}

function animateGroundCameraTo(stageId, duration, direction = "descent", fromPose = null, onComplete = null, toPose = null) {
  const preset = getGroundCameraPreset(stageId);
  const currentPose = fromPose || {
    position: camera.position.clone(),
    quaternion: camera.quaternion.clone(),
    fov: camera.fov
  };
  applyCameraPose(currentPose);
  state.groundTransition = {
    stageId,
    start: performance.now(),
    duration,
    direction,
    from: currentPose,
    to: toPose || cameraPoseFromPreset(preset),
    onComplete
  };
  wakeRender(duration + 260);
}

function getGroundHandoffPreset(stageId, direction = "descent") {
  const base = getGroundCameraPreset(stageId);
  const z = base.position[2];
  const isAscent = direction === "ascent";
  if (isAscent) {
    return {
      position: [
        base.position[0] * 0.72,
        base.position[1] * 0.72,
        Math.max(2.55, z - 1.05)
      ],
      lookAt: base.lookAt,
      fov: Math.max(28, base.fov - 4)
    };
  }
  return {
    position: [
      base.position[0] * 0.5,
      base.position[1] - 0.16,
      z + (stageId === "region" ? 0.74 : 0.86)
    ],
    lookAt: base.lookAt,
    fov: Math.min(46, base.fov + (stageId === "region" ? 3 : 4))
  };
}

function getGroundExitPreset(stageId, direction = "descent") {
  const base = getGroundCameraPreset(stageId);
  const isAscent = direction === "ascent";
  return {
    position: [
      base.position[0] * (isAscent ? 0.5 : 0.82),
      base.position[1] * (isAscent ? 0.68 : 0.9),
      isAscent ? base.position[2] + 0.72 : Math.max(2.5, base.position[2] - 0.48)
    ],
    lookAt: base.lookAt,
    fov: isAscent ? Math.min(45, base.fov + 4) : Math.max(29, base.fov - 3)
  };
}

function cameraPoseFromPreset(preset) {
  const ghost = camera.clone();
  ghost.position.set(...preset.position);
  ghost.lookAt(...preset.lookAt);
  ghost.fov = preset.fov;
  ghost.updateProjectionMatrix();
  return {
    position: ghost.position.clone(),
    quaternion: ghost.quaternion.clone(),
    fov: preset.fov
  };
}

function applyCameraPose(pose) {
  if (!pose) return;
  camera.position.copy(pose.position);
  camera.quaternion.copy(pose.quaternion);
  camera.fov = pose.fov;
  camera.updateProjectionMatrix();
}

function tickGroundTransition(now) {
  if (!state.groundTransition) return;
  const t = clamp((now - state.groundTransition.start) / state.groundTransition.duration, 0, 1);
  const k = easeInOutCubic(t);
  camera.position.copy(state.groundTransition.from.position).lerp(state.groundTransition.to.position, k);
  camera.quaternion.copy(state.groundTransition.from.quaternion).slerp(state.groundTransition.to.quaternion, k);
  camera.fov = lerp(state.groundTransition.from.fov, state.groundTransition.to.fov, k);
  camera.updateProjectionMatrix();
  if (t >= 1) {
    const complete = state.groundTransition.onComplete;
    state.groundTransition = null;
    complete?.();
  }
}

function updateGroundCameraDrift(now) {
  if (!isGroundMode() || state.groundTransition || !state.groundStage) return;
  const idleAmount = REDUCED_MOTION ? 0 : 0.13;
  const idleX = Math.sin(now * 0.00018) * idleAmount;
  const idleY = Math.cos(now * 0.00016) * idleAmount * 0.45;
  const targetX = clamp(state.groundDrift.targetX + idleX, -1, 1);
  const targetY = clamp(state.groundDrift.targetY + idleY, -1, 1);
  state.groundDrift.x = lerp(state.groundDrift.x, targetX, 0.045);
  state.groundDrift.y = lerp(state.groundDrift.y, targetY, 0.045);
  applyGroundCameraPose(state.groundStage, state.groundDrift.x, state.groundDrift.y);
}

function applyGroundCameraPose(stageId, driftX = 0, driftY = 0, preset = getGroundCameraPreset(stageId)) {
  // Read drift strength from registry, fall back to hardcoded map
  const match = findLocationByMode(state.mode);
  const strength = match?.stage?.driftStrength
    || { region: 0.34, sardinia: 0.24 }[stageId]
    || 0.2;
  const x = driftX * strength;
  const y = -driftY * strength * 0.62;
  camera.position.set(
    preset.position[0] + x,
    preset.position[1] + y,
    preset.position[2]
  );
  camera.lookAt(
    preset.lookAt[0] + x * 0.74,
    preset.lookAt[1] + y * 0.52,
    preset.lookAt[2]
  );
  camera.fov = preset.fov;
  camera.updateProjectionMatrix();
}

function animateCamera(from, to, duration, easing, onComplete, options = {}) {
  state.transition = {
    from,
    to,
    duration,
    easing,
    start: performance.now(),
    onComplete,
    ...options
  };
  wakeRender(duration + 260);
}

function tickDescentFlight(now) {
  const flight = state.descentFlight;
  if (!flight?.active) return;
  const t = clamp((now - flight.start) / flight.duration, 0, 1);

  // Smooth easing: slow start, fast mid, slow arrival
  const k = easeInOutCubic(t);

  if (flight.flightMode === "straight") {
    camera.position.copy(flight.startPos).lerp(flight.endPos, k);
  } else {
    // Quadratic Bezier curve through midPoint for a natural arc
    const oneMinusK = 1 - k;
    const px = oneMinusK * oneMinusK * flight.startPos.x + 2 * oneMinusK * k * flight.midPoint.x + k * k * flight.endPos.x;
    const py = oneMinusK * oneMinusK * flight.startPos.y + 2 * oneMinusK * k * flight.midPoint.y + k * k * flight.endPos.y;
    const pz = oneMinusK * oneMinusK * flight.startPos.z + 2 * oneMinusK * k * flight.midPoint.z + k * k * flight.endPos.z;
    camera.position.set(px, py, pz);
  }

  // Slerp quaternion for smooth rotation
  camera.quaternion.copy(flight.startQuat).slerp(flight.endQuat, k);

  // Interpolate FOV
  camera.fov = lerp(flight.startFov, flight.endFov, k);
  camera.updateProjectionMatrix();

  // Update altitude display from actual camera distance — label matches flight direction
  const altKm = Math.round((camera.position.length() - 1) * EARTH_RADIUS_KM);
  const isAscent = state.mode === VIEW_STATES.RETURNING;
  modeReadout.textContent = isAscent ? "Ascent" : "Entry";
  rangeReadout.textContent = `ALT ${Math.max(0, altKm).toLocaleString()} KM`;

  if (t >= 1) {
    flight.active = false;
    flight.onComplete?.();
  }
}

function tickTransition(now) {
  if (!state.transition) return;
  const t = clamp((now - state.transition.start) / state.transition.duration, 0, 1);
  const k = state.transition.easing(t);
  const angleK = state.transition.angleEasing ? state.transition.angleEasing(t) : k;
  const distanceK = state.transition.distanceEasing ? state.transition.distanceEasing(t) : k;
  state.camera.lon = lerpAngle(state.transition.from.lon, state.transition.to.lon, angleK);
  state.camera.lat = lerp(state.transition.from.lat, state.transition.to.lat, angleK);
  state.camera.roll = lerp(state.transition.from.roll || 0, state.transition.to.roll || 0, angleK);
  state.camera.distance = lerp(state.transition.from.distance, state.transition.to.distance, distanceK);
  setCameraFromGeo(state.camera);
  state.transition.onUpdate?.({ t, k, angleK, distanceK });
  updateHud();
  if (t >= 1) {
    const complete = state.transition.onComplete;
    state.transition = null;
    complete?.();
  }
}

function animate(now = performance.now()) {
  animationFrame = null;
  if (!shouldRenderFrame(now)) return;
  const frameDelta = clamp(now - state.lastFrame, 8, 34);
  state.lastFrame = now;
  if (state.scrollLockUntil > now) forceStageTop();
  tickDescentFlight(now);
  tickTransition(now);
  tickGroundTransition(now);

  if (isOrbitMode() && !state.drag && !state.transition) {
    // Keep only pointer inertia here; decorative real-time celestial sync is
    // intentionally disabled in the practical foundation.
    state.camera.lon += state.velocity.lon * frameDelta;
    state.camera.lat = clamp(
      state.camera.lat + state.velocity.lat * frameDelta,
      -ORBIT_LAT_LIMIT,
      ORBIT_LAT_LIMIT
    );
    state.camera.roll = clamp((state.camera.roll || 0) + (state.velocity.roll || 0) * frameDelta, -ORBIT_ROLL_LIMIT, ORBIT_ROLL_LIMIT);
    state.camera.roll = lerp(state.camera.roll || 0, 0, 0.035);
    const decay = Math.pow(VELOCITY_DECAY, frameDelta / 16);
    state.velocity.lon *= decay;
    state.velocity.lat *= decay;
    state.velocity.roll *= decay * 0.94;
    if (Math.abs(state.velocity.lon) < 0.00002) state.velocity.lon = 0;
    if (Math.abs(state.velocity.lat) < 0.00002) state.velocity.lat = 0;
    if (Math.abs(state.velocity.roll) < 0.00002) state.velocity.roll = 0;
    setCameraFromGeo(state.camera);
  }

  updateEarthAtmosphere(now);
  updateGroundCameraDrift(now);
  groundAdapter.update(frameDelta);
  renderer.render(scene, camera);
  updateLabels();
  if (shouldRenderFrame(performance.now())) {
    animationFrame = requestAnimationFrame(animate);
  }
}

function resize() {
  wakeRender(900);
  const rect = stage.getBoundingClientRect();
  state.width = Math.max(1, rect.width);
  state.height = Math.max(1, rect.height);
  camera.aspect = state.width / state.height;
  camera.updateProjectionMatrix();
  renderer.setSize(state.width, state.height, true);
  groundAdapter.resize(state.width, state.height);
  if (isOrbitMode() || state.mode === VIEW_STATES.DESCENT || state.mode === VIEW_STATES.RETURNING) {
    setCameraFromGeo(state.camera);
  } else if (isGroundMode()) {
    const match = findLocationByMode(state.mode);
    if (match) setGroundCamera(match.stage.id);
  }
  updateScrollHandoff();
}

function updateHeaderChrome() {
  const header = document.querySelector(".site-header");
  header?.classList.toggle("scrolled", window.scrollY > 40);
  updateScrollHandoff();
}

function setMode(mode) {
  state.mode = mode;
  document.documentElement.dataset.mode = mode;
  updateScrollHandoff();
  updateHud();
}

function updateHud() {
  const displayDistance = getRenderedDistance(state.camera.distance);
  const zoomProgress = (ORBIT_MAX_DISTANCE - displayDistance) / (ORBIT_MAX_DISTANCE - ORBIT_MIN_DISTANCE);
  zoomThumb.style.top = `${(1 - clamp(zoomProgress, 0, 1)) * 100}%`;

  // Publish zoom progress as a CSS variable so overlay chrome (e.g. the
  // page title pinned to the empty left band) can react to camera-driven
  // re-centering. 1 = closest (right-anchored globe, lots of left space);
  // 0 = max distance (centered globe, no left space). The title overlay
  // multiplies this with the scroll-based UI opacity so it fades
  // whenever EITHER signal hides the empty band.
  document.documentElement.style.setProperty("--stage-zoom-progress", clamp(zoomProgress, 0, 1).toFixed(3));

  // Ground stages — read HUD text from registry
  if (isRegisteredGroundMode(state.mode)) {
    const match = findLocationByMode(state.mode);
    if (match) {
      const hud = match.stage.hud;
      modeReadout.textContent = hud.readout;
      rangeReadout.textContent = hud.range;
      return;
    }
  }
  if (state.mode === VIEW_STATES.DESCENT) {
    const loc = getLocationById(state.activeLocationId);
    modeReadout.textContent = "Entry";
    rangeReadout.textContent = loc ? `${loc.label} target` : "target";
    return;
  }
  if (state.mode === VIEW_STATES.RETURNING) {
    modeReadout.textContent = "Return";
    rangeReadout.textContent = "Earth view";
    return;
  }

  const altitudeKm = Math.round(distanceToAltitudeKm(displayDistance));
  modeReadout.textContent = "Earth view";
  rangeReadout.textContent = `ALT ${altitudeKm.toLocaleString()} KM`;
}

function isOrbitMode() {
  return state.mode === VIEW_STATES.ORBIT;
}

function isGroundClickableMode() {
  if (!isRegisteredGroundMode(state.mode)) return false;
  const match = findLocationByMode(state.mode);
  return match ? match.stage.targets.some((t) => t.nextStageIndex !== undefined) : false;
}

function isGroundMode() {
  return isRegisteredGroundMode(state.mode);
}

function updateScrollHandoff() {
  const progress = isOrbitMode() ? clamp(window.scrollY / getScrollHandoffDistance(), 0, 1) : 0;
  state.scrollProgress = progress;

  /* uiOpacity drives the chrome (title, instructions, hud chip).
     The user's brief: "have the title disappear FAST as we start
     the scroll for a much-anticipated fade — the current is not
     enough." Pulled the start point from 0.10 → 0.02 (begins
     fading almost immediately on first scroll input) and the end
     point from 0.72 → 0.32 (fully cleared by ~1/3 of the scroll
     handoff range — well before the camera reaches the descent).
     Scene/space opacities stay on their original curves so the
     globe still fades in lockstep with the camera handoff, not
     this faster chrome curve. */
  const uiOpacity = isOrbitMode() ? 1 - smoothstep(0.02, 0.32, progress) : 1;
  const sceneOpacity = isOrbitMode() ? 1 - smoothstep(0.28, 0.68, progress) : 1;
  const spaceOpacity = isOrbitMode() ? 1 - smoothstep(0.36, 0.78, progress) : 1;

  document.documentElement.style.setProperty("--stage-scroll-progress", progress.toFixed(3));
  document.documentElement.style.setProperty("--stage-ui-opacity", uiOpacity.toFixed(3));
  document.documentElement.style.setProperty("--stage-scene-opacity", sceneOpacity.toFixed(3));
  document.documentElement.style.setProperty("--stage-space-opacity", spaceOpacity.toFixed(3));
  document.documentElement.classList.toggle("stage-passive", isOrbitMode() && progress > 0.72);

  if (isOrbitMode()) {
    setCameraFromGeo(state.camera);
    updateHud();
  }
}

function getScrollHandoffDistance() {
  return Math.max(420, state.height * SCROLL_HANDOFF_VIEWPORT_FACTOR);
}

function getRenderedDistance(distance) {
  if (!isOrbitMode()) return distance;
  return lerp(distance, ORBIT_MAX_DISTANCE, easeOutCubic(state.scrollProgress));
}

function setCameraFromGeo(cam) {
  const targetFov = isCompactViewport() ? 45 : 34;
  if (camera.fov !== targetFov) {
    camera.fov = targetFov;
    camera.updateProjectionMatrix();
  }
  const renderedDistance = getRenderedDistance(cam.distance);

  // During descent/returning, blend the camera anchor toward the active location
  // so the descent path looks natural for any globe point, not just Sardinia.
  let anchorLon = ORBIT_CAMERA_ANCHOR.lon;
  let anchorLat = ORBIT_CAMERA_ANCHOR.lat;
  if ((state.mode === VIEW_STATES.DESCENT || state.mode === VIEW_STATES.RETURNING) && state.activeLocationId) {
    const loc = getLocationById(state.activeLocationId);
    if (loc) {
      // Blend anchor toward target proportional to how close the camera is
      const orbitDist = CAMERA_PRESETS.orbitStart.distance;
      const descDist = loc.descent?.distance || CAMERA_PRESETS.descentEnd.distance;
      const progress = clamp(1 - (renderedDistance - descDist) / (orbitDist - descDist), 0, 1);
      const blend = easeOutCubic(progress);
      anchorLon = lerpAngle(ORBIT_CAMERA_ANCHOR.lon, loc.lon, blend * 0.7);
      anchorLat = lerp(ORBIT_CAMERA_ANCHOR.lat, loc.lat, blend * 0.7);
    }
  }

  camera.position.copy(latLonToVector(anchorLon, anchorLat, renderedDistance));
  camera.lookAt(getOrbitLookTarget(renderedDistance));
  orientEarthFromCameraState(cam);
}

function getOrbitLookTarget(distance) {
  const zoomOutProgress = clamp(
    (distance - CAMERA_PRESETS.orbitStart.distance) / (ORBIT_MAX_DISTANCE - CAMERA_PRESETS.orbitStart.distance),
    0,
    1
  );
  const rightTarget = isCompactViewport() ? ORBIT_RIGHT_LOOK_TARGET_MOBILE : ORBIT_RIGHT_LOOK_TARGET;
  const centerTarget = isCompactViewport() ? ORBIT_CENTER_LOOK_TARGET_MOBILE : ORBIT_CENTER_LOOK_TARGET;
  const base = rightTarget.clone().lerp(centerTarget, easeOutCubic(zoomOutProgress));
  /* Entry choreography: while state.entryLookOffset is non-zero we
     pull the look target further LEFT than the normal right-anchor.
     Look target offset to the left → globe pushed off-screen RIGHT,
     so as the offset eases back to 0 the planet slides in from the
     right edge. The entry animator (kicked off in init) ramps this
     value from -1 (fully off-screen-right) to 0 (rest pose) over
     the entry duration. */
  if (state.entryLookOffset && state.entryLookOffset !== 0) {
    base.x += state.entryLookOffset;
  }
  return base;
}

function isCompactViewport() {
  return state.width <= 720 || state.height > state.width * 1.18;
}

function orientEarthFromCameraState(cam) {
  const lonDelta = THREE.MathUtils.degToRad(ORBIT_CAMERA_ANCHOR.lon - cam.lon);
  const latDelta = THREE.MathUtils.degToRad(cam.lat - ORBIT_CAMERA_ANCHOR.lat);
  const rollDelta = THREE.MathUtils.degToRad(cam.roll || 0);
  earthGroup.rotation.set(latDelta, lonDelta, rollDelta);
  earthGroup.updateMatrixWorld(true);
}

function createOrbitMarker(item) {
  const normal = latLonToVector(item.lon, item.lat, 1).normalize();
  const group = new THREE.Group();
  group.position.copy(normal.clone().multiplyScalar(1.025));

  const dot = new THREE.Mesh(
    new THREE.SphereGeometry(0.009, 28, 14),
    new THREE.MeshBasicMaterial({ color: 0xe63946, transparent: true, opacity: 0.97, depthWrite: false })
  );
  group.add(dot);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.038, 0.0018, 8, 72),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.58, depthWrite: false })
  );
  ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
  group.add(ring);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.064, 0.0012, 8, 72),
    new THREE.MeshBasicMaterial({
      color: 0xe63946,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  halo.quaternion.copy(ring.quaternion);
  group.add(halo);

  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 24, 14),
    new THREE.MeshBasicMaterial({ color: 0xe63946, transparent: true, opacity: 0.001, depthWrite: false })
  );
  hit.userData.item = item;
  group.add(hit);

  return { group, hit, item };
}

function setOrbitMarkersVisible(visible) {
  for (const marker of orbitMarkers) {
    marker.group.visible = visible;
  }
}

function addHtmlLabel(entry) {
  const node = document.createElement("div");
  node.className = "map-label";
  node.setAttribute("aria-hidden", "true");
  const detail = entry.detail ? `<span>${escapeHtml(entry.detail)}</span>` : "";
  node.innerHTML = `<strong>${escapeHtml(entry.label)}</strong>${detail}`;
  if (entry.action) {
    node.classList.add("is-action");
    node.tabIndex = -1;
    node.setAttribute("role", "button");
    node.setAttribute("aria-label", `${entry.label}: ${entry.detail}`);
    node.addEventListener("click", () => {
      if (labelModeMatches(entry.mode)) entry.action();
    });
    node.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (labelModeMatches(entry.mode)) entry.action();
    });
  }
  labels.appendChild(node);
  htmlLabels.push({ ...entry, node });
}

function setHtmlLabelVisible(entry, visible) {
  entry.node.classList.toggle("visible", visible);
  entry.node.setAttribute("aria-hidden", visible ? "false" : "true");
  if (entry.action) {
    entry.node.tabIndex = visible ? 0 : -1;
  }
}

function updateLabels() {
  for (const entry of htmlLabels) {
    const modeMatches = labelModeMatches(entry.mode);
    if (!modeMatches) {
      setHtmlLabelVisible(entry, false);
      continue;
    }

    const world = entry.getWorldPosition();
    const labelDot = world.clone().normalize().dot(camera.position.clone().normalize());
    const visible = entry.mode !== "orbit" || labelDot > ORBIT_LABEL_VISIBLE_DOT;
    if (!visible) {
      setHtmlLabelVisible(entry, false);
      continue;
    }

    const projected = world.project(camera);
    const x = (projected.x * 0.5 + 0.5) * state.width;
    const y = (-projected.y * 0.5 + 0.5) * state.height;
    const safeMargin = isCompactViewport() && entry.mode === "orbit" ? 36 : -80;
    const onScreen = x > safeMargin && x < state.width - safeMargin && y > -80 && y < state.height + 80;
    entry.node.style.left = `${x}px`;
    entry.node.style.top = `${y}px`;
    setHtmlLabelVisible(entry, onScreen);
  }
}

function labelModeMatches(mode) {
  if (mode === "orbit") return isOrbitMode();
  // For ground labels, match if the label's mode string matches any registered stage id
  const match = findLocationByMode(state.mode);
  if (match && match.stage.id === mode) return true;
  // Legacy fallback: exact mode-string match (e.g. "region" matching "region-view" stage id "region")
  return false;
}

function isLocationFacingCamera(lon, lat) {
  earthGroup.updateMatrixWorld(true);
  const normal = latLonToVector(lon, lat, 1)
    .applyMatrix4(earthGroup.matrixWorld)
    .normalize();
  return normal.dot(camera.position.clone().normalize()) > TARGET_VISIBLE_DOT;
}

function findNearestOrbitTarget(x, y) {
  let nearest = null;
  let nearestDist = 73; // screen-space fallback radius in pixels
  for (const marker of orbitMarkers) {
    if (!isLocationFacingCamera(marker.item.lon, marker.item.lat)) continue;
    const projected = marker.group.getWorldPosition(new THREE.Vector3()).project(camera);
    const sx = (projected.x * 0.5 + 0.5) * state.width;
    const sy = (-projected.y * 0.5 + 0.5) * state.height;
    const dist = Math.hypot(x - sx, y - sy);
    if (dist < nearestDist) {
      nearest = marker.item;
      nearestDist = dist;
    }
  }
  return nearest;
}

function createAtmosphereMaterial() {
  // Rayleigh/Mie atmospheric scattering — sun-position-aware
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDirection: { value: new THREE.Vector3(-0.6, 0.35, 0.7).normalize() },
      uIntensity: { value: 0.72 },
      uRayleighStrength: { value: 1.2 },
      uMieStrength: { value: 0.08 },
      uMieDirection: { value: 0.76 }
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vWorldPosition;
      varying vec3 vViewDir;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDirection;
      uniform float uIntensity;
      uniform float uRayleighStrength;
      uniform float uMieStrength;
      uniform float uMieDirection;
      varying vec3 vNormal;
      varying vec3 vWorldPosition;
      varying vec3 vViewDir;

      // Rayleigh scattering coefficients (wavelength-dependent)
      const vec3 rayleighCoeff = vec3(5.8e-3, 13.5e-3, 33.1e-3); // RGB

      // Mie phase function (Henyey-Greenstein)
      float miePhase(float cosTheta, float g) {
        float g2 = g * g;
        return (1.0 - g2) / (4.0 * 3.14159 * pow(1.0 + g2 - 2.0 * g * cosTheta, 1.5));
      }

      // Rayleigh phase function
      float rayleighPhase(float cosTheta) {
        return 0.75 * (1.0 + cosTheta * cosTheta);
      }

      void main() {
        vec3 normal = normalize(vNormal);
        vec3 viewDir = normalize(vViewDir);
        vec3 sunDir = normalize(uSunDirection);

        // Rim factor (atmosphere thickness at grazing angles)
        float rim = 1.0 - abs(dot(normal, viewDir));
        float atmosphere = pow(rim, 2.2);

        // Sun-view angle for scattering phase functions
        float cosTheta = dot(viewDir, sunDir);

        // Rayleigh scattering: blue sky, red sunset
        float rayleigh = rayleighPhase(cosTheta);
        vec3 rayleighColor = rayleighCoeff * rayleigh * uRayleighStrength;

        // Mie scattering: bright halo around sun direction
        float mie = miePhase(cosTheta, uMieDirection);
        vec3 mieColor = vec3(1.0, 0.95, 0.82) * mie * uMieStrength;

        // Sun-side brightening
        float sunSide = max(0.0, dot(normal, sunDir));
        float terminator = smoothstep(-0.1, 0.3, sunSide);

        // Combined scattering
        vec3 scatter = (rayleighColor + mieColor) * atmosphere * terminator;

        // Base rim glow (always visible for readability)
        vec3 baseGlow = vec3(0.48, 0.84, 1.0) * atmosphere * 0.22;

        // Sunset/sunrise coloring on the terminator
        float sunsetZone = smoothstep(-0.05, 0.15, sunSide) * (1.0 - smoothstep(0.15, 0.4, sunSide));
        vec3 sunsetColor = vec3(1.0, 0.45, 0.15) * sunsetZone * atmosphere * 0.35;

        vec3 finalColor = baseGlow + scatter + sunsetColor;
        float alpha = clamp(atmosphere * uIntensity + sunsetZone * 0.15, 0.0, 0.85);

        gl_FragColor = vec4(finalColor, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.BackSide
  });
}

function updateEarthAtmosphere(now) {
  if (!earthGroup.visible) return;
  const time = now * 0.001;
  if (atmosphere?.material?.uniforms) {
    const scrollGlow = 1 - smoothstep(0.6, 1, state.scrollProgress) * 0.2;
    atmosphere.material.uniforms.uIntensity.value = (0.66 + Math.sin(time * 0.32) * 0.035) * scrollGlow;
  }
  if (atmosphereGlow?.material) {
    atmosphereGlow.material.opacity = 0.045 + Math.sin(time * 0.28) * 0.01;
  }
}

function queuePhotorealEarthTextures(preloaded, earthMaterial) {
  const applyEarthColor = (colorTexture) => {
    if (!colorTexture) return;
    earthMaterial.map = colorTexture;
    earthMaterial.needsUpdate = true;
  };

  if (preloaded.earthColor) applyEarthColor(preloaded.earthColor);
  else {
    loadImageEventually(ASSETS.earthColor)
      .then((image) => applyEarthColor(createBalancedEarthTexture(image, 8)))
      .catch(() => {});
  }

}

function createBalancedEarthTexture(image, anisotropy = 8) {
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth || image.width;
  canvas.height = image.naturalHeight || image.height;
  const ctx = canvas.getContext("2d", { alpha: false });
  ctx.filter = "brightness(0.86) contrast(1.12) saturate(0.9)";
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = "rgba(12, 28, 48, .16)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "source-over";
  return createTextureFromImage(canvas, anisotropy);
}

function createTextureFromImage(image, anisotropy = 6) {
  const texture = new THREE.Texture(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}

function loadImageEventually(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.onload = () => {
      if (typeof image.decode === "function") {
        image.decode().then(() => resolve(image)).catch(() => resolve(image));
      } else {
        resolve(image);
      }
    };
    image.onerror = reject;
    image.src = url;
  });
}

const timeReadout = document.getElementById("timeReadout");

function getRomeTime(date) {
  return date.toLocaleTimeString("it-IT", {
    timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
  });
}

function getShortTimeZone(date, timeZone) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    timeZoneName: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).formatToParts(date);
  return parts.find((part) => part.type === "timeZoneName")?.value || "";
}

function getUtcTime(date) {
  return date.toLocaleTimeString("en-GB", {
    timeZone: "UTC", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
  });
}

function getCompactUtcTime(date) {
  return date.toLocaleTimeString("en-GB", {
    timeZone: "UTC", hour: "2-digit", minute: "2-digit", hour12: false
  });
}

function getTimeHudLabel(date) {
  const zone = getShortTimeZone(date, "Europe/Rome");
  /* Compact label avoids overflowing the centered HUD chip on
     narrow desktops. The chip is sized for clarity (12px / wide
     letter-spacing) and the previous "Rome 02:24:38 CEST · UTC
     00:24:38" overflowed on viewports under ~1400px. UTC is
     duplicate clock data — Rome local with its abbreviation
     already tells the user the timezone, and visitors who need
     UTC can do the offset arithmetic. Mobile path keeps its own
     compact form because the chip there has its own layout
     constraints (narrow widths, smaller font). */
  if (isCompactViewport()) {
    return `${getRomeTime(date).slice(0, 5)} ${zone} · ${getCompactUtcTime(date)} UTC`;
  }
  return `Rome ${getRomeTime(date)} ${zone}`;
}

// Texture generators for known stages — new locations can register theirs here
// or fall back to the generic owned-stage texture pipeline.
const STAGE_PROCEDURAL_TEXTURE = {
  region: (earthImage) => createMediterraneanTexture(earthImage),
  sardinia: (earthImage) => createSardiniaOverviewTexture(earthImage),
  "kourou-site": (earthImage) => createKourouTexture(earthImage)
};

const GROUND_STAGE_CONFIG = {};

// Build the ground renderer config from the public registry so surface sizing,
// bounds, and future locations have one source of truth.
for (const loc of LOCATION_REGISTRY) {
  for (const stg of loc.stages) {
    if (stg.ground) {
      GROUND_STAGE_CONFIG[stg.id] = {
        width: stg.ground.planeWidth,
        height: stg.ground.planeHeight,
        bounds: stg.ground.bounds,
        sourceBounds: stg.ground.sourceBounds,
        surfaceScale: stg.ground.surfaceScale || 1.18,
        segments: stg.ground.segments
      };
    }
  }
}

function getBoundsCenter(bounds) {
  return {
    lon: (bounds.minLon + bounds.maxLon) * 0.5,
    lat: (bounds.minLat + bounds.maxLat) * 0.5
  };
}

function getBoundsSpan(bounds) {
  return {
    lon: bounds.maxLon - bounds.minLon,
    lat: bounds.maxLat - bounds.minLat
  };
}

function getStageSurfaceMetrics(stageId) {
  const config = GROUND_STAGE_CONFIG[stageId];
  const viewBounds = config.bounds;
  const sourceBounds = config.sourceBounds || config.bounds;
  const viewSpan = getBoundsSpan(viewBounds);
  const sourceSpan = getBoundsSpan(sourceBounds);
  const viewCenter = getBoundsCenter(viewBounds);
  const sourceCenter = getBoundsCenter(sourceBounds);
  const surfaceScale = config.surfaceScale || 1;
  const width = config.width * (sourceSpan.lon / viewSpan.lon) * surfaceScale;
  const height = config.height * (sourceSpan.lat / viewSpan.lat) * surfaceScale;
  const offsetX = -((viewCenter.lon - sourceCenter.lon) / sourceSpan.lon) * width;
  const offsetY = -((viewCenter.lat - sourceCenter.lat) / sourceSpan.lat) * height;

  return {
    bounds: viewBounds,
    sourceBounds,
    width,
    height,
    offsetX,
    offsetY,
    segments: config.segments || { width: 160, height: 112 }
  };
}

function normalizeSurface(surface) {
  const normalized = surface?.map ? surface : { map: surface };
  normalized.map.colorSpace = THREE.SRGBColorSpace;
  normalized.map.anisotropy = 12;
  if (normalized.heightMap) {
    normalized.heightMap.colorSpace = THREE.NoColorSpace;
    normalized.heightMap.anisotropy = 6;
  }
  return normalized;
}

function createSurfaceMaterial(surface) {
  return new THREE.MeshPhongMaterial({
    map: surface.map,
    displacementMap: surface.heightMap || null,
    displacementScale: surface.displacementScale || 0,
    displacementBias: surface.displacementBias || 0,
    specular: new THREE.Color(surface.specular || 0x1f3b4a),
    shininess: surface.shininess ?? 18,
    emissive: new THREE.Color(surface.emissive || 0x02070a),
    emissiveIntensity: surface.emissiveIntensity ?? 0.08,
    transparent: surface.transparent || false,
    depthWrite: !surface.transparent
  });
}

class SelfHostedTerrainGroundRenderer {
  constructor(runtime = {}) {
    this.runtime = runtime;
    this.earthImage = null;
    this.group = new THREE.Group();
    this.stages = {};
    this.stagePlanes = {};
    this.stageBackings = {};
    this.stageImagery = new Set();
    this.interactive = {};
    this.labelAnchors = {};
  }

  mount(parentScene) {
    // Build all stages, pins, and labels from the registry
    for (const location of LOCATION_REGISTRY) {
      for (let si = 0; si < location.stages.length; si++) {
        const stageConfig = location.stages[si];
        const stageId = stageConfig.id;

        // Create terrain stage with a known local texture generator.
        const textureGen = STAGE_PROCEDURAL_TEXTURE[stageId];
        const texture = textureGen ? textureGen(this.earthImage) : createNeutralStageTexture(stageId);
        this.stages[stageId] = this.createStage(stageId, texture);

        // Create pins, anchors, and labels from the stage's targets
        for (const target of stageConfig.targets) {
          const anchorKey = `${stageId}_${target.id}`;
          const anchor = this.addAnchor(stageId, anchorKey, target.lon, target.lat);

          if (target.nextStageIndex !== undefined) {
            // Interactive pin — clicking advances to next descent stage
            const locId = location.id;
            const nextIdx = target.nextStageIndex;
            const action = () => enterStage(locId, nextIdx);
            const pin = this.createMapPin({
              action,
              radius: target.pinRadius || 0.048,
              hitRadius: target.hitRadius || 0.14
            });
            pin.group.position.copy(anchor.position);
            this.stages[stageId].add(pin.group);
            if (!this.interactive[stageId]) this.interactive[stageId] = [];
            this.interactive[stageId].push(pin.hit);

            addHtmlLabel({
              mode: stageId,
              label: target.label,
              detail: target.detail,
              getWorldPosition: () => this.getAnchorWorld(anchorKey),
              action
            });
          } else {
            // Static pin (deepest stage — no further descent)
            const pin = this.createMapPin({ radius: target.pinRadius || 0.048, hitRadius: target.hitRadius || 0.14 });
            pin.group.name = target.id;
            pin.group.position.copy(anchor.position);
            this.stages[stageId].add(pin.group);

            addHtmlLabel({
              mode: stageId,
              label: target.label,
              detail: target.detail,
              getWorldPosition: () => this.getAnchorWorld(anchorKey)
            });
          }
        }
      }
    }

    this.group.visible = false;
    parentScene.add(this.group);
  }

  createStage(stageId, texture) {
    const metrics = getStageSurfaceMetrics(stageId);
    const surface = normalizeSurface(texture);

    const stageGroup = new THREE.Group();
    stageGroup.visible = false;
    // Infinite ocean backdrop — oversized so camera drift never reveals edges
    const backing = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 96, 1, 1),
      new THREE.MeshBasicMaterial({ map: createGroundBackdropTexture(stageId) })
    );
    backing.position.z = -0.06;
    stageGroup.add(backing);
    this.stageBackings[stageId] = backing;

    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(metrics.width, metrics.height, metrics.segments.width, metrics.segments.height),
      createSurfaceMaterial(surface)
    );
    plane.position.set(metrics.offsetX, metrics.offsetY, 0);
    plane.userData.surfaceStage = stageId;
    stageGroup.add(plane);
    this.stagePlanes[stageId] = plane;
    this.group.add(stageGroup);
    return stageGroup;
  }

  hasStageImagery(stageId) {
    return this.stageImagery.has(stageId);
  }

  applyPreparedStageImagery(stageId, prepared) {
    if (!this.stagePlanes[stageId] || !prepared?.surface) return;
    this.stageImagery.add(stageId);
    this.replaceStageSurface(stageId, prepared.surface);
    if (prepared.backdrop) this.replaceStageBackdrop(stageId, prepared.backdrop);
  }

  replaceStageSurface(stageId, texture) {
    const plane = this.stagePlanes[stageId];
    if (!plane) return;
    const oldMaterial = plane.material;
    plane.material = createSurfaceMaterial(normalizeSurface(texture));
    oldMaterial?.map?.dispose?.();
    oldMaterial?.displacementMap?.dispose?.();
    oldMaterial?.dispose?.();
  }

  replaceStageBackdrop(stageId, texture) {
    const backing = this.stageBackings[stageId];
    if (!backing) return;
    const oldMaterial = backing.material;
    backing.material = new THREE.MeshBasicMaterial({ map: texture });
    oldMaterial?.map?.dispose?.();
    oldMaterial?.dispose?.();
  }

  addAnchor(stageId, key, lon, lat) {
    const projected = this.project(stageId, lon, lat);
    const anchor = new THREE.Object3D();
    anchor.position.set(projected.x, projected.y, 0.09);
    this.stages[stageId].add(anchor);
    this.labelAnchors[key] = anchor;
    return anchor;
  }

  showStage(stageId) {
    this.group.visible = true;
    Object.entries(this.stages).forEach(([id, stageGroup]) => {
      stageGroup.visible = id === stageId;
      stageGroup.scale.setScalar(1);
      stageGroup.position.set(0, 0, 0);
      stageGroup.renderOrder = 0;
    });
  }

  setMapPinsVisible(visible) {
    Object.values(this.stages).forEach((stageGroup) => {
      stageGroup.traverse((child) => {
        if (child.userData.mapPin) child.visible = visible;
      });
    });
  }

  hide() {
    this.group.visible = false;
    Object.values(this.stages).forEach((stageGroup) => {
      stageGroup.visible = false;
    });
  }

  getInteractiveForMode(mode) {
    const match = findLocationByMode(mode);
    if (!match) return [];
    return this.interactive[match.stage.id] || [];
  }

  getNearestScreenAction(mode, x, y, activeCamera, viewport) {
    const match = findLocationByMode(mode);
    if (!match) return null;

    let nearest = null;
    for (const target of match.stage.targets) {
      if (target.nextStageIndex === undefined) continue;
      const anchorKey = `${match.stage.id}_${target.id}`;
      const anchor = this.labelAnchors[anchorKey];
      if (!anchor) continue;
      const projected = anchor.getWorldPosition(new THREE.Vector3()).project(activeCamera);
      const sx = (projected.x * 0.5 + 0.5) * viewport.width;
      const sy = (-projected.y * 0.5 + 0.5) * viewport.height;
      const dist = Math.hypot(x - sx, y - sy);
      if (dist <= 76 && (!nearest || dist < nearest.distance)) {
        const locId = match.location.id;
        const nextIdx = target.nextStageIndex;
        nearest = { action: () => enterStage(locId, nextIdx), distance: dist };
      }
    }

    return nearest?.action || null;
  }

  resize() {}

  update() {
    if (!this.group.visible) return;
    if (REDUCED_MOTION) return;
    this.group.traverse((child) => {
      if (child.userData.spins) child.rotation.z += 0.006;
    });
  }

  dispose() {
    this.group.traverse((child) => {
      child.geometry?.dispose?.();
      child.material?.dispose?.();
    });
  }

  project(stageId, lon, lat) {
    const { sourceBounds, width, height, offsetX, offsetY } = getStageSurfaceMetrics(stageId);
    const bounds = sourceBounds;
    const u = (lon - bounds.minLon) / (bounds.maxLon - bounds.minLon);
    const v = (lat - bounds.minLat) / (bounds.maxLat - bounds.minLat);
    return {
      x: offsetX + (u - 0.5) * width,
      y: offsetY + (v - 0.5) * height
    };
  }

  getAnchorWorld(key) {
    return this.labelAnchors[key].getWorldPosition(new THREE.Vector3());
  }

  createMapPin({ action = null, radius = 0.034, hitRadius = 0.13 } = {}) {
    const group = new THREE.Group();
    group.userData.spins = true;
    group.userData.mapPin = true;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.82, radius, 96),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.74, side: THREE.DoubleSide })
    );
    group.add(ring);
    const core = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 0.28, 32),
      new THREE.MeshBasicMaterial({ color: 0xe63946, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
    );
    core.position.z = 0.004;
    group.add(core);
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(radius * 1.28, radius * 1.32, 96),
      new THREE.MeshBasicMaterial({ color: 0xe63946, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
    );
    halo.position.z = 0.002;
    group.add(halo);

    let hit = null;
    if (action) {
      hit = new THREE.Mesh(
        new THREE.CircleGeometry(hitRadius, 48),
        new THREE.MeshBasicMaterial({
          color: 0xe63946,
          transparent: true,
          opacity: 0.001,
          depthWrite: false,
          side: THREE.DoubleSide
        })
      );
      hit.position.z = 0.006;
      hit.userData.action = action;
      group.add(hit);
    }

    return { group, hit };
  }
}

function createMediterraneanTexture(earthImage = null) {
  const width = 2048;
  const height = 1220;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  if (earthImage) {
    drawEarthImageryCrop(ctx, earthImage, GROUND_STAGE_CONFIG.region.sourceBounds, width, height, 0.92);
    repairNoDataPixels(ctx, width, height, "region");
    applyStageExposureLift(ctx, width, height, "region", 0.04);
    balanceSatelliteLuminance(ctx, width, height, "region");
    ctx.fillStyle = "rgba(2, 9, 17, .03)";
    ctx.fillRect(0, 0, width, height);
  } else {
    const sea = ctx.createLinearGradient(0, 0, width, height);
    sea.addColorStop(0, "#14355a");
    sea.addColorStop(0.35, "#1e5888");
    sea.addColorStop(0.72, "#154d72");
    sea.addColorStop(1, "#0e2238");
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, width, height);
  }
  drawNoiseRect(ctx, width, height, 5200, "rgba(255,255,255,.032)", 0.8, 2.4);
  drawNoiseRect(ctx, width, height, 2800, "rgba(0,0,0,.055)", 1.2, 3.8);
  if (!earthImage) drawSeaLines(ctx, width, height, 22);

  const toCanvas = createStageMapper("region", width, height, { useSourceBounds: true });
  const transparentLand = "rgba(0,0,0,0)";
  const land = earthImage ? transparentLand : "#60694a";
  const dryLand = earthImage ? transparentLand : "#81704a";
  const northLand = earthImage ? transparentLand : "#707b58";
  const italyLand = earthImage ? transparentLand : "#757452";
  const corsicaLand = earthImage ? transparentLand : "#6c7352";
  const sardiniaLand = earthImage ? "rgba(113,128,90,.025)" : "#71805a";
  const coast = earthImage ? "rgba(255,255,255,.12)" : "rgba(255,255,255,.4)";

  drawStagePolygon(ctx, toCanvas, [[-7.5, 45.5], [1.4, 45.5], [3.4, 43.6], [2.5, 41.7], [-.6, 41.2], [-.4, 39.2], [-3.5, 36.1], [-7.5, 36.4]], land, coast);
  drawStagePolygon(ctx, toCanvas, [[-1.6, 45.5], [9.2, 45.5], [8.3, 43.0], [5.3, 42.6], [3.4, 43.6], [1.4, 45.5]], northLand, coast);
  drawStagePolygon(ctx, toCanvas, [[7.4, 45.5], [10.6, 44.6], [12.2, 42.4], [14.7, 41.2], [15.8, 39.0], [14.4, 37.9], [12.6, 39.6], [11.1, 41.7], [9.4, 43.1], [7.4, 45.5]], italyLand, coast);
  drawStagePolygon(ctx, toCanvas, [[-7.5, 35.8], [-1.6, 35.0], [4.1, 36.4], [10.4, 36.8], [13.0, 34.2], [20.5, 32.4], [20.5, 28.2], [-7.5, 28.2]], dryLand, coast);
  drawStagePolygon(ctx, toCanvas, [[12.0, 38.4], [14.8, 38.2], [15.5, 37.2], [13.5, 36.5], [11.8, 37.1]], dryLand, coast);
  drawStagePolygon(ctx, toCanvas, [[8.54, 43.04], [9.5, 42.74], [9.52, 41.58], [8.98, 41.24], [8.54, 42.08]], corsicaLand, coast);
  drawStagePolygon(ctx, toCanvas, getSardiniaOutline(), sardiniaLand, earthImage ? "rgba(255,255,255,.22)" : coast);

  const [sx, sy] = toCanvas(LOCATIONS.sardiniaFocus.lon, LOCATIONS.sardiniaFocus.lat);
  drawMapTarget(ctx, sx, sy, 14, "rgba(230,57,70,.55)");
  drawOpticalVignette(ctx, width, height, earthImage ? 0.08 : 0.18);
  return createSurfaceBundle(canvas, {
    displacementScale: earthImage ? 0.012 : 0.014,
    shininess: 26,
    specular: 0x274b5d,
    emissive: 0x2a2d2b,
    emissiveIntensity: 0.16
  });
}

function createOwnedStageTexture(stageId, image) {
  const tuning = {
    region: { displacementScale: 0.016, shininess: 24, specular: 0x34556a, maxWidth: 2240, relief: true },
    sardinia: { displacementScale: 0.036, shininess: 20, specular: 0x2d4f5f, maxWidth: 2140, relief: true },
    "kourou-site": { displacementScale: 0.046, shininess: 26, specular: 0x2f5a65, maxWidth: 2140, relief: true }
  }[stageId] || { displacementScale: 0.02, shininess: 20, specular: 0x203846, maxWidth: 2048, relief: true };
  const naturalWidth = image.naturalWidth || image.width || tuning.maxWidth;
  const naturalHeight = image.naturalHeight || image.height || Math.round(tuning.maxWidth * 0.68);
  const scale = Math.min(1, tuning.maxWidth / naturalWidth);
  const width = Math.max(1024, Math.round(naturalWidth * scale));
  const height = Math.max(720, Math.round(naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (stageId === "sardinia") {
    ctx.filter = "saturate(1.10) contrast(1.05) brightness(1.18)";
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  } else {
    ctx.filter = stageId === "kourou-site"
      ? "saturate(1.12) contrast(1.05) brightness(1.18)"
      : "saturate(1.06) contrast(1.04) brightness(1.03)";
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  }
  ctx.restore();

  if (stageId === "kourou-site") softenTileSeams(ctx, canvas.width, canvas.height, 512, 16);
  repairNoDataPixels(ctx, canvas.width, canvas.height, stageId);
  applyStageExposureLift(ctx, canvas.width, canvas.height, stageId, stageId === "kourou-site" ? 0.14 : 0.06);
  balanceSatelliteLuminance(ctx, canvas.width, canvas.height, stageId);

  if (stageId === "region" || stageId === "sardinia" || stageId === "kourou-site") {
    normalizeSatelliteWater(ctx, canvas.width, canvas.height, stageId);
  }

  ctx.fillStyle = stageId === "region"
    ? "rgba(4, 12, 22, .03)"
    : stageId === "sardinia"
      ? "rgba(3, 10, 16, .015)"
      : "rgba(2, 8, 10, .01)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const toCanvas = createStageMapper(stageId, canvas.width, canvas.height, { useSourceBounds: true });
  const target = stageId === "region" ? LOCATIONS.sardiniaFocus : getStagePrimaryTarget(stageId);
  if (target) {
    const [targetX, targetY] = toCanvas(target.lon, target.lat);
    drawMapTarget(ctx, targetX, targetY, 14, "rgba(230,57,70,.55)");
  }
  drawOpticalVignette(ctx, canvas.width, canvas.height, stageId === "region" ? 0.024 : stageId === "sardinia" ? 0.02 : 0.018);

  return createSurfaceBundle(canvas, {
    displacementScale: tuning.displacementScale,
    shininess: tuning.shininess,
    specular: tuning.specular,
    emissive: 0x30312a,
    emissiveIntensity: 0.28,
    transparent: false,
    relief: tuning.relief
  });
}

function createSardiniaOverviewTexture(earthImage = null) {
  const width = 1720;
  const height = 1280;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  if (earthImage) {
    drawEarthImageryCrop(ctx, earthImage, GROUND_STAGE_CONFIG.sardinia.sourceBounds, width, height, 0.7);
    repairNoDataPixels(ctx, width, height, "sardinia");
    applyStageExposureLift(ctx, width, height, "sardinia", 0.1);
    balanceSatelliteLuminance(ctx, width, height, "sardinia");
    ctx.fillStyle = "rgba(4, 14, 24, .04)";
    ctx.fillRect(0, 0, width, height);
  } else {
    const sea = ctx.createLinearGradient(0, 0, width, height);
    sea.addColorStop(0, "#163858");
    sea.addColorStop(0.48, "#135074");
    sea.addColorStop(1, "#0e2838");
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, width, height);
  }
  drawNoiseRect(ctx, width, height, 5200, "rgba(255,255,255,.034)", 0.8, 2.8);
  if (!earthImage) drawSeaLines(ctx, width, height, 10, 0.018);

  const toCanvas = createStageMapper("sardinia", width, height, { useSourceBounds: true });
  const sardinia = getSardiniaOutline();
  const land = ctx.createLinearGradient(0, height * 0.12, width, height);
  land.addColorStop(0, earthImage ? "rgba(80, 101, 66, .34)" : "#5e704b");
  land.addColorStop(0.46, earthImage ? "rgba(139, 121, 78, .38)" : "#927d55");
  land.addColorStop(1, earthImage ? "rgba(50, 78, 57, .4)" : "#3d5b46");
  drawStagePolygon(ctx, toCanvas, sardinia, land, earthImage ? "rgba(255,255,255,.2)" : "rgba(255,255,255,.48)", true);

  ctx.save();
  const [clipX, clipY] = toCanvas(8.22, 41.12);
  ctx.beginPath();
  sardinia.forEach(([lon, lat], index) => {
    const [x, y] = toCanvas(lon, lat);
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.clip();
  drawNoiseRect(ctx, width, height, 3600, "rgba(255,255,255,.034)", 0.7, 2.6);
  drawNoiseRect(ctx, width, height, 2200, "rgba(0,0,0,.052)", 0.9, 3.2);
  drawSatelliteTerrainMottle(ctx, width, height, 5000, 0.38);
  drawTerrainRidgeShadows(ctx, width, height, 24, 0.095);
  drawLocalContours(ctx, width, height, clipX, clipY);
  ctx.restore();

  drawOpticalVignette(ctx, width, height, earthImage ? 0.06 : 0.14);
  return createSurfaceBundle(canvas, {
    displacementScale: 0.05,
    shininess: 20,
    specular: 0x203846,
    emissive: 0x2a2d24,
    emissiveIntensity: 0.16
  });
}

function createSurfaceBundle(canvas, options = {}) {
  const map = new THREE.CanvasTexture(canvas);
  const heightMap = options.relief === false || !options.displacementScale
    ? null
    : createHeightMapFromColor(canvas);
  return {
    map,
    heightMap,
    displacementScale: options.displacementScale || 0,
    displacementBias: options.displacementBias || 0,
    shininess: options.shininess ?? 18,
    specular: options.specular || 0x1f3b4a,
    emissive: options.emissive || 0x02070a,
    emissiveIntensity: options.emissiveIntensity ?? 0.06,
    transparent: options.transparent || false
  };
}

function createKourouTexture(earthImage = null) {
  const width = 2048;
  const height = 1440;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  if (earthImage) {
    drawEarthImageryCrop(ctx, earthImage, GROUND_STAGE_CONFIG["kourou-site"].sourceBounds, width, height, 0.96);
    repairNoDataPixels(ctx, width, height, "kourou-site");
    applyStageExposureLift(ctx, width, height, "kourou-site", 0.16);
    normalizeSatelliteWater(ctx, width, height, "kourou-site");
    balanceSatelliteLuminance(ctx, width, height, "kourou-site");
    ctx.fillStyle = "rgba(2, 10, 12, .02)";
    ctx.fillRect(0, 0, width, height);
  } else {
    // Ocean base — bright Atlantic blue (visible in all lighting conditions)
    const sea = ctx.createLinearGradient(0, 0, width, height);
    sea.addColorStop(0, "#1a4872");
    sea.addColorStop(0.35, "#2868a0");
    sea.addColorStop(0.7, "#1d5580");
    sea.addColorStop(1, "#122e48");
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, width, height);
  }
  drawNoiseRect(ctx, width, height, 4000, "rgba(255,255,255,.04)", 0.8, 2.4);
  if (!earthImage) drawSeaLines(ctx, width, height, 16, 0.018);

  // Coordinate mapper for Kourou site bounds
  const toCanvas = createStageMapper("kourou-site", width, height, { useSourceBounds: true });

  // French Guiana coastline, drawn with CSG inland of the shore rather than
  // over open water. This remains a self-hosted placeholder until dedicated
  // Kourou imagery is added to assets/geo/imagery.
  const coastline = [
    [-54.82, 4.82], [-54.48, 5.08], [-54.12, 5.26], [-53.68, 5.38],
    [-53.24, 5.44], [-52.88, 5.4], [-52.56, 5.34], [-52.18, 5.24],
    [-51.86, 5.12], [-51.58, 4.92], [-51.28, 4.46], [-51.05, 4.02],
    [-50.92, 3.56], [-50.92, 3.0], [-55, 3.0], [-55, 4.42]
  ];

  // Draw land mass — bright tropical green (clearly visible)
  const land = ctx.createLinearGradient(0, height * 0.1, width, height * 0.9);
  land.addColorStop(0, "#4a8a38");
  land.addColorStop(0.3, "#5da845");
  land.addColorStop(0.6, "#468a35");
  land.addColorStop(1, "#387828");
  ctx.beginPath();
  coastline.forEach(([lon, lat], i) => {
    const [x, y] = toCanvas(lon, lat);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = earthImage ? "rgba(63, 122, 48, .18)" : land;
  ctx.fill();
  ctx.strokeStyle = earthImage ? "rgba(255,255,255,.18)" : "rgba(255,255,255,.3)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Land detail — noise and terrain
  ctx.save();
  ctx.beginPath();
  coastline.forEach(([lon, lat], i) => {
    const [x, y] = toCanvas(lon, lat);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.clip();
  drawNoiseRect(ctx, width, height, 3000, "rgba(255,255,255,.04)", 0.6, 2.8);
  drawNoiseRect(ctx, width, height, 2000, "rgba(0,0,0,.06)", 0.8, 3.2);
  drawSatelliteTerrainMottle(ctx, width, height, 4000, 0.5);
  drawTerrainRidgeShadows(ctx, width, height, 20, 0.12);

  // River features (Approuague, Mahury, Sinnamary)
  ctx.strokeStyle = "rgba(15,60,100,.35)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const river1 = [[-52.8, 4.85], [-52.9, 4.6], [-53.1, 4.3], [-53.3, 4.0]];
  river1.forEach(([lon, lat], i) => { const [x, y] = toCanvas(lon, lat); i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); });
  ctx.stroke();
  ctx.beginPath();
  const river2 = [[-52.3, 5.08], [-52.45, 4.8], [-52.6, 4.5], [-52.8, 4.2]];
  river2.forEach(([lon, lat], i) => { const [x, y] = toCanvas(lon, lat); i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); });
  ctx.stroke();
  ctx.restore();

  // CSG launch complex marker
  const [kx, ky] = toCanvas(-52.768, 5.236);
  drawMapTarget(ctx, kx, ky, 32, "rgba(230,57,70,.78)");
  drawOpticalVignette(ctx, width, height, earthImage ? 0.05 : 0.08);
  return createSurfaceBundle(canvas, {
    displacementScale: 0.04,
    shininess: 28,
    specular: 0x3a6a48,
    emissive: 0x26321f,
    emissiveIntensity: 0.26
  });
}

function createNeutralStageTexture(stageId) {
  const width = 512;
  const height = 320;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#10263a");
  gradient.addColorStop(1, "#06101c");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  return createSurfaceBundle(canvas, {
    displacementScale: 0,
    shininess: 10,
    specular: 0x14283a,
    emissiveIntensity: 0.04,
    relief: false
  });
}

function createGroundBackdropTexture(stageId) {
  const width = 2048;
  const height = 1440;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  // Fallback must never read as a blue frame if a camera handoff exposes it.
  const sea = ctx.createRadialGradient(width * 0.5, height * 0.44, 0, width * 0.5, height * 0.44, width * 0.72);
  sea.addColorStop(0, "#071019");
  sea.addColorStop(0.42, "#050b12");
  sea.addColorStop(0.74, "#02060b");
  sea.addColorStop(1, "#000000");
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, width, height);
  drawNoiseRect(ctx, width, height, 5000, "rgba(180,224,255,.02)", 0.7, 2.6);
  drawOpticalVignette(ctx, width, height, 0.18);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 6;
  return texture;
}

function createImageBackdropTexture(stageId, image) {
  const width = 2048;
  const height = 1365;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const scale = Math.max(width / image.width, height / image.height) * (stageId === "region" ? 1.42 : stageId === "sardinia" ? 1.34 : 1.28);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  const dx = (width - drawWidth) / 2;
  const dy = (height - drawHeight) / 2;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.filter = stageId === "sardinia"
      ? "saturate(1.08) contrast(1.02) brightness(1.08)"
      : "saturate(1.04) contrast(1.01) brightness(1.06)";
  ctx.drawImage(image, dx, dy, drawWidth, drawHeight);
  ctx.restore();

  balanceSatelliteLuminance(ctx, width, height, stageId);

  ctx.fillStyle = stageId === "region" ? "rgba(2,8,16,.015)" : "rgba(2,8,16,.025)";
  ctx.fillRect(0, 0, width, height);
  drawNoiseRect(ctx, width, height, 1200, "rgba(190,225,255,.008)", 0.7, 2.4);
  drawOpticalVignette(ctx, width, height, stageId === "region" ? 0.035 : 0.07);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 6;
  return texture;
}

function createHeightMapFromColor(canvas) {
  const source = canvas.getContext("2d", { willReadFrequently: true });
  const { width, height } = canvas;
  const image = source.getImageData(0, 0, width, height);
  const data = image.data;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const waterSignal = clamp((b - r * 0.68 - g * 0.08) / 78, 0, 1) * clamp((150 - r) / 115, 0, 1);
      const vegetationSignal = clamp((g - b * 0.42) / 120, 0, 1);
      const dryLandSignal = clamp((r * 0.62 + g * 0.76 - b * 0.82) / 150, 0, 1);
      const landSignal = clamp(Math.max(vegetationSignal, dryLandSignal) * (1 - waterSignal * 0.88), 0, 1);
      const fine = fract(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453);
      const ridge = Math.sin(x * 0.026 + y * 0.018) * 0.5 + 0.5;
      const broadRelief = Math.sin(x * 0.012 - y * 0.017) * 0.5 + 0.5;
      const landHeight = 42 + ridge * 58 + broadRelief * 34 + fine * 18;
      const seaHeight = 1 + fine * 2.5;
      const heightValue = landSignal * landHeight + (1 - landSignal) * seaHeight;
      data[i] = heightValue;
      data[i + 1] = heightValue;
      data[i + 2] = heightValue;
      data[i + 3] = 255;
    }
  }
  const heightCanvas = document.createElement("canvas");
  heightCanvas.width = width;
  heightCanvas.height = height;
  heightCanvas.getContext("2d", { willReadFrequently: true }).putImageData(image, 0, 0);
  return new THREE.CanvasTexture(heightCanvas);
}

function drawEarthImageryCrop(ctx, image, bounds, width, height, opacity = 1) {
  const sx = ((bounds.minLon + 180) / 360) * image.width;
  const sy = ((90 - bounds.maxLat) / 180) * image.height;
  const sw = ((bounds.maxLon - bounds.minLon) / 360) * image.width;
  const sh = ((bounds.maxLat - bounds.minLat) / 180) * image.height;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.globalAlpha = opacity;
  ctx.drawImage(image, sx, sy, sw, sh, 0, 0, width, height);
  ctx.restore();
}

function softenTileSeams(ctx, width, height, cellSize = 512, band = 14) {
  const copy = document.createElement("canvas");
  copy.width = width;
  copy.height = height;
  copy.getContext("2d", { willReadFrequently: true }).drawImage(ctx.canvas, 0, 0);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.filter = `blur(${Math.max(5, band * 0.72)}px)`;
  ctx.globalAlpha = 0.72;

  for (let x = cellSize; x < width; x += cellSize) {
    const sx = Math.max(0, x - band);
    const sw = Math.min(width - sx, band * 2);
    ctx.drawImage(copy, sx, 0, sw, height, sx, 0, sw, height);
  }

  for (let y = cellSize; y < height; y += cellSize) {
    const sy = Math.max(0, y - band);
    const sh = Math.min(height - sy, band * 2);
    ctx.drawImage(copy, 0, sy, width, sh, 0, sy, width, sh);
  }
  ctx.restore();
}

function normalizeSatelliteWater(ctx, width, height, stageId) {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const strength = stageId === "region" ? 0.46 : stageId === "site" ? 0.48 : stageId === "kourou-site" ? 0.46 : 0.58;

  for (let y = 0; y < height; y += 1) {
    const fy = y / Math.max(1, height - 1);
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const waterSignal = clamp((b - r * 0.78 - g * 0.04) / 68, 0, 1) * clamp((118 - r) / 96, 0, 1);
      if (waterSignal < 0.18) continue;

      const fx = x / Math.max(1, width - 1);
      const seaR = stageId === "region" ? 16 + fx * 12 + fy * 6 : 12 + fx * 10 + fy * 5;
      const seaG = stageId === "region" ? 54 + fx * 18 + fy * 10 : 42 + fx * 16 + fy * 9;
      const seaB = stageId === "region" ? 98 + fx * 34 + fy * 18 : 80 + fx * 30 + fy * 16;
      const mix = waterSignal * strength;
      data[i] = lerp(r, seaR, mix);
      data[i + 1] = lerp(g, seaG, mix);
      data[i + 2] = lerp(b, seaB, mix);
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

function balanceSatelliteLuminance(ctx, width, height, stageId) {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const highlightLimit = stageId === "region" ? 168 : stageId === "kourou-site" ? 184 : 202;
  const shadowLift = stageId === "kourou-site" ? 48 : stageId === "region" ? 36 : 28;
  const midLift = stageId === "kourou-site" ? 20 : stageId === "region" ? 18 : 14;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const luma = r * 0.2126 + g * 0.7152 + b * 0.0722;
    const shadow = smoothstep(112, 18, luma);
    const highlight = smoothstep(highlightLimit, 245, luma);
    const mid = smoothstep(58, 150, luma) * (1 - highlight * 0.72);

    data[i] = clamp(r + shadow * shadowLift + mid * midLift - highlight * (stageId === "region" ? 84 : 24), 0, 255);
    data[i + 1] = clamp(g + shadow * shadowLift + mid * midLift - highlight * (stageId === "region" ? 72 : 20), 0, 255);
    data[i + 2] = clamp(b + shadow * (shadowLift + 4) + mid * (midLift + 2) - highlight * (stageId === "region" ? 46 : 16), 0, 255);
  }

  ctx.putImageData(imageData, 0, 0);
}

function repairNoDataPixels(ctx, width, height, stageId) {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  for (let y = 0; y < height; y += 1) {
    const fy = y / Math.max(1, height - 1);
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      if (a > 12 && r + g + b > 18) continue;

      const fx = x / Math.max(1, width - 1);
      const isRegionalLandBand = stageId === "region" && fy > 0.58;
      const isTropicalLand = stageId === "kourou-site" && fy > 0.32;
      if (isRegionalLandBand) {
        data[i] = Math.round(116 + fx * 14);
        data[i + 1] = Math.round(108 + fy * 12);
        data[i + 2] = Math.round(82 + fx * 8);
      } else if (isTropicalLand) {
        data[i] = Math.round(62 + fx * 16);
        data[i + 1] = Math.round(112 + fy * 28);
        data[i + 2] = Math.round(52 + fx * 10);
      } else {
        data[i] = Math.round(8 + fx * 9);
        data[i + 1] = Math.round(32 + fy * 14);
        data[i + 2] = Math.round(58 + fx * 18);
      }
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(imageData, 0, 0);
}

function applyStageExposureLift(ctx, width, height, stageId, amount = 0.16) {
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const warmth = stageId === "site" || stageId === "kourou-site" ? "255,244,210" : "222,238,255";
  const broad = ctx.createRadialGradient(
    width * 0.48,
    height * 0.44,
    0,
    width * 0.48,
    height * 0.44,
    Math.max(width, height) * 0.68
  );
  broad.addColorStop(0, `rgba(${warmth},${amount})`);
  broad.addColorStop(0.52, `rgba(${warmth},${amount * 0.48})`);
  broad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = broad;
  ctx.fillRect(0, 0, width, height);

  const horizon = ctx.createLinearGradient(0, 0, 0, height);
  horizon.addColorStop(0, `rgba(194,224,255,${amount * 0.28})`);
  horizon.addColorStop(0.5, "rgba(255,255,255,0)");
  horizon.addColorStop(1, `rgba(255,228,184,${amount * 0.22})`);
  ctx.fillStyle = horizon;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function drawOpticalVignette(ctx, width, height, strength) {
  const gradient = ctx.createRadialGradient(width * 0.52, height * 0.46, 0, width * 0.52, height * 0.46, width * 0.72);
  gradient.addColorStop(0, "rgba(255,255,255,.04)");
  gradient.addColorStop(0.58, "rgba(255,255,255,0)");
  gradient.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

function createStageMapper(stageId, width, height, options = {}) {
  const config = GROUND_STAGE_CONFIG[stageId];
  const bounds = options.useSourceBounds ? (config.sourceBounds || config.bounds) : config.bounds;
  return (lon, lat) => [
    ((lon - bounds.minLon) / (bounds.maxLon - bounds.minLon)) * width,
    height - ((lat - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * height
  ];
}

function getStagePrimaryTarget(stageId) {
  for (const location of LOCATION_REGISTRY) {
    const stage = location.stages.find((candidate) => candidate.id === stageId);
    if (stage?.targets?.length) return stage.targets[0];
  }
  return null;
}

function getSardiniaOutline() {
  return [
    [8.15, 41.24], [8.32, 41.18], [8.5, 41.22], [8.72, 41.16],
    [8.94, 41.08], [9.17, 41.0], [9.38, 40.88], [9.58, 40.72],
    [9.74, 40.53], [9.84, 40.34], [9.76, 40.14], [9.68, 39.95],
    [9.62, 39.72], [9.67, 39.5], [9.56, 39.32], [9.36, 39.18],
    [9.12, 39.07], [8.92, 38.95], [8.72, 39.02], [8.56, 39.18],
    [8.45, 39.36], [8.36, 39.58], [8.22, 39.8], [8.12, 40.05],
    [8.04, 40.3], [8.1, 40.52], [8.25, 40.7], [8.18, 40.88],
    [8.08, 41.08], [8.15, 41.24]
  ];
}

function drawStagePolygon(ctx, toCanvas, points, fill, stroke = "rgba(255,255,255,.5)") {
  ctx.save();
  ctx.beginPath();
  points.forEach(([lon, lat], index) => {
    const [x, y] = toCanvas(lon, lat);
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.strokeStyle = "rgba(191,234,255,.075)";
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.restore();
}

function drawMapTarget(ctx, x, y, radius, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, radius * 0.095);
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = color.replace(".78", ".92");
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawNoiseRect(ctx, width, height, count, color, minRadius, maxRadius) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i += 1) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const r = minRadius + Math.random() * (maxRadius - minRadius);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSeaLines(ctx, width, height, count, opacity = 0.028) {
  ctx.save();
  ctx.strokeStyle = `rgba(255,255,255,${opacity})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < count; i += 1) {
    const y = height * (0.08 + i / count * 0.86);
    ctx.beginPath();
    for (let x = -40; x <= width + 40; x += 54) {
      const yy = y + Math.sin(x * 0.012 + i * 0.9) * 9 + Math.cos(x * 0.006 + i) * 5;
      if (x === -40) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawSatelliteTerrainMottle(ctx, width, height, count, opacity = 0.5) {
  const palette = [
    `rgba(40,64,42,${0.13 * opacity})`,
    `rgba(68,93,53,${0.14 * opacity})`,
    `rgba(122,112,71,${0.16 * opacity})`,
    `rgba(160,143,91,${0.12 * opacity})`,
    `rgba(32,48,38,${0.12 * opacity})`,
    `rgba(202,190,144,${0.075 * opacity})`
  ];
  ctx.save();
  ctx.globalCompositeOperation = "source-over";
  for (let i = 0; i < count; i += 1) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const rx = 6 + Math.random() * 38;
    const ry = 2 + Math.random() * 18;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.random() * Math.PI);
    ctx.fillStyle = palette[Math.floor(Math.random() * palette.length)];
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawTerrainRidgeShadows(ctx, width, height, count, opacity = 0.16) {
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.strokeStyle = `rgba(22,30,25,${opacity})`;
  ctx.lineWidth = Math.max(3, width * 0.003);
  ctx.lineCap = "round";
  ctx.filter = `blur(${Math.max(1.5, width * 0.0012)}px)`;
  for (let i = 0; i < count; i += 1) {
    const x = width * (-0.05 + Math.random() * 0.9);
    const y = height * (0.08 + Math.random() * 0.84);
    const length = width * (0.18 + Math.random() * 0.34);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(
      x + length * 0.28,
      y - height * (0.012 + Math.random() * 0.03),
      x + length * 0.68,
      y + height * (0.008 + Math.random() * 0.028),
      x + length,
      y + height * (Math.random() * 0.04 - 0.02)
    );
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = "screen";
  ctx.strokeStyle = `rgba(235,230,190,${opacity * 0.44})`;
  ctx.lineWidth = Math.max(2, width * 0.0016);
  for (let i = 0; i < count * 0.6; i += 1) {
    const x = width * (0.05 + Math.random() * 0.84);
    const y = height * (0.12 + Math.random() * 0.78);
    const length = width * (0.08 + Math.random() * 0.18);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + length, y + height * (Math.random() * 0.018 - 0.009));
    ctx.stroke();
  }
  ctx.restore();
}

function drawLocalContours(ctx, width, height) {
  ctx.strokeStyle = "rgba(255,255,255,.025)";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 26; i += 1) {
    const y = height * (0.14 + i * 0.028);
    ctx.beginPath();
    for (let x = width * 0.2; x < width * 0.86; x += 28) {
      const yy = y + Math.sin(x * 0.011 + i * 1.3) * 16 + Math.cos(x * 0.007 + i) * 9;
      if (x === width * 0.2) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function drawNoise(ctx, size, count, color, minRadius, maxRadius) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = minRadius + Math.random() * (maxRadius - minRadius);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawContours(ctx, size) {
  ctx.strokeStyle = "rgba(255,255,255,.024)";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 22; i += 1) {
    const y = size * (0.16 + i * 0.034);
    ctx.beginPath();
    for (let x = size * 0.18; x < size * 0.86; x += 34) {
      const yy = y + Math.sin(x * 0.012 + i * 1.4) * 18 + Math.cos(x * 0.008 + i) * 10;
      if (x === size * 0.18) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function createProceduralEarthTexture() {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size / 2;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const h = canvas.height;
  const ocean = ctx.createLinearGradient(0, 0, size, h);
  ocean.addColorStop(0, "#07162e");
  ocean.addColorStop(0.42, "#164775");
  ocean.addColorStop(0.68, "#0d315c");
  ocean.addColorStop(1, "#061326");
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, size, h);

  drawBathymetry(ctx, size, h);

  const continents = [
    {
      color: "#6d7d58",
      points: [[-17, 37], [-7, 35], [7, 36], [22, 33], [35, 26], [47, 12], [49, -7], [43, -28], [31, -35], [16, -34], [3, -25], [-8, -10], [-17, 9], [-17, 37]]
    },
    {
      color: "#7f8a5c",
      points: [[-11, 36], [-8, 44], [0, 50], [13, 55], [29, 56], [41, 50], [42, 42], [32, 37], [22, 39], [12, 44], [2, 42], [-5, 38], [-11, 36]]
    },
    {
      color: "#788456",
      points: [[32, 37], [45, 52], [72, 59], [101, 57], [128, 47], [145, 31], [134, 14], [104, 7], [75, 13], [55, 24], [43, 34], [32, 37]]
    },
    {
      color: "#5f7656",
      points: [[-168, 61], [-136, 69], [-104, 61], [-74, 49], [-62, 30], [-78, 17], [-102, 20], [-126, 35], [-151, 49], [-168, 61]]
    },
    {
      color: "#687a52",
      points: [[-81, 12], [-66, 3], [-54, -12], [-48, -27], [-58, -48], [-71, -55], [-78, -36], [-74, -12], [-81, 12]]
    },
    {
      color: "#8a805a",
      points: [[112, -12], [138, -10], [153, -25], [145, -39], [119, -36], [110, -24], [112, -12]]
    },
    {
      color: "#9b9c85",
      points: [[-52, 60], [-35, 72], [-18, 75], [-23, 62], [-42, 58], [-52, 60]]
    }
  ];

  for (const continent of continents) {
    drawGeoPolygon(ctx, continent.points, size, h, continent.color);
  }

  drawGeoStroke(ctx, [[-9, 36], [2, 39], [9, 42], [16, 43], [22, 39], [30, 35], [36, 31]], size, h, "rgba(226,214,172,.22)", 7);
  drawGeoStroke(ctx, [[-17, 31], [0, 26], [18, 22], [32, 15], [43, 5]], size, h, "rgba(226,214,172,.14)", 14);
  drawNoise(ctx, size, 850, "rgba(255,255,255,.035)", 1, 2.2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function drawGeoPolygon(ctx, points, width, height, color) {
  ctx.beginPath();
  points.forEach(([lon, lat], i) => {
    const [px, py] = geoToCanvas(lon, lat, width, height);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.save();
  ctx.clip();
  drawNoise(ctx, width, 1200, "rgba(255,255,255,.055)", 1, 3.2);
  drawNoise(ctx, width, 1000, "rgba(0,0,0,.08)", 1, 3.8);
  ctx.restore();
  ctx.strokeStyle = "rgba(255,255,255,.12)";
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawGeoStroke(ctx, points, width, height, color, lineWidth) {
  ctx.beginPath();
  points.forEach(([lon, lat], i) => {
    const [px, py] = geoToCanvas(lon, lat, width, height);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
}

function drawBathymetry(ctx, width, height) {
  ctx.strokeStyle = "rgba(255,255,255,.025)";
  ctx.lineWidth = 2;
  for (let lat = -70; lat <= 70; lat += 10) {
    ctx.beginPath();
    for (let lon = -180; lon <= 180; lon += 5) {
      const [x, y] = geoToCanvas(lon, lat + Math.sin((lon + lat) * .05) * 1.4, width, height);
      if (lon === -180) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function geoToCanvas(lon, lat, width, height) {
  return [
    ((lon + 180) / 360) * width,
    ((90 - lat) / 180) * height
  ];
}

function latLonToVector(lon, lat, radius = 1) {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon);
  return new THREE.Vector3(
    radius * Math.sin(phi) * Math.sin(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.cos(theta)
  );
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpAngle(a, b, t) {
  let delta = ((b - a + 540) % 360) - 180;
  return a + delta * t;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function fract(value) {
  return value - Math.floor(value);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeInCubic(t) {
  return t * t * t;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeEntryDistance(t) {
  if (t < 0.22) return easeInOutCubic(t / 0.22) * 0.08;
  return 0.08 + easeInCubic((t - 0.22) / 0.78) * 0.92;
}

function smoothstep(edge0, edge1, value) {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function altitudeKmToDistance(altitudeKm) {
  return 1 + altitudeKm / EARTH_RADIUS_KM;
}

function distanceToAltitudeKm(distance) {
  return Math.max(0, (distance - 1) * EARTH_RADIUS_KM);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

init();
