import { redirect } from "next/navigation";
import { AdminConsole } from "@/components/admin/AdminConsole";
import { getCurrentAdminSession } from "@/lib/auth/session";
import { listAuditLogs } from "@/lib/db/audit";
import { listEnquiries } from "@/lib/db/enquiries";
import { getFullMenu } from "@/lib/db/menu-importer";
import { withAppDatabase } from "@/lib/db/runtime";

export default async function AdminPage() {
  const session = await getCurrentAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const { result } = await withAppDatabase(async (db) => {
    const [enquiries, menu, logs] = await Promise.all([
      listEnquiries(db, { limit: 100 }),
      getFullMenu(db),
      listAuditLogs(db, 100),
    ]);
    return { enquiries, menu, logs };
  });

  return (
    <AdminConsole
      user={session.user}
      initialEnquiries={result.enquiries.map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
      }))}
      initialMenu={result.menu}
      initialAuditLogs={result.logs.map((log) => ({
        id: log.id,
        actorEmail: log.actorEmail,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        metadata: log.metadata,
        createdAt: log.createdAt.toISOString(),
      }))}
    />
  );
}
