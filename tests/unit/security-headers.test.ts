import { describe, expect, it } from "vitest";
import {
  buildContentSecurityPolicy,
  generateCspNonce,
  getStaticSecurityHeaders,
} from "@/lib/security/headers";

describe("security headers & strict CSP", () => {
  it("generates unique non-empty base64 nonces", () => {
    const first = generateCspNonce();
    const second = generateCspNonce();

    expect(first.length).toBeGreaterThanOrEqual(20);
    expect(first).not.toBe(second);
    expect(first).toMatch(/^[A-Za-z0-9+/=]+$/);
  });

  it("builds a strict production CSP restricted to same-origin assets", () => {
    const csp = buildContentSecurityPolicy({
      nonce: "testNonce123==",
      isDev: false,
    });

    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self' 'nonce-testNonce123==' 'strict-dynamic'");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).toContain("font-src 'self'");
    expect(csp).toContain("connect-src 'self'");
    expect(csp).toContain("frame-src https://www.google.com https://maps.google.com");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("upgrade-insecure-requests");
  });

  it("allows unsafe-eval and websocket HMR only in development mode", () => {
    const devCsp = buildContentSecurityPolicy({
      nonce: "devNonce==",
      isDev: true,
    });

    expect(devCsp).toContain("'unsafe-eval'");
    expect(devCsp).toContain("connect-src 'self' ws: wss:");
    expect(devCsp).not.toContain("upgrade-insecure-requests");
  });

  it("includes HSTS in production and omits it in local dev", () => {
    const prodHeaders = getStaticSecurityHeaders(false);
    const devHeaders = getStaticSecurityHeaders(true);

    expect(prodHeaders.some((h) => h.key === "Strict-Transport-Security")).toBe(true);
    expect(devHeaders.some((h) => h.key === "Strict-Transport-Security")).toBe(false);
    expect(prodHeaders.find((h) => h.key === "X-Content-Type-Options")?.value).toBe("nosniff");
    expect(prodHeaders.find((h) => h.key === "X-Frame-Options")?.value).toBe("DENY");
    expect(prodHeaders.find((h) => h.key === "Permissions-Policy")?.value).toContain(
      "geolocation=(self)",
    );
  });
});
