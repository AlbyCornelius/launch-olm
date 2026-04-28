# OLM — Security & Production Hardening

> **Status:** Pre-launch design prototype. The legacy `docs/` site remains as a fallback, while the production-ready prototype is moving to an Astro build in `src/` with static output in `dist/`. This document is the authoritative handover for the engineering team taking it to production. Read top-to-bottom before deploy.

## 1. What's already in the codebase

The design layer ships with a "first wall" of protections that work even on a static host. None of these are a substitute for backend security; they are the prerequisite floor.

| Layer | What's in place | File |
|---|---|---|
| **Bot honeypot** | Hidden `website` field — auto-filled by spambots, rejected on submit | `assets/primitives.jsx` → `ContactDialog.submit` |
| **Time-gate** | Submissions faster than 3s after dialog open are rejected as scripted | `assets/primitives.jsx` |
| **Rate-limit (per browser)** | Max 3 submissions per rolling 10-minute window per browser session | `assets/primitives.jsx` |
| **Payload caps** | Hard `maxLength` on every input; oversized payloads truncated client-side | `assets/primitives.jsx` |
| **Content gates** | URLs in name/org fields → reject. HTML tags stripped from all inputs. Common spam-token list rejected. | `assets/primitives.jsx` |
| **Email format** | RFC-style regex (not perfect, kills 99% of garbage) | `assets/primitives.jsx` |
| **AI-bot blocklist** | `robots.txt` blocks GPTBot, ClaudeBot, CCBot, Google-Extended, PerplexityBot, Bytespider, Amazonbot, and ~25 more known training crawlers | `robots.txt` |
| **Security disclosures** | RFC 9116 `/.well-known/security.txt` with a published `security@` contact | `.well-known/security.txt` |
| **CSP (meta tag)** | Build output removes runtime Babel and `unsafe-eval`; the legacy fallback still carries the older permissive CSP until retired | `src/layouts/SiteLayout.astro`, legacy `docs/**/*.html` |
| **Other security metas** | `Referrer-Policy: strict-origin-when-cross-origin`, `format-detection: telephone=no`, `X-Content-Type-Options: nosniff` (where meta-supported) | every `*.html` head |
| **Local-first persistence** | All form submissions are written to `localStorage` BEFORE any network call, so nothing is lost even if the backend hook fails | `assets/primitives.jsx` → `savePartnerSubmission` |

These gates kill the overwhelming majority of dumb form-spam. They do **not** stop:

- Determined human attackers
- Sophisticated headless-browser bots that defeat time-gates
- Credential stuffing or brute-forcing (no auth surface yet)
- Server-side attacks (no server yet)
- Asset scraping by crawlers that ignore `robots.txt`

## 2. Required server-side work before public launch

The forms today save to `localStorage` and do not transmit. Set `FORM_ENDPOINT` in `assets/primitives.jsx` to a real endpoint and stand up the items below.

### 2.1 Form endpoint — must-haves

A POST endpoint at `/api/partner-submit` (or behind Formspree / Basin / a Lambda / a Worker) MUST do all of:

1. **Cloudflare Turnstile (or hCaptcha) verification.** Render the widget client-side; verify the token server-side against the Turnstile API. Reject on failure. (Turnstile is preferable: zero-friction for legit users, hostile to bots.)
2. **Rate limit by IP.** 5 submissions per IP per hour. 30 per IP per day. Block on exceed.
3. **Rate limit by email.** 1 submission per `(email, hour)` tuple. Same address re-submitting is almost always automation.
4. **Payload validation.** Re-validate every field server-side. Never trust the client.
5. **Reject on banned-content patterns.** URLs in name fields, common spam tokens (`SEO services`, `crypto`, `forex`, etc.), Cyrillic / Chinese / Arabic spam payloads if not expected.
6. **Sanitise before storage.** Strip HTML, normalise whitespace, length-cap, escape on render.
7. **Email relay** (SES, Postmark, SendGrid) — DKIM + SPF + DMARC configured on `launch-olm.com`. The email goes to `contact@launch-olm.com`; the submission record goes to a database (Postgres / DynamoDB / Airtable).
8. **No reflection.** Never echo user input back to the user un-escaped (XSS prevention).
9. **CSRF token** (if migrating to a session-based form). Not needed for fully stateless POST + Turnstile.
10. **Logging.** Each submission logged with IP, UA, timestamp, Turnstile score. Retained 90 days.

### 2.2 HTTP security headers — must-haves

The CSP we ship as a `<meta>` is a fallback. The deploying CDN/origin **must** send the following as real HTTP headers (the meta-tag form cannot set `frame-ancestors`, `X-Frame-Options`, or HSTS):

