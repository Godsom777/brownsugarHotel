import { z } from "zod";

const DEFAULT_APP_URL = "https://brownsugarhotel.com";
const DEFAULT_SITE_NAME = "Brown Sugar Hotel";
const DEFAULT_WHATSAPP_NUMBER = "2348088853119";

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
      VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
      VERCEL_URL: process.env.VERCEL_URL,
    });
  }
  return cachedClientEnv;
}
