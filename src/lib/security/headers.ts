export interface CspOptions {
  nonce: string;
  isDev?: boolean;
}

export interface SecurityHeader {
  key: string;
  value: string;
}

/*** */
/**
 * Generates a cryptographically random base64 nonce per request.
 */
export function generateCspNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

/**
 * Builds a strict, self-hosted Content-Security-Policy.
 * - Scripts are gated by per-request nonce + 'strict-dynamic' (no 'unsafe-inline' effective in modern browsers).
 * - Fonts, icons, shaders, and 3D assets are restricted to 'self' (no external CDNs or hotlinking).
 * - 'worker-src self blob:' supports local Draco / KTX2 Basis Universal decoders for 3D assets.
 * - 'style-src self unsafe-inline' is intentionally non-nonced so GSAP can mutate inline transform/opacity styles.
 */
export function buildContentSecurityPolicy({ nonce, isDev = false }: CspOptions): string {
  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    "'strict-dynamic'",
    ...(isDev ? ["'unsafe-eval'"] : []),
  ].join(" ");

  const connectSrc = ["'self'", ...(isDev ? ["ws:", "wss:"] : [])].join(" ");

  const directives: string[] = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src ${connectSrc}`,
    "media-src 'self'",
    "worker-src 'self' blob:",
    "frame-src https://www.google.com https://maps.google.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];

  if (!isDev) {
    directives.push("upgrade-insecure-requests");
  }

  return directives.join("; ");
}

/**
 * Baseline HTTP security headers applied across all responses.
 */
export function getStaticSecurityHeaders(isDev = false): SecurityHeader[] {
  const headers: SecurityHeader[] = [
    {
      key: "X-Content-Type-Options",
      value: "nosniff",
    },
    {
      key: "X-Frame-Options",
      value: "DENY",
    },
    {
      key: "Referrer-Policy",
      value: "strict-origin-when-cross-origin",
    },
    {
      key: "Cross-Origin-Opener-Policy",
      value: "same-origin",
    },
    {
      key: "Cross-Origin-Resource-Policy",
      value: "same-origin",
    },
    {
      key: "Permissions-Policy",
      value:
        "accelerometer=(), autoplay=(), camera=(), display-capture=(), encrypted-media=(), fullscreen=(self), geolocation=(self), gyroscope=(), magnetometer=(), microphone=(), midi=(), payment=(), picture-in-picture=(), publickey-credentials-get=(), usb=(), xr-spatial-tracking=()",
    },
  ];

  if (!isDev) {
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains; preload",
    });
  }

  return headers;
}
