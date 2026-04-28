# OLM Website

Static corporate website prototype for OLM - Orbital Launch Means S.r.l.

The current production-hardening branch keeps the published `docs/` site as a fallback while moving the future production source to Astro in `src/`. GitHub Pages should stay on the fallback until the Astro build has passed QA and deployment is explicitly approved.

## Local Workflow

```bash
npm ci
npm run dev
npm run check
npm run build
npm run test:smoke
npm run preview
```

- `npm run dev` starts Astro on `127.0.0.1:4321`.
- `npm run check` runs Astro diagnostics.
- `npm run build` writes the static site to `dist/` and copies static owned assets.
- `npm run test:smoke` runs the Layer 2 route smoke test against the built preview.
- `npm run preview` serves the built `dist/` output locally.

Optional form configuration lives in `.env`; copy `.env.example` and set `PUBLIC_OLM_FORM_ENDPOINT` only when a backend endpoint is ready. When it is blank, the partner form remains in prototype mode: validation runs and the submission is saved locally, but nothing is transmitted.

## Architecture

- `src/pages/` defines the Astro routes and page metadata.
- `src/apps/` contains the React page apps migrated from the original prototype.
- `src/legacy/` contains shared React primitives, shell, legal page, dialog, footer, motion, and form logic.
- `docs/` remains the browser-Babel fallback currently published by GitHub Pages.
- `docs/modules/olm-location-globe/` contains the OLM-owned Location globe source and its vendored, pinned Three.js runtime.
- `public/` contains build-time metadata such as favicon, manifest, sitemap, robots, and security.txt.

`src/` is the canonical production source from this branch onward. Do not hand-edit `docs/assets/*.jsx` as a way to change the future Astro site; those files are fallback-only until the published Pages target is switched.

## Migration Scripts

`scripts/migrations/2026-04-port-legacy-pages.mjs` is a one-shot migration helper. It writes into `src/apps/` and is not safe to re-run after hand edits.

## Deployment Path

1. Build and QA locally from the Astro source.
2. Open a draft PR against `main`.
3. Keep GitHub Pages on `docs/` until the draft PR has visual, accessibility, security, and form QA approval.
4. After approval, deploy Astro `dist/` from GitHub Actions artifacts. Do not commit `dist/`.

The Pages deployment workflow lives at `.github/workflows/pages.yml` and publishes the generated `dist/` artifact from `main` or manual dispatch. If the repository is still configured for branch-based Pages, switch Pages source to GitHub Actions in repository settings before relying on the workflow.

## Production Checks

Before release:

- `npm run check`
- `npm run build`
- `npm run test:smoke`
- `npm audit --omit=dev`
- Verify `dist/` contains no runtime Babel, React development CDN, `unpkg.com`, `text/babel`, or `unsafe-eval`.
- Verify partner dialog, contact form fallback, mobile nav, motion toggle, and Location globe flows.
- Review `SECURITY.md` and fill any final legal/business placeholders before launch.
