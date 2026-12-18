import { revalidatePath } from "next/cache";
import { type NextRequest, NextResponse } from "next/server";
import { withAppDatabase } from "@/lib/db/runtime";
import { getServerEnv } from "@/lib/env/server";
import { syncSharpTableMenu, verifySharpTableWebhook } from "@/lib/integrations/sharptable";
import { extractClientIp, hashClientIp } from "@/lib/security/abuse";

const MAX_WEBHOOK_BYTES = 64 * 1024;
const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function POST(request: NextRequest) {
  const env = getServerEnv();
  if (!env.SHARPTABLE_WEBHOOK_SECRET || !env.SHARPTABLE_API_KEY) {
    return NextResponse.json(
      { ok: false, error: "SharpTable webhook integration is not configured." },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to read webhook request body." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (Buffer.byteLength(rawBody, "utf8") > MAX_WEBHOOK_BYTES) {
    return NextResponse.json(
      { ok: false, error: "Webhook payload too large." },
      { status: 413, headers: NO_STORE_HEADERS },
    );
  }

  const verification = verifySharpTableWebhook({
    rawBody,
    signatureHeader: request.headers.get("x-sharptable-signature"),
    eventHeader: request.headers.get("x-sharptable-event"),
    deliveryHeader: request.headers.get("x-sharptable-delivery"),
    timestampHeader: request.headers.get("x-sharptable-timestamp"),
    secret: env.SHARPTABLE_WEBHOOK_SECRET,
    expectedTenant: env.SHARPTABLE_TENANT,
    expectedBranch: env.SHARPTABLE_BRANCH,
  });

  if (!verification.ok) {
    return NextResponse.json(
      { ok: false, error: verification.error },
      { status: verification.status, headers: NO_STORE_HEADERS },
    );
  }

  if (verification.payload.event !== "menu.updated") {
    return NextResponse.json(
      { ok: true, ignored: true, event: verification.payload.event },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  }

  const ipHash = hashClientIp(extractClientIp(request.headers), env.SESSION_SECRET);

  try {
    const { result: summary } = await withAppDatabase((db) =>
      syncSharpTableMenu(db, {
        apiUrl: env.SHARPTABLE_MENU_API_URL,
        apiKey: env.SHARPTABLE_API_KEY!,
        tenant: env.SHARPTABLE_TENANT,
        branch: env.SHARPTABLE_BRANCH,
        trigger: "webhook",
        deliveryId: verification.deliveryId,
        actorEmail: "sharptable-webhook@brownsugarhotel.com",
        ipHash,
        timeoutMs: 7_000,
      }),
    );

    if (summary.status === "synced") {
      revalidatePath("/");
      revalidatePath("/menu");
    }

    return NextResponse.json({ ok: true, summary }, { status: 200, headers: NO_STORE_HEADERS });
  } catch (err) {
    const message = err instanceof Error ? err.message : "SharpTable menu sync failed.";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }
}
