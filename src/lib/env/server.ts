import { z } from "zod";
import { parseClientEnv } from "./client";

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z
    .string()
    .trim()
    .min(10, "DATABASE_URL is required and must be a valid connection URI"),
  SESSION_SECRET: z
    .string()
    .min(32, "SESSION_SECRET must be at least 32 characters for cryptographic strength"),
  CSRF_SECRET: z
    .string()
    .min(32, "CSRF_SECRET must be at least 32 characters for cryptographic strength"),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().max(1000).default(10),
  RATE_LIMIT_WINDOW_SECONDS: z.coerce.number().int().positive().max(86400).default(60),
  ADMIN_BOOTSTRAP_EMAIL: z
    .string()
    .trim()
    .toLowerCase()
    .optional()
    .transform((v) => (v ? v : undefined)),
  ADMIN_BOOTSTRAP_PASSWORD: z
    .string()
    .optional()
    .transform((v) => (v ? v : undefined)),
  SHARPTABLE_MENU_API_URL: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : "https://app.sharptable.com.ng/api/v1/bs1/bse/menu"))
    .pipe(z.url("SHARPTABLE_MENU_API_URL must be a valid absolute URL")),
  SHARPTABLE_API_KEY: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : undefined)),
  SHARPTABLE_WEBHOOK_SECRET: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : undefined)),
  SHARPTABLE_TENANT: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : "bs1")),
  SHARPTABLE_BRANCH: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : "bse")),
  SHARPTABLE_SYNC_SECRET: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : undefined)),
  CRON_SECRET: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : undefined)),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(rawEnv: Record<string, string | undefined>): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("Server environment module must never be evaluated in the browser.");
  }

  // Validate public vars alongside server vars
  parseClientEnv(rawEnv);

  const normalizedRawEnv = {
    ...rawEnv,
    SHARPTABLE_MENU_API_URL: rawEnv.SHARPTABLE_MENU_API_URL?.trim() || rawEnv.SHARPTABLE_API_URL,
  };

  const result = serverEnvSchema.safeParse(normalizedRawEnv);
  if (!result.success) {
    const formatted = z.prettifyError(result.error);
    throw new Error(`Invalid server environment configuration:\n${formatted}`);
  }

  if (result.data.NODE_ENV === "production") {
    if (
      result.data.SESSION_SECRET.startsWith("dev-only-") ||
      result.data.CSRF_SECRET.startsWith("dev-only-")
    ) {
      throw new Error(
        "Refusing to start in production with placeholder dev-only secrets. Generate real secrets via `openssl rand -base64 32`.",
      );
    }
  }

  return result.data;
}

let cachedServerEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (!cachedServerEnv) {
    cachedServerEnv = parseServerEnv(process.env);
  }
  return cachedServerEnv;
}
