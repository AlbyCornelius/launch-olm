# OLM Website Remodel — Implementation Plan (v3)

## 0. Objective

Build the premium multi-page OLM website from scratch, led by Claude Design's visual direction, using the full asset pack including new OLM-branded aircraft renders and cinematic backgrounds.

> Brief: `OLM_Claude_Design_Website_Remodel_Brief.md`
> Claude Design prototype: [Live link in conversation]
> Old site reference: www.launch-olm.com (Webflow, to be replaced)

---

## 1. What Changed Since v2

- **6 new OLM-branded aircraft renders** delivered by Claude Design, replacing all broken scene cutouts (08-12) plus a new hypersonic vehicle. These are high-quality 3D renders with proper transparency.
- **4 cinematic background images** including a portrait-orientation full space-to-coast descent (ideal for mobile) and a wide Sardinian coastal landscape.
- **Scope expanded to multi-page**: Claude Design has produced reference designs for Services, Newsroom, Roadmap, and Contact pages — not just the homepage.
- **Footer redesigned**: Now includes "Infrastructure for access to space." quote and `connect@olm.space` email.
- **Stack upgraded to Astro + Tailwind** (justified by multi-page scope).
- **Background approach simplified**: Use photographic backgrounds (hero space + coastal) combined with CSS gradient for mid-sections, instead of the baseline-as-background overlay approach from v2.

---

## 2. Asset Inventory

### New Aircraft Renders (`assets/raw/renders/`)
| File | Application | Transparency |
|------|-------------|-------------|
| `spaceplane-suborbital.png` | Suborbital Flight (~100km) | Yes |
| `uav-military-drone.png` | Military Drones (~20km) | Yes |
| `fighter-jet-typhoon.png` | Fighter-Class Aircraft (~15km) | Yes |
| `airliner-commercial.png` | Commercial Aviation (~10km) | Yes |
| `hexacopter-small-drone.png` | Small Drones (<1km) | **No — needs bg removal** |
| `hypersonic-vehicle.png` | Hypersonic Systems (new) | Yes |

### Background Images (`assets/raw/backgrounds/`)
| File | Use |
|------|-----|
| `bg-hero-space-moon.png` | Hero/upper atmosphere sections |
| `bg-sardinia-coastal-wide.png` | Sardinia/ground sections |
| `bg-full-descent-portrait.png` | Mobile full-page background |
| `bg-sky-contrail.png` | Applications section accent |

### Usable Scene Assets (`assets/raw/scene/`)
- 01: Header logo (white, transparent)
- 02: Moon (transparent)
- 04-07: Service icons (white line icons, transparent)
- 13: Ground launch site cluster (transparent)
- 14: Footer logo (transparent)

### Broken/Replaced Scene Assets
- 03: Satellite lights (text artifacts) → use CSS dots instead
- 08-12: Aircraft (broken transparency) → replaced by new renders
- 15-18: Value strip icons (empty at 4x) → use SVG icons instead

### Claude Design References (`assets/references/pages/`)
- `homepage-fullpage.webp` — approved homepage layout
- `page-services.png` — Services page design
- `page-newsroom.png` — Newsroom page design
- `page-roadmap.png` — Roadmap page design
- `page-contact.png` — Contact page design
- `footer-section.png` — Footer redesign

---

## 3. Pages

| Page | Priority | Source Design |
|------|----------|--------------|
| Homepage | P0 — build first | Prototype + baseline + brief |
| Contact | P1 | `page-contact.png` |
| Services | P1 | `page-services.png` |
| Roadmap | P2 | `page-roadmap.png` |
| Newsroom | P2 | `page-newsroom.png` |

---

## 4. Stack

**Astro + Tailwind CSS + vanilla JS**

- Astro: file-based routing, component reuse (header/footer), zero JS by default
- Tailwind: utility-first CSS, purged for production (~5KB gzipped)
- Vanilla JS: IntersectionObserver reveals, header blur, smooth scroll (~3KB)
- Fonts: Inter variable (WOFF2 subsets, ~50KB each)
- Deployment: Vercel (static build)

---

## 5. Build Order

### Phase 1: Foundation
- [ ] Astro + Tailwind scaffold
- [ ] Font subsetting (Inter → WOFF2)
- [ ] Image optimization (renders + backgrounds → WebP/AVIF)
- [ ] Hexacopter background removal
- [ ] SVG icons for value strip
- [ ] Design tokens + Base layout

### Phase 2: Homepage Top (Hero → Applications)
- [ ] Header (fixed, blur, mobile hamburger)
- [ ] Hero (space background, headline, CTAs)
- [ ] What We Build (service cards)
- [ ] Applications (aircraft renders + altitude guide lines)
- [ ] **CHECKPOINT**

### Phase 3: Homepage Bottom (Value Strip → Footer)
- [ ] Value Strip
- [ ] Roadmap timeline
- [ ] Investor Thesis
- [ ] Sardinia (coastal background)
- [ ] Footer CTA + Footer
- [ ] **CHECKPOINT**

### Phase 4: Sub-Pages
- [ ] Services page
- [ ] Roadmap page
- [ ] Newsroom page
- [ ] Contact page

### Phase 5: Polish
- [ ] Scroll animations
- [ ] Responsive pass (all breakpoints)
- [ ] Performance optimization
- [ ] Meta tags, OG image, favicon
- [ ] Deploy to Vercel

---

## 6. Contact & Social

- Email: connect@olm.space
- LinkedIn: linked from footer/header
- Old site social: Twitter, Instagram, LinkedIn, YouTube, Crunchbase (verify which to keep)

---

## 7. Out of Scope (this pass)

- CMS integration for Newsroom
- IT/EN language toggle
- Analytics + cookie consent (real setup)
- Dynamic customer portal
- Blog/article content authoring
- Privacy/Terms/Cookies pages (stubs only)
