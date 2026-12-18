import { revalidatePath } from "next/cache";
import { type NextRequest, NextResponse } from "next/server";
import { authenticateAdminRequest } from "@/lib/auth/session";
import { withAppDatabase } from "@/lib/db/runtime";
import { getServerEnv } from "@/lib/env/server";
import { syncSharpTableMenu } from "@/lib/integrations/sharptable";
import { extractClientIp, hashClientIp } from "@/lib/security/abuse";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function POST(request: NextRequest) {
  const auth = await authenticateAdminRequest(request, {
    allowedRoles: ["owner", "manager"],
  });
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status, headers: NO_STORE_HEADERS },
    );
  }

  const env = getServerEnv();
  if (!env.SHARPTABLE_API_KEY) {
    return NextResponse.json(
      {
        ok: false,
        error: "SHARPTABLE_API_KEY is not configured in server environment variables.",
      },
      { status: 503, headers: NO_STORE_HEADERS },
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
        trigger: "admin",
        force: true,
        actorEmail: auth.admin.user.email,
        actorId: auth.admin.user.id,
        ipHash,
      }),
    );

    if (summary.status === "synced") {
      revalidatePath("/");
      revalidatePath("/menu");
    }

    return NextResponse.json({ ok: true, summary }, { status: 200, headers: NO_STORE_HEADERS });
  } catch (err) {
    const message = err instanceof Error ? err.message : "SharpTable sync failed.";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }
}
