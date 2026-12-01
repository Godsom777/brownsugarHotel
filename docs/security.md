# Security Baseline & Content Security Policy

## 1. Same-Origin Asset Guarantee

All fonts (`.woff2`), icons (tree-shaken SVG), GLSL shaders, compressed 3D models (`.glb`), and textures (`.ktx2`, `.webp`, `.avif`) are served strictly from `'self'`. Third-party CDNs, Google Fonts stylesheets, and Font Awesome kit scripts are prohibited and blocked both at build time (`scripts/check-assets.mjs`) and at runtime via Content-Security-Policy.

## 2. Content-Security-Policy (CSP) Architecture

Defined in `src/lib/security/headers.ts` and injected per request via `src/proxy.ts`:

- `default-src 'self'`
- `script-src 'self' 'nonce-<per-request-base64>' 'strict-dynamic'` (`'unsafe-eval'` enabled strictly in local `development` mode for React Server Components source maps; stripped in `production`).
- `style-src 'self' 'unsafe-inline'` — Nonces are intentionally omitted from `style-src` because per CSP Level 3, adding a nonce to `style-src` invalidates `'unsafe-inline'` and blocks JavaScript-driven inline style mutations (`element.style.transform`, `element.style.opacity`) required by GSAP `Flip`, `ScrollTrigger`, and `Lenis`. Script execution remains locked down by `script-src` nonces.
- `font-src 'self'` — Blocks external font hotlinking.
- `img-src 'self' data: blob:` — Supports Next.js optimized local photography and Three.js texture blobs without allowing external tracking pixels or stock CDNs.
- `connect-src 'self'` — Restricts XHR/fetch/WebGL asset loads to our own origin.
- `worker-src 'self' blob:` — Permits local Draco / Meshopt / KTX2 Basis Universal Web Worker decoders in Phase 3.
- `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, `upgrade-insecure-requests`.

## 3. Additional HTTP Hardening Headers

- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` (production)
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Cross-Origin-Opener-Policy: same-origin`
- `Cross-Origin-Resource-Policy: same-origin`
- `Permissions-Policy`: Explicitly disables `camera`, `microphone`, `geolocation`, `payment`, `usb`, `browsing-topics`, and sensors (`accelerometer`, `gyroscope`, `magnetometer`).

## 4. Secret & Environment Variable Hygiene

- Validated at startup/import via `zod` schemas in `src/lib/env/server.ts` and `src/lib/env/client.ts`.
- `src/lib/env/server.ts` throws immediately if imported in a browser bundle, preventing accidental client-side secret leakage.
- `.env*` files (except `.env.example`) are ignored by git.
- Font Awesome Pro tokens (if adopted) and licensed commercial font archives must be injected via CI/CD secrets only.
