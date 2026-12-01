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
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(rawEnv: Record<string, string | undefined>): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("Server environment module must never be evaluated in the browser.");
  }

  // Validate public vars alongside server vars
  parseClientEnv(rawEnv);

  const result = serverEnvSchema.safeParse(rawEnv);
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
