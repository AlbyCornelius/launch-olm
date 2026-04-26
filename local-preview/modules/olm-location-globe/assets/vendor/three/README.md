# Three.js Vendor Pin

This sandbox vendors `three.module.js` locally so the OLM location prototype can
run from OLM-hosted files without depending on a CDN at runtime.

- Version: `0.159.0`
- Source used for the local pin: `https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.module.js`
- License: MIT, retained in the file header.

Before production integration, keep this file pinned or replace it through the
website build system with an audited local dependency bundle.
