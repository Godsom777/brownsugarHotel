import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { type NextRequest, NextResponse } from "next/server";
import { withAppDatabase } from "@/lib/db/runtime";
import { getServerEnv } from "@/lib/env/server";
import { syncSharpTableMenu } from "@/lib/integrations/sharptable";
import { extractClientIp, hashClientIp } from "@/lib/security/abuse";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

function isAuthorizedBearer(authHeader: string | null, expectedSecret: string): boolean {
  if (!authHeader) return false;
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  if (!match?.[1]) return false;

  const provided = Buffer.from(match[1], "utf8");
  const expected = Buffer.from(expectedSecret, "utf8");
  if (provided.length !== expected.length) return false;
  return timingSafeEqual(provided, expected);
}

async function handleScheduledSync(request: NextRequest) {
  const env = getServerEnv();
  const syncSecret = env.SHARPTABLE_SYNC_SECRET ?? env.CRON_SECRET;

  if (!syncSecret || !env.SHARPTABLE_API_KEY) {
    return NextResponse.json(
      { ok: false, error: "Scheduled SharpTable sync is not configured." },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  if (!isAuthorizedBearer(request.headers.get("authorization"), syncSecret)) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const force = request.nextUrl.searchParams.get("force") === "true";
  const ipHash = hashClientIp(extractClientIp(request.headers), env.SESSION_SECRET);

  try {
    const { result: summary } = await withAppDatabase((db) =>
      syncSharpTableMenu(db, {
        apiUrl: env.SHARPTABLE_MENU_API_URL,
        apiKey: env.SHARPTABLE_API_KEY!,
        tenant: env.SHARPTABLE_TENANT,
        branch: env.SHARPTABLE_BRANCH,
        trigger: "scheduled",
        force,
        actorEmail: "sharptable-scheduler@brownsugarhotel.com",
        ipHash,
      }),
    );

    if (summary.status === "synced") {
      revalidatePath("/");
      revalidatePath("/menu");
    }

    return NextResponse.json({ ok: true, summary }, { status: 200, headers: NO_STORE_HEADERS });
  } catch (err) {
    const message = err instanceof Error ? err.message : "SharpTable scheduled sync failed.";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }
}

export async function GET(request: NextRequest) {
  return handleScheduledSync(request);
}

export async function POST(request: NextRequest) {
  return handleScheduledSync(request);
}
