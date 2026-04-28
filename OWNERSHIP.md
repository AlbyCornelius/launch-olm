# OLM Website Ownership Baseline

This repository is the source of truth for the OLM public website and the tools shipped with it.

## Core Rules

- Core website behavior must be owned source code in this repository.
- Runtime CDNs are not part of the main website foundation.
- Third-party packages must be pinned through `package-lock.json`, license-compatible, and replaceable.
- Static assets must be owned by OLM, licensed for use, derived from public/open data, or clearly replaceable.
- Partner-only material, capability briefs, technical drawings, and sensitive documents must not be committed to this public static site.

## Current Owned/Controlled Surfaces

- Canonical Astro source: `src/`
- Build output: `dist/` (generated; do not commit)
- Fallback prototype: `docs/` (read-only fallback until Astro Pages deployment is approved)
- Location globe source and vendored Three.js runtime: `docs/modules/olm-location-globe/`
- Public metadata: `public/favicon.svg`, `public/site.webmanifest`, `public/sitemap.xml`

## Source Of Truth Policy

- From `codex/olm-prototype-hardening` onward, new production work belongs in `src/`.
- `docs/assets/*.jsx` is not canonical. It exists only for the currently published fallback site and should not receive feature work unless the fallback itself must be patched.
- If a fallback patch is required before Astro deployment, mirror the same fix deliberately into `src/` or document why it is fallback-only.
- `scripts/migrations/2026-04-port-legacy-pages.mjs` is a one-shot migration helper. Do not re-run it after hand edits because it overwrites `src/apps/`.
- Generated output (`dist/`, `.astro/`, `node_modules/`) stays out of Git.

## Current Third-Party Dependencies

- Astro and React are build/runtime libraries bundled from npm through the lockfile.
- D3, TopoJSON, and World Atlas are bundled locally for the homepage wireframe globe.
- Three.js for the location globe is vendored in the repository and should remain pinned until intentionally upgraded.

Review dependency licenses before publishing a release branch.
