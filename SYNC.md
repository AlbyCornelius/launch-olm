# OLM Website — Sync Instructions

## Quick Usage

User says: **"sync"** + pastes a Claude Design tokenized URL.

Claude Code executes the full pipeline below automatically.

---

## Source Projects

Claude Design may use different project IDs. Always extract the base URL and token from whatever link is provided:

```
https://{PROJECT_ID}.claudeusercontent.com/v1/design/projects/{PROJECT_ID}/serve/...?t={TOKEN}
```

---

## Sync Pipeline

### 1. Extract ALL shared source files

```
assets/tokens.css
assets/site.css
assets/primitives.jsx
assets/sections.jsx
assets/page_shell.jsx
assets/globe.jsx
assets/globe.css
```

Download with: `curl -sL "$BASE/assets/{file}?t=$TOKEN"`

Save to: `assets/references/claude-design-source/{file}` (raw reference)

### 2. Extract ALL page HTML files

```
OLM Site v2.html (or index.html) → homepage
pages/about.html
pages/services.html
pages/location.html
pages/roadmap.html
pages/newsroom.html
pages/contact.html
pages/legal/privacy.html
pages/legal/cookies.html
pages/legal/imprint.html
```

Save to: `assets/references/claude-design-source/pages/{file}` and `homepage.html`

### 3. Extract location globe module files

```
modules/olm-location-globe/assets/location-stage.js
modules/olm-location-globe/assets/location-stage.css
modules/olm-location-globe/assets/location-stage.embed.css
modules/olm-location-globe/assets/location-data.js
```

Download and save directly to: `docs/modules/olm-location-globe/assets/{file}`

### 4. Check ALL image assets for changes

```
assets/logo_header_white.png
assets/logo_overlook_white.png
assets/logo_secondary_white_notagline.png
assets/partner_dass.jpg
assets/partner_extra.png
assets/partner_tum.png
assets/bg_descent_top.png
assets/bg_descent_bottom.png
assets/team/alberto_de_iorio.png
assets/team/dragan_de_iorio.png
assets/team/mads_gronbech.png
assets/team/soufyan_qaini_katz.png
assets/vehicles/balloon.png
assets/vehicles/commercial.png
assets/vehicles/fighter.png
assets/vehicles/military-drone.png
assets/vehicles/small-drone.png
assets/vehicles/sounding-rocket.png
assets/vehicles/spaceplane.png
```

Save to both: `docs/assets/{file}` and `assets/references/claude-design-source/{file}`

### 5. Deploy to docs/ (the website)

**CSS/JSX files** — copy from reference to `docs/assets/` with these fixes applied:
- Replace `../OLM Site v2.html` → `../`
- Replace `OLM Site v2.html` → `/`
- Preserve GitHub Pages scroll fix: `if (targetPath === location.pathname ||  location.pathname.endsWith("/index.html") || (!inPages && !inPagesDeep))`

**HTML pages** — clean omelette injection before saving to `docs/`:
- Remove `<style data-omelette-injected>...</style>`
- Remove `<script data-omelette-injected>...</script>`
- Remove `integrity="..."` attributes

### 6. Git commit + push

```bash
git add -A
git commit -m 'Sync: {summary of changes}'
git push to AlbyCornelius/launch-olm main
```

GitHub Pages auto-deploys from `docs/` within ~60 seconds.

---

## Directory Structure

```
website.launch-olm/
├── docs/                              ← THE WEBSITE (single source of truth)
│   ├── index.html                        Homepage
│   ├── assets/                           CSS, JSX, images, fonts
│   ├── pages/                            Sub-pages + legal/
│   └── modules/olm-location-globe/       3D globe module
├── assets/
│   ├── references/claude-design-source/  Raw Claude Design code (pre-fixes)
│   └── raw/                              Source brand assets (not deployed)
├── SECURITY.md                           Production security doc
├── SYNC.md                               This file
└── README.md
```

---

## Rules

1. **Every file from Claude Design gets checked** — source, pages, modules, images. No exceptions.
2. **Diff before overwriting** — report what changed.
3. **Never skip module files** — `location-stage.js/css` contain animations and interactions.
4. **Always apply local fixes** — homepage link fix, GitHub Pages scroll fix, omelette cleanup.
5. **docs/ is the website** — all deployable files go here. No other copy.
6. **Git push token**: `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`
7. **Repo**: `https://github.com/AlbyCornelius/launch-olm.git`
