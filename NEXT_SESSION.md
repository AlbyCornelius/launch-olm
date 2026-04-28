# OLM Next Session Notes

Last updated: 2026-04-28.

## Current State

- Astro is the canonical source in `src/`.
- The legacy `docs/` tree remains a fallback/source for static assets until the Astro Pages workflow is fully verified in GitHub.
- Branch: `codex/olm-prototype-hardening`.
- Safety tag: `prototype-hardening-astro-scaffold-2026-04-28`.
- Pages deployment should use the GitHub Actions artifact from `dist/`, not a committed `dist/` directory.

## Recommended Priority Order

1. Land the hardening PR and verify GitHub Actions green on `main`.
2. Confirm GitHub Pages is configured to use GitHub Actions as the source, then run the Pages deploy workflow and verify the public Pages URL.
3. Keep the new Layer 2 smoke test small: every route, no client errors, expected H1, header/footer present.
4. After the first public QA pass, add Layer 3 visual regression with Playwright screenshots at desktop and mobile widths. Use the current approved Astro pages as baseline.
5. Add only two E2E flows at first: Partner dialog open/submit prototype path, and Location globe load plus Sardinia descent/return.
6. Defer cross-browser matrix and Lighthouse-in-CI until the site is visually stable and close to launch.

## Cleanup Candidates

- Once Astro Pages deployment is proven, decide whether `docs/` becomes generated fallback output or gets retired entirely.
- Move shared static assets out of `docs/assets/` into a neutral owned source directory before deleting the legacy fallback.
- Move `docs/modules/olm-location-globe/` into a neutral `public/modules/` or `src/modules/` location once fallback retirement begins.
- Add a visual baseline before making further design/skin changes.
