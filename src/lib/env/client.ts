import { z } from "zod";

const clientEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.url({
    error: "NEXT_PUBLIC_APP_URL must be a valid absolute URL (e.g. https://brownsugarhotel.com)",
  }),
  NEXT_PUBLIC_SITE_NAME: z
    .string()
    .trim()
    .min(2, "NEXT_PUBLIC_SITE_NAME must be at least 2 characters"),
});

export type ClientEnv = z.infer<typeof clientEnvSchema>;

export function parseClientEnv(rawEnv: Record<string, string | undefined>): ClientEnv {
  const result = clientEnvSchema.safeParse({
    NEXT_PUBLIC_APP_URL: rawEnv.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_SITE_NAME: rawEnv.NEXT_PUBLIC_SITE_NAME,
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
    });
  }
  return cachedClientEnv;
}
