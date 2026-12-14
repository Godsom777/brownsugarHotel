import { z } from "zod";

const DEFAULT_APP_URL = "https://brownsugarhotel.com";
const DEFAULT_SITE_NAME = "Brown Sugar Hotel";
const DEFAULT_WHATSAPP_NUMBER = "2348088853119";
const DEFAULT_HOTEL_LAT = 5.467677;
const DEFAULT_HOTEL_LNG = 6.9736294;
const DEFAULT_GOOGLE_MAPS_URL = "https://maps.app.goo.gl/C7kB1DHLYeYrxUxu7";

function resolveCoordinate(
  rawValue: string | undefined,
  fallback: number,
  min: number,
  max: number,
  envKey: string,
): number {
  const trimmed = rawValue?.trim();
  if (!trimmed) {
    return fallback;
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw new Error(`${envKey} must be a valid coordinate between ${min} and ${max}`);
  }
  return parsed;
}

function resolveAppUrl(rawEnv: Record<string, string | undefined>): string {
  const explicit = rawEnv.NEXT_PUBLIC_APP_URL?.trim();
  if (explicit) {
    if (
      !/^https?:\/\//i.test(explicit) &&
      /^[a-z0-9.-]+\.[a-z]{2,}(:\d+)?(\/.*)?$/i.test(explicit)
    ) {
      return `https://${explicit}`;
    }
    return explicit;
  }

  const vercelProdUrl = rawEnv.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProdUrl) {
    return /^https?:\/\//i.test(vercelProdUrl) ? vercelProdUrl : `https://${vercelProdUrl}`;
  }

  const vercelUrl = rawEnv.VERCEL_URL?.trim();
  if (vercelUrl) {
    return /^https?:\/\//i.test(vercelUrl) ? vercelUrl : `https://${vercelUrl}`;
  }

  return DEFAULT_APP_URL;
}

const clientEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.url({
    error: "NEXT_PUBLIC_APP_URL must be a valid absolute URL (e.g. https://brownsugarhotel.com)",
  }),
  NEXT_PUBLIC_SITE_NAME: z
    .string()
    .trim()
    .min(2, "NEXT_PUBLIC_SITE_NAME must be at least 2 characters"),
  NEXT_PUBLIC_WHATSAPP_NUMBER: z
    .string()
    .trim()
    .regex(
      /^\d{7,15}$/,
      "NEXT_PUBLIC_WHATSAPP_NUMBER must contain 7 to 15 international digits (e.g. 2348088853119)",
    ),
  NEXT_PUBLIC_HOTEL_LAT: z.number().min(-90).max(90),
  NEXT_PUBLIC_HOTEL_LNG: z.number().min(-180).max(180),
  NEXT_PUBLIC_GOOGLE_MAPS_URL: z.url({
    error: "NEXT_PUBLIC_GOOGLE_MAPS_URL must be a valid absolute URL",
  }),
});

export type ClientEnv = z.infer<typeof clientEnvSchema>;

export function parseClientEnv(rawEnv: Record<string, string | undefined>): ClientEnv {
  const rawWhatsApp = rawEnv.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim().replace(/\D/g, "");
  const normalizedWhatsApp =
    rawWhatsApp && rawWhatsApp.length === 11 && rawWhatsApp.startsWith("0")
      ? `234${rawWhatsApp.slice(1)}`
      : rawWhatsApp || DEFAULT_WHATSAPP_NUMBER;

  const result = clientEnvSchema.safeParse({
    NEXT_PUBLIC_APP_URL: resolveAppUrl(rawEnv),
    NEXT_PUBLIC_SITE_NAME: rawEnv.NEXT_PUBLIC_SITE_NAME?.trim() || DEFAULT_SITE_NAME,
    NEXT_PUBLIC_WHATSAPP_NUMBER: normalizedWhatsApp,
    NEXT_PUBLIC_HOTEL_LAT: resolveCoordinate(
      rawEnv.NEXT_PUBLIC_HOTEL_LAT,
      DEFAULT_HOTEL_LAT,
      -90,
      90,
      "NEXT_PUBLIC_HOTEL_LAT",
    ),
    NEXT_PUBLIC_HOTEL_LNG: resolveCoordinate(
      rawEnv.NEXT_PUBLIC_HOTEL_LNG,
      DEFAULT_HOTEL_LNG,
      -180,
      180,
      "NEXT_PUBLIC_HOTEL_LNG",
    ),
    NEXT_PUBLIC_GOOGLE_MAPS_URL:
      rawEnv.NEXT_PUBLIC_GOOGLE_MAPS_URL?.trim() || DEFAULT_GOOGLE_MAPS_URL,
  });

  if (!result.success) {
    const formatted = z.prettifyError(result.error);
    throw new Error(`Invalid public environment configuration:\n${formatted}`);
  }

  return result.data;
}

let cachedClientEnv: ClientEnv | null = null;

export function getClientEnv(): ClientEnv {
  if (!cachedClientEnv) {
    cachedClientEnv = parseClientEnv({
      NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
      NEXT_PUBLIC_SITE_NAME: process.env.NEXT_PUBLIC_SITE_NAME,
      NEXT_PUBLIC_WHATSAPP_NUMBER: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
      NEXT_PUBLIC_HOTEL_LAT: process.env.NEXT_PUBLIC_HOTEL_LAT,
      NEXT_PUBLIC_HOTEL_LNG: process.env.NEXT_PUBLIC_HOTEL_LNG,
      NEXT_PUBLIC_GOOGLE_MAPS_URL: process.env.NEXT_PUBLIC_GOOGLE_MAPS_URL,
      VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
      VERCEL_URL: process.env.VERCEL_URL,
    });
  }
  return cachedClientEnv;
}