```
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

The Astro build removes runtime Babel and drops `'unsafe-eval'`. The remaining `'unsafe-inline'` allowance exists because Astro currently emits small inline hydration scripts in static output; the prod-grade target is to replace that with hashes/nonces or a deployment-level CSP header once the hosting layer is finalised.

### 2.3 TLS, DNS, and email auth

- **TLS 1.2+ only.** TLS 1.0/1.1 disabled at the edge.
- **HSTS preload.** Submit `launch-olm.com` to https://hstspreload.org once HTTPS is universal.
- **DNSSEC** enabled at the registrar.
- **CAA record** restricting cert issuance to your chosen CA.
- **SPF, DKIM, DMARC** configured for the domain. Start DMARC at `p=none` for 30 days, then `p=quarantine`, then `p=reject`.
- **MTA-STS + TLS-RPT** for inbound mail security.

### 2.4 Asset gating (the partner / capability brief problem)

Public site assets (logos, brand imagery, marketing copy) live in `/assets/` and are intentionally public. **Capability briefs, full roadmap, technical drawings, and any partner-only material must NOT be served from the public site.** They belong behind authentication.

Recommended pattern:

1. Partner submits the access form → manual review.
2. On approval, partner gets a magic-link email (signed JWT, 7-day expiry).
3. Magic link issues a short-lived session cookie scoped to `/partner/*`.
4. `/partner/*` paths are served from a separate origin or a CDN with signed-URL enforcement (CloudFront signed URLs / S3 presigned / Cloudflare Access).
5. Sensitive PDFs / drawings have visible watermarks tied to the partner's email + access timestamp.
6. Audit log of every download.

Until that infrastructure exists, **do not place any sensitive material in this repo**, even in subdirectories — static hosts serve everything that's checked in.

### 2.5 WAF / edge protections

Front the site with Cloudflare (or Fastly, or AWS CloudFront + AWS WAF) and enable:

- **Bot Fight Mode** / **Super Bot Fight Mode** — challenges suspect User-Agents
- **Managed rules:** OWASP Core Rule Set, known-bad-IP lists, exploit signatures
- **Rate limiting** at the edge: 100 req/min per IP for `/api/*`, 300 req/min for static
- **Hotlink protection** for `/assets/*` — only allow Referer matching `launch-olm.com`
- **AI-scraper challenge** — Cloudflare ships a "Block AI Bots" toggle; enable it
- **Country-blocks** if not serving a region (optional, debatable)

### 2.6 Backend infrastructure baseline

If the form endpoint runs on AWS Lambda / Cloudflare Workers (recommended over a long-running server for this surface):

- Least-privilege IAM (the form Lambda can write to its DynamoDB table and call SES — nothing else)
- Secrets in AWS Secrets Manager / Wrangler secrets — never in repo
- VPC / private endpoints for the database
- Encryption at rest (DynamoDB / RDS default, S3 SSE-KMS for stored attachments)
- CloudWatch / Workers Analytics with alarms on error rate, throttling, unusual traffic spikes
- Daily backups, 30-day retention, restore-tested quarterly

## 3. Operational practices

- **Dependency hygiene.** Build dependencies are pinned through `package-lock.json`. Use `npm audit` in CI, fail on `high` or `critical`, and review moderate findings before release.
- **Secrets scanning.** `gitleaks` or GitHub secret scanning on every push.
- **CI security.** No secret-bearing branches built on PRs from forks. Required reviewers on `main`.
- **Quarterly review.** Re-run a basic external scan (Mozilla Observatory, securityheaders.com, ssllabs.com) every quarter; aim for A+ across the board.
- **Incident response.** A documented runbook for: data leak, defacement, DDoS, account takeover. Includes who to call (security lead, hosting provider, legal) and the public-facing comms template.

## 4. Privacy & data handling

- Form payloads include name, email, organisation, and a short free-text "intent" field. That's PII (name + email).
- Retention: keep submissions 24 months from last contact, then delete. Partners who become customers move to the customer database with separate lifecycle rules.
- Never used for marketing without a separate opt-in flow.
- GDPR right-of-access / right-of-deletion: respond within 30 days. Provide a `privacy@launch-olm.com` mailbox.
- Cookie use today is limited to `localStorage` form-draft persistence. If analytics are added later, they MUST be cookieless (Plausible, Fathom) or properly consented (TCF v2.2 / IAB).

## 5. Threat model — short version

| Threat | Risk today | Mitigation |
|---|---|---|
| Form spam (drive-by bots) | Medium | Honeypot + time-gate + Turnstile (prod) |
| Form spam (sophisticated) | Medium | Rate-limit by IP+email, content rules, manual review |
| Asset scraping for AI training | High | `robots.txt` + Cloudflare AI block + auth-gated material |
| XSS via reflected input | Low (no reflection points today) | CSP + escape on every render |
| Clickjacking | Low | `frame-ancestors 'none'` + `X-Frame-Options: DENY` |
| Subresource compromise (CDN tampering) | Low | SRI hashes on every external `<script>` |
| Account takeover | N/A (no auth yet) | Magic-link + signed sessions when added |
| Denial of service | Low–Medium | Cloudflare edge rate limit + WAF |
| Supply-chain (npm) | Low until build added | Audit + lockfile + Dependabot |
| Insider / credential leak | Low | Secrets manager, rotated keys, MFA on all hosting accounts |

## 6. Disclosure policy

We accept security reports at `security@launch-olm.com`. See `/.well-known/security.txt`. We commit to a first response within 5 working days. We will not pursue legal action against good-faith researchers who follow responsible-disclosure practice (no data exfiltration beyond what's needed to demonstrate the issue, no service disruption, 90-day disclosure window).

---

*Document owner: Security lead. Review cadence: quarterly. Last reviewed: 2026-04-25.*
