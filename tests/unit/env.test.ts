import { describe, expect, it } from "vitest";
import { parseClientEnv } from "@/lib/env/client";
import { parseServerEnv } from "@/lib/env/server";

const validEnv = {
  NODE_ENV: "test",
  NEXT_PUBLIC_APP_URL: "https://brownsugarhotel.com",
  NEXT_PUBLIC_SITE_NAME: "Brown Sugar Hotel",
  DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/brownsugar_test",
  SESSION_SECRET: "a-very-strong-session-secret-with-at-least-32-chars",
  CSRF_SECRET: "a-very-strong-csrf-secret-key-with-at-least-32-chars",
  RATE_LIMIT_MAX_REQUESTS: "15",
  RATE_LIMIT_WINDOW_SECONDS: "60",
};

describe("environment variable validation", () => {
  it("parses valid client and server variables", () => {
    const client = parseClientEnv(validEnv);
    expect(client.NEXT_PUBLIC_SITE_NAME).toBe("Brown Sugar Hotel");

    const server = parseServerEnv(validEnv);
    expect(server.RATE_LIMIT_MAX_REQUESTS).toBe(15);
    expect(server.RATE_LIMIT_WINDOW_SECONDS).toBe(60);
    expect(server.SHARPTABLE_MENU_API_URL).toBe(
      "https://app.sharptable.com.ng/api/v1/bs1/bse/menu",
    );

    const customSharpTable = parseServerEnv({
      ...validEnv,
      SHARPTABLE_MENU_API_URL: "https://app.sharptable.com.ng/api/v1/bs1/custom/menu",
    });
    expect(customSharpTable.SHARPTABLE_MENU_API_URL).toBe(
      "https://app.sharptable.com.ng/api/v1/bs1/custom/menu",
    );

    const legacyAlias = parseServerEnv({
      ...validEnv,
      SHARPTABLE_API_URL: "https://app.sharptable.com.ng/api/v1/bs1/legacy/menu",
    });
    expect(legacyAlias.SHARPTABLE_MENU_API_URL).toBe(
      "https://app.sharptable.com.ng/api/v1/bs1/legacy/menu",
    );
  });

  it("defaults omitted public variables and normalizes bare domains", () => {
    const fallback = parseClientEnv({});
    expect(fallback.NEXT_PUBLIC_APP_URL).toBe("https://brownsugarhotel.com");
    expect(fallback.NEXT_PUBLIC_SITE_NAME).toBe("Brown Sugar Hotel");
    expect(fallback.NEXT_PUBLIC_WHATSAPP_NUMBER).toBe("2348088853119");

    const localWa = parseClientEnv({
      NEXT_PUBLIC_WHATSAPP_NUMBER: "08088853119",
    });
    expect(localWa.NEXT_PUBLIC_WHATSAPP_NUMBER).toBe("2348088853119");

    const normalized = parseClientEnv({
      NEXT_PUBLIC_APP_URL: "brownsugarhotel.com",
    });
    expect(normalized.NEXT_PUBLIC_APP_URL).toBe("https://brownsugarhotel.com");

    const vercelFallback = parseClientEnv({
      VERCEL_PROJECT_PRODUCTION_URL: "brownsugarhotel.com",
    });
    expect(vercelFallback.NEXT_PUBLIC_APP_URL).toBe("https://brownsugarhotel.com");
  });

  it("rejects malformed NEXT_PUBLIC_APP_URL", () => {
    expect(() =>
      parseClientEnv({
        ...validEnv,
        NEXT_PUBLIC_APP_URL: "not-a-valid-url",
      }),
    ).toThrow(/NEXT_PUBLIC_APP_URL/);
  });

  it("rejects short cryptographic secrets", () => {
    expect(() =>
      parseServerEnv({
        ...validEnv,
        SESSION_SECRET: "too-short",
      }),
    ).toThrow(/SESSION_SECRET/);
  });

  it("blocks dev-only placeholder secrets in production", () => {
    expect(() =>
      parseServerEnv({
        ...validEnv,
        NODE_ENV: "production",
        SESSION_SECRET: "dev-only-replace-with-minimum-32-character-secret-key",
      }),
    ).toThrow(/placeholder dev-only secrets/);
  });
});
