# Brown Sugar Hotel

Boutique hospitality web platform for **Brown Sugar Hotel**—engineered with a warm editorial design system, strict security headers, self-hosted assets, and a performance-budgeted motion/3D architecture.

## Quick Start

1. **Prerequisites:** Node.js `>= 24.0.0` and npm `>= 11.0.0`.
2. **Configure environment:**
   ```bash
   cp .env.example .env.local
   ```
3. **Install dependencies:**
   ```bash
   npm ci
   ```
4. **Start development server:**
   ```bash
   npm run dev
   ```

## Verification & Quality Gates

```bash
npm run check:assets   # Verify pinned versions, font license rules & zero external hotlinks
npm run format:check   # Prettier formatting check
npm run lint           # ESLint static analysis
npm run typecheck      # Next.js route types + strict tsc --noEmit
npm run test           # Vitest unit test suite
npm run build          # Production Next.js build
npm run check:budgets  # Enforce gzipped JS & 3D asset byte budgets
npm run test:e2e       # Playwright E2E + axe WCAG 2.2 AA + CLS/LCP checks
```

## Documentation

- [Architecture & Phased Plan](docs/architecture.md)
- [Security & Strict CSP](docs/security.md)
- [STRIDE Threat Model](docs/threat-model.md)
- [Deployment, Backups & Monitoring Runbook](docs/deployment.md)
- [Dependency & Font License Audit](docs/licenses.md)
- [Seasonal Christmas UI — Cleanup & Restore Prompt](docs/seasonal-christmas-cleanup.md)
