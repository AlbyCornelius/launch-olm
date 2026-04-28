# OLM Security And Production Hardening

Status: pre-launch design prototype. The legacy `docs/` site remains the published fallback while the production-ready prototype moves to Astro in `src/` with static output in `dist/`.

This root file is the authoritative security handover. `docs/SECURITY.md` is only a fallback pointer.

## Current Protections

| Layer | Current state | Source |
| --- | --- | --- |
| Build system | Astro compiles JSX ahead of time; no browser Babel is needed in `dist/` | `src/pages/`, `src/apps/`, `src/legacy/` |
| CSP target | Astro output removes `unsafe-eval`; remaining inline hydration requires `unsafe-inline` until hashes/nonces are added at deployment | `src/layouts/SiteLayout.astro` |
| Form endpoint | Blank by default; `PUBLIC_OLM_FORM_ENDPOINT` enables a backend POST endpoint | `.env.example`, `src/legacy/primitives.jsx` |
| Prototype fallback | Form submissions are validated and saved locally before any optional network call | `src/legacy/primitives.jsx` |
| Anti-spam gates | Honeypot, time gate, browser rate limit, payload caps, email validation, spam-token checks | `src/legacy/primitives.jsx` |
| Asset ownership | Core behavior and globe source live in this repository; runtime CDNs are not foundations | `OWNERSHIP.md` |
| Security disclosure | RFC 9116 contact exists for security reports | `public/.well-known/security.txt` |
| Bot policy | Robots file blocks common AI and training crawlers where they obey robots rules | `public/robots.txt` |

The legacy fallback in `docs/` still contains the earlier browser-Babel implementation and permissive CSP. Treat it as a fallback copy only until Astro deployment is approved.

## Required Before Public Launch

### Backend Form Endpoint

If `PUBLIC_OLM_FORM_ENDPOINT` is set, the receiving service must enforce:

1. Server-side validation for every field.
2. IP and email rate limiting.
3. Cloudflare Turnstile or hCaptcha verification if the form becomes public-facing at scale.
4. Sanitisation before storage or email relay.
5. No reflection of unescaped user input.
6. DKIM, SPF, and DMARC for any email relay.
7. Audit logging with retention aligned to the privacy policy.
8. Secret storage outside the repository.

The static prototype must never contain credentials, private partner documents, technical drawings, investor-only material, or backend secrets.

### HTTP Security Headers

The deployment layer should send real headers. Meta tags are only a static fallback and cannot set every browser-enforced policy.

```txt
Content-Security-Policy:
  default-src 'self';
  script-src 'self' 'unsafe-inline';
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: blob:;
  font-src 'self' data:;
  connect-src 'self' https://challenges.cloudflare.com;
  frame-src https://challenges.cloudflare.com;
  frame-ancestors 'none';
  form-action 'self' mailto:;
  base-uri 'self';
  object-src 'none';
  upgrade-insecure-requests
Strict-Transport-Security:    max-age=63072000; includeSubDomains; preload
X-Frame-Options:              DENY
X-Content-Type-Options:       nosniff
Referrer-Policy:              strict-origin-when-cross-origin
Permissions-Policy:           camera=(), microphone=(), geolocation=(), interest-cohort=()
Cross-Origin-Opener-Policy:   same-origin
Cross-Origin-Resource-Policy: same-site
```

Production-grade next step: replace `unsafe-inline` with script hashes/nonces once the final hosting layer is selected.

### DNS, TLS, And Mail

- TLS 1.2+ only.
- HSTS preload after HTTPS is universal.
- DNSSEC and CAA records.
- SPF, DKIM, DMARC, MTA-STS, and TLS-RPT for domain mail security.

### Partner Material

Partner-only capability briefs, drawings, roadmap details, and signed documents belong behind authentication. Recommended pattern:

1. Partner request form.
2. Manual review.
3. Magic-link or SSO access.
4. Short-lived session for `/partner/*`.
5. Signed URLs or an authenticated document origin.
6. Watermarked downloads and audit logs.

Do not add sensitive material anywhere in this public static repository.

## Operational Baseline

- CI must run `npm ci`, `npm run check`, `npm run build`, and `npm audit --omit=dev`.
- Enable GitHub secret scanning and consider `gitleaks` before release.
- Required reviews on `main`.
- Quarterly scan with Mozilla Observatory, securityheaders.com, and SSL Labs after deployment.
- Rotate the credential previously present in `SYNC.md` history before any public security claim is made.

## Privacy Baseline

Form payloads can include name, email, organisation, role, intent, UTM parameters, referrer, page source, and consent state. That is personal data.

- Retain prototype submissions locally only.
- For live backend storage, define retention before launch and delete stale records.
- Do not use submissions for marketing without explicit opt-in.
- Provide a working privacy contact before launch.

## Disclosure

Security reports: `security@launch-olm.com`.

Good-faith reports should receive a first response within 5 working days.

Document owner: security lead. Review cadence: quarterly. Last reviewed: 2026-04-28.
