# Brown Sugar Hotel — System Architecture & Phased Plan

## 1. Folder Structure

```text
brownsugarHotel/
├── .github/workflows/ci.yml    # Automated audit, lint, typecheck, unit, build, budgets & E2E
├── docs/
│   ├── architecture.md         # System design, motion/3D contracts, performance budgets
│   ├── licenses.md             # Audited package & typeface EULA matrix
│   └── security.md             # Strict CSP, security headers & secret handling
├── public/
│   ├── fonts/
│   │   ├── fallback/           # Subsetted SIL OFL WOFF2 fallback + OFL.txt
│   │   └── licensed/           # Git-ignored slot for licensed commercial WOFF2 files
│   ├── images/                 # Self-hosted property, room & culinary photography
│   ├── models/                 # Draco/meshopt-compressed GLB assets (<= 1.5 MiB budget)
│   └── textures/               # KTX2 / WebP textures (<= 1.5 MiB budget)
├── scripts/
│   ├── check-assets.mjs        # Verifies pinned deps, font EULA hygiene & zero CDN hotlinks
│   └── check-budgets.mjs       # Enforces gzipped JS & 3D asset byte budgets post-build
├── src/
│   ├── app/                    # Next.js App Router (Node.js runtime)
│   ├── components/
│   │   ├── layout/             # Grid primitives, landmarks, header/footer (Phase 2–3)
│   │   ├── motion/             # Lenis + GSAP ticker provider & reduced-motion hooks (Phase 2)
│   │   ├── three/              # Client-only lazy R3F hero & capability detector (Phase 3)
│   │   └── ui/                 # Token-driven accessible base primitives (Phase 2)
│   ├── lib/
│   │   ├── db/                 # Schema, migrations & CSV menu importer (Phase 1)
│   │   ├── env/                # Zod-validated server & client environment modules
│   │   └── security/           # Per-request CSP nonce & HTTP hardening headers
│   ├── styles/                 # Design tokens & Tailwind v4 @theme definitions
│   ├── types/                  # Shared strict TypeScript domain contracts
│   └── proxy.ts                # Next.js 16 request proxy injecting CSP nonces & headers
└── tests/
    ├── e2e/                    # Playwright smoke, axe WCAG 2.2 AA & CLS/LCP checks
    └── unit/                   # Vitest fast unit suite
```

---

## 2. Design Token & Grid Architecture (Phase 2 Contract)

- **Single Source of Truth:** Semantic CSS custom properties in `src/styles/tokens.css` mapped directly into Tailwind v4 `@theme` blocks. Zero magic hex values, pixel offsets, durations, or z-indices in component code.
- **Spatial Rhythm:** 8pt base spacing grid (`4px` optical half-step strictly for hairline dividers/badges), 12-column layout grid with explicit responsive gutters and max-width containers. Minimum interactive touch target: `44px × 44px`.
- **Fluid Modular Type Scale (~1.25 Major Third):** Explicit levels (`display`, `h1`, `h2`, `h3`, `h4`, `body-lg`, `body`, `small`, `caption`, `overline`) computed via `clamp()`, minimum `16px` (`1rem`) body size, `60–75ch` measure cap on prose, 2–3 font weights maximum, and `font-variant-numeric: lining-nums tabular-nums` (`lnum`, `tnum`) enforced on all `₦` menu and room pricing.

---

## 3. Unified Motion & 3D Architecture (Phase 2–3 Contract)

1. **Single Shared Animation Loop:**
   - Disable GSAP lag smoothing (`gsap.ticker.lagSmoothing(0)`).
   - Drive `Lenis` from `gsap.ticker.add((time) => lenis.raf(time * 1000))`.
   - Synchronize `lenis.on("scroll", ScrollTrigger.update)`.
   - Encapsulate all component animations inside `@gsap/react`'s `useGSAP()` for deterministic revert/cleanup on unmount.
   - Trigger `ScrollTrigger.refresh()` once `document.fonts.ready` resolves and lazy layout images settle.
2. **Client-Only 3D Hero & Progressive Fallbacks:**
   - Dynamically imported (`ssr: false`) inside an isolated lazy bundle (`<= 260 KiB` gzipped hard cap for Three.js + React Three Fiber + reconciler).
     -Hero headline, subcopy, and primary CTAs live in semantic server-rendered DOM (`<h1>`, `<p>`, `<a>`)—never trapped inside WebGL canvas text.
   - **Automatic Static Poster Fallback** triggers immediately (before downloading the 3D chunk) when any of the following hold:
     - `prefers-reduced-motion: reduce`
     - WebGL2 context unavailable
     - `navigator.connection?.saveData === true` or `effectiveType` in `["slow-2g", "2g", "3g"]`
     - Low-power device heuristic (`navigator.hardwareConcurrency <= 2` or `navigator.deviceMemory <= 2`)
   - **Runtime Discipline:** Cap DPR to `[1, 1.5]`, pause `frameloop` via `IntersectionObserver` when scrolled out of viewport, compress geometry with Draco/meshopt and textures with KTX2, and explicitly `.dispose()` geometries, materials, and textures on unmount.

---

## 4. Phased Delivery Gates (Stop After Each Phase)

- **Phase 0 (Current):** Scaffolding, strict TypeScript/ESLint/Prettier, Zod env validation, per-request nonce CSP + security headers, Vitest + Playwright + budget CI, license/security/architecture docs, brand asset request, and written Design Direction proposal.
- **Phase 1:** Database schema, migrations, idempotent menu CSV importer (`₦` price parsing in kobo/minor units or integer Naira, category ordering, dietary tags), and unit/integration tests.
- **Phase 2:** Token stylesheet, Tailwind `@theme` mapping, fluid type scale, self-hosted WOFF2 font loader (`next/font/local` + size-adjusted fallbacks), tree-shaken Font Awesome SVG setup, base accessible primitives, and Lenis + GSAP reduced-motion foundation.
- **Phase 3:** Public boutique hotel experience — 3D hero + poster fallback, menu with `Flip` category/dietary filtering & tabular-numeral alignment, rooms & suites, Embla tactile gallery, location/contact, structured data (`Hotel` + `Restaurant` JSON-LD), SEO metadata, and WCAG 2.2 AA audit.
- **Phase 4:** Room/event enquiry & booking request flow with server-side validation, rate limiting, honeypot/bot protection, CSRF defense, and transactional notifications.
- **Phase 5:** Authenticated admin portal — menu item/category CRUD, CSV re-import preview, enquiry triage, and immutable audit log.
- **Phase 6:** Real-device 4G Android performance verification (`LCP < 2.5s`, `CLS = 0`), STRIDE threat-model review, automated database backups, and production observability/monitoring.
