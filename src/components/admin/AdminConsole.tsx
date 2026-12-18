"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Container, Section } from "@/components/layout";
import {
  Badge,
  type BadgeTone,
  Button,
  FormField,
  Heading,
  Icon,
  Price,
  SelectInput,
  Text,
  TextArea,
  TextInput,
} from "@/components/ui";
import type { MenuCategoryWithItems } from "@/lib/db/menu-importer";
import type { AdminRole, EnquiryStatus, EnquiryType } from "@/lib/db/schema";
import { formatEnquiryReference } from "@/lib/enquiries/schema";
import { cn } from "@/lib/utils/format";

export interface AdminEnquiryRow {
  id: number;
  enquiryType: EnquiryType;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  roomSlug: string | null;
  checkInDate: string | null;
  checkOutDate: string | null;
  guestsCount: number;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
}

export interface AdminAuditRow {
  id: number;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AdminConsoleProps {
  user: {
    id: number;
    email: string;
    name: string;
    role: AdminRole;
  };
  initialEnquiries: AdminEnquiryRow[];
  initialMenu: MenuCategoryWithItems[];
  initialAuditLogs: AdminAuditRow[];
}

type ConsoleTab = "enquiries" | "menu" | "audit";

const STATUS_TONE: Record<EnquiryStatus, BadgeTone> = {
  pending: "ochre",
  contacted: "neutral",
  confirmed: "sage",
  archived: "dark",
};

export function AdminConsole({
  user,
  initialEnquiries,
  initialMenu,
  initialAuditLogs,
}: AdminConsoleProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ConsoleTab>("enquiries");
  const [enquiries, setEnquiries] = useState<AdminEnquiryRow[]>(initialEnquiries);
  const [menu, setMenu] = useState<MenuCategoryWithItems[]>(initialMenu);
  const [auditLogs, setAuditLogs] = useState<AdminAuditRow[]>(initialAuditLogs);
  const [feedback, setFeedback] = useState<{ tone: "sage" | "claret"; text: string } | null>(null);

  // Add new dish form state
  const [newCategoryId, setNewCategoryId] = useState(String(initialMenu[0]?.id ?? ""));
  const [newItemName, setNewItemName] = useState("");
  const [newItemDesc, setNewItemDesc] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");
  const [savingDish, setSavingDish] = useState(false);

  // CSV bulk import state
  const [csvText, setCsvText] = useState("");
  const [importingCsv, setImportingCsv] = useState(false);

  // SharpTable live sync state
  const [syncingSharpTable, setSyncingSharpTable] = useState(false);

  const refreshAuditLogs = async () => {
    const res = await fetch("/api/admin/audit");
    if (res.ok) {
      const data = (await res.json()) as { logs?: AdminAuditRow[] };
      if (data.logs) setAuditLogs(data.logs);
    }
  };

  const refreshMenu = async () => {
    const res = await fetch("/api/admin/menu");
    if (res.ok) {
      const data = (await res.json()) as { categories?: MenuCategoryWithItems[] };
      if (data.categories) setMenu(data.categories);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const handleStatusChange = async (enquiryId: number, status: EnquiryStatus) => {
    setFeedback(null);
    const res = await fetch(`/api/admin/enquiries/${enquiryId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });

    if (!res.ok) {
      setFeedback({ tone: "claret", text: "Could not update enquiry status." });
      return;
    }

    setEnquiries((prev) => prev.map((row) => (row.id === enquiryId ? { ...row, status } : row)));
    setFeedback({ tone: "sage", text: `Updated enquiry #${enquiryId} to "${status}".` });
    void refreshAuditLogs();
  };

  const handleToggleAvailability = async (itemId: number, nextAvailable: boolean) => {
    setFeedback(null);
    const res = await fetch(`/api/admin/menu/${itemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: nextAvailable }),
    });

    if (!res.ok) {
      setFeedback({ tone: "claret", text: "Failed to update dish availability." });
      return;
    }

    setMenu((prev) =>
      prev.map((cat) => ({
        ...cat,
        items: cat.items.map((item) =>
          item.id === itemId ? { ...item, isAvailable: nextAvailable } : item,
        ),
      })),
    );
    setFeedback({
      tone: "sage",
      text: nextAvailable ? "Dish marked available." : "Dish marked unavailable (86'd).",
    });
    void refreshAuditLogs();
  };

  const handleCreateDish = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingDish(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: Number(newCategoryId),
          name: newItemName,
          description: newItemDesc,
          priceNaira: Number(newItemPrice),
          isAvailable: true,
        }),
      });
      const payload = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !payload.ok) {
        setFeedback({ tone: "claret", text: payload.error ?? "Unable to create menu item." });
        return;
      }

      setNewItemName("");
      setNewItemDesc("");
      setNewItemPrice("");
      setFeedback({ tone: "sage", text: `Added "${newItemName}" to the live kitchen menu.` });
      await Promise.all([refreshMenu(), refreshAuditLogs()]);
    } finally {
      setSavingDish(false);
    }
  };

  const handleCsvImport = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!csvText.trim()) return;

    setImportingCsv(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/menu/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv: csvText }),
      });
      const payload = (await res.json()) as {
        ok?: boolean;
        error?: string;
        summary?: { itemsCreated: number; itemsUpdated: number; totalRows: number };
      };
      if (!res.ok || !payload.ok) {
        setFeedback({ tone: "claret", text: payload.error ?? "CSV import failed." });
        return;
      }

      setCsvText("");
      setFeedback({
        tone: "sage",
        text: `Imported ${payload.summary?.totalRows ?? 0} rows (${payload.summary?.itemsCreated ?? 0} created, ${payload.summary?.itemsUpdated ?? 0} updated).`,
      });
      await Promise.all([refreshMenu(), refreshAuditLogs()]);
    } finally {
      setImportingCsv(false);
    }
  };

  const handleSharpTableSync = async () => {
    setSyncingSharpTable(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/menu/sync", { method: "POST" });
      const payload = (await res.json()) as {
        ok?: boolean;
        error?: string;
        summary?: {
          status: string;
          itemsCreated: number;
          itemsUpdated: number;
          itemsRemoved: number;
          totalItems: number;
        };
      };
      if (!res.ok || !payload.ok) {
        setFeedback({ tone: "claret", text: payload.error ?? "SharpTable sync failed." });
        return;
      }

      if (payload.summary?.status === "not_modified") {
        setFeedback({
          tone: "sage",
          text: "Kitchen menu is already up to date with SharpTable.",
        });
      } else {
        setFeedback({
          tone: "sage",
          text: `Synced ${payload.summary?.totalItems ?? 0} SharpTable items (${payload.summary?.itemsCreated ?? 0} created, ${payload.summary?.itemsUpdated ?? 0} updated, ${payload.summary?.itemsRemoved ?? 0} removed).`,
        });
      }
      await Promise.all([refreshMenu(), refreshAuditLogs()]);
    } finally {
      setSyncingSharpTable(false);
    }
  };

  return (
    <main id="main-content" tabIndex={-1}>
      <Section polarity="light" spacing="sm">
        <Container>
          {/* Admin Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-[var(--space-2)] border-b border-[var(--color-border-subtle)] pb-[var(--space-4)]">
            <div>
              <Text variant="overline" tone="accent">
                Operations Desk · Egbu, Owerri North
              </Text>
              <Heading as="h1" level="h2" className="mt-[var(--space-0-5)]">
                Brown Sugar Admin
              </Heading>
              <Text variant="caption" tone="secondary" className="mt-[var(--space-0-5)]">
                Signed in as {user.name} ({user.email}) · Role: {user.role}
              </Text>
            </div>

            <Button variant="secondary" onClick={handleLogout}>
              Sign Out
            </Button>
          </div>

          {/* Workspace Navigation Tabs */}
          <div
            role="tablist"
            aria-label="Admin workspace sections"
            className="mt-[var(--space-4)] flex flex-wrap gap-[var(--space-1)]"
          >
            {(
              [
                { id: "enquiries", label: `Enquiries (${enquiries.length})` },
                { id: "menu", label: "Menu & CSV Import" },
                { id: "audit", label: `Audit Log (${auditLogs.length})` },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "type-small inline-flex min-h-[var(--size-touch-min)] cursor-pointer items-center rounded-[var(--radius-xs)] border px-[var(--space-3)] font-medium transition-colors duration-[var(--duration-fast)]",
                    active
                      ? "border-[var(--color-accent-primary)] bg-[var(--color-accent-primary)] text-[var(--color-bg-paper)]"
                      : "border-[var(--color-border-strong)] bg-[var(--color-bg-paper)] text-[var(--color-ink-primary)] hover:border-[var(--color-ink-primary)]",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {feedback ? (
            <div
              role="status"
              aria-live="polite"
              className={cn(
                "mt-[var(--space-3)] flex items-center gap-[var(--space-1)] rounded-[var(--radius-xs)] border px-[var(--space-3)] py-[var(--space-2)]",
                feedback.tone === "sage"
                  ? "border-[var(--color-status-sage)] bg-[var(--color-status-sage-bg)] text-[var(--color-status-sage)]"
                  : "border-[var(--color-status-claret)] bg-[var(--color-status-claret-bg)] text-[var(--color-status-claret)]",
              )}
            >
              <Icon name={feedback.tone === "sage" ? "check" : "alert"} />
              <span className="type-small font-medium">{feedback.text}</span>
            </div>
          ) : null}

          {/* TAB 1: Enquiries Triage */}
          {activeTab === "enquiries" ? (
            <div className="mt-[var(--space-4)] space-y-[var(--space-2)]">
              {enquiries.length === 0 ? (
                <div className="rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)] p-[var(--space-5)]">
                  <Text variant="body" tone="secondary">
                    No guest enquiries recorded yet. Submissions from the public booking desk appear
                    here automatically.
                  </Text>
                </div>
              ) : (
                enquiries.map((row) => (
                  <article
                    key={row.id}
                    className="rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)] p-[var(--space-4)]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-[var(--space-2)]">
                      <div>
                        <div className="flex flex-wrap items-center gap-[var(--space-1)]">
                          <span className="tabular-price type-caption font-medium text-[var(--color-ink-secondary)]">
                            {formatEnquiryReference(row.id, new Date(row.createdAt))}
                          </span>
                          <Badge tone={STATUS_TONE[row.status]}>{row.status}</Badge>
                          <Badge tone="neutral">{row.enquiryType}</Badge>
                        </div>
                        <Heading as="h2" level="h4" className="mt-[var(--space-1)]">
                          {row.guestName} · {row.guestsCount}{" "}
                          {row.guestsCount === 1 ? "guest" : "guests"}
                        </Heading>
                        <Text variant="small" tone="secondary" className="mt-[var(--space-0-5)]">
                          {row.guestEmail} · {row.guestPhone}
                          {row.roomSlug ? ` · Room: ${row.roomSlug}` : ""}
                          {row.checkInDate
                            ? ` · ${row.checkInDate}${row.checkOutDate ? ` → ${row.checkOutDate}` : ""}`
                            : ""}
                        </Text>
                        {row.message ? (
                          <Text variant="small" className="mt-[var(--space-1)]">
                            &ldquo;{row.message}&rdquo;
                          </Text>
                        ) : null}
                      </div>

                      <div className="min-w-[11rem]">
                        <label htmlFor={`status-${row.id}`} className="sr-only">
                          Status for {row.guestName}
                        </label>
                        <SelectInput
                          id={`status-${row.id}`}
                          value={row.status}
                          onChange={(e) =>
                            void handleStatusChange(row.id, e.target.value as EnquiryStatus)
                          }
                        >
                          <option value="pending">Pending</option>
                          <option value="contacted">Contacted</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="archived">Archived</option>
                        </SelectInput>
                      </div>
                    </div>
                  </article>
                ))
              )}
            </div>
          ) : null}

          {/* TAB 2: Menu Management & CSV Import */}
          {activeTab === "menu" ? (
            <div className="mt-[var(--space-4)] grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-12">
              <div className="space-y-[var(--space-4)] lg:col-span-7">
                {menu.map((category) => (
                  <div
                    key={category.id}
                    className="rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)] p-[var(--space-4)]"
                  >
                    <Heading as="h2" level="h3">
                      {category.name}
                    </Heading>
                    <div className="mt-[var(--space-2)] divide-y divide-[var(--color-border-subtle)]">
                      {category.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-[var(--space-2)] py-[var(--space-2)]"
                        >
                          <div>
                            <p className="type-body font-medium text-[var(--color-ink-primary)]">
                              {item.name}
                            </p>
                            <Price
                              amountNaira={item.priceNaira}
                              className="type-small text-[var(--color-ink-secondary)]"
                            />
                          </div>

                          <Button
                            variant={item.isAvailable ? "secondary" : "primary"}
                            onClick={() =>
                              void handleToggleAvailability(item.id, !item.isAvailable)
                            }
                          >
                            {item.isAvailable ? "Available (Mark 86'd)" : "Unavailable (Restore)"}
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-[var(--space-4)] lg:col-span-5">
                {/* Add Dish Form */}
                <form
                  onSubmit={handleCreateDish}
                  className="rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)] p-[var(--space-4)]"
                >
                  <Heading as="h2" level="h3">
                    Add Dish
                  </Heading>
                  <div className="mt-[var(--space-3)] space-y-[var(--space-2)]">
                    <FormField id="dish-category" label="Course" required>
                      <SelectInput
                        id="dish-category"
                        value={newCategoryId}
                        onChange={(e) => setNewCategoryId(e.target.value)}
                      >
                        {menu.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </SelectInput>
                    </FormField>

                    <FormField id="dish-name" label="Dish Name" required>
                      <TextInput
                        id="dish-name"
                        required
                        value={newItemName}
                        onChange={(e) => setNewItemName(e.target.value)}
                        placeholder="e.g. Peppered Goat Meat Pot"
                      />
                    </FormField>

                    <FormField id="dish-price" label="Price (₦ Integer)" required>
                      <TextInput
                        id="dish-price"
                        type="number"
                        min={100}
                        required
                        value={newItemPrice}
                        onChange={(e) => setNewItemPrice(e.target.value)}
                        placeholder="18500"
                      />
                    </FormField>

                    <FormField id="dish-desc" label="Provenance Description">
                      <TextArea
                        id="dish-desc"
                        rows={2}
                        value={newItemDesc}
                        onChange={(e) => setNewItemDesc(e.target.value)}
                      />
                    </FormField>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    disabled={savingDish}
                    className="mt-[var(--space-3)] w-full"
                  >
                    {savingDish ? "Saving…" : "Add to Kitchen Menu"}
                  </Button>
                </form>

                {/* SharpTable Live Sync */}
                {user.role === "owner" || user.role === "manager" ? (
                  <div className="rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)] p-[var(--space-4)]">
                    <Heading as="h2" level="h3">
                      SharpTable Menu Sync
                    </Heading>
                    <Text variant="caption" tone="secondary" className="mt-[var(--space-1)]">
                      Pull latest prices, items, and stock status directly from SharpTable
                      (bs1/bse).
                    </Text>
                    <Button
                      type="button"
                      variant="primary"
                      disabled={syncingSharpTable}
                      onClick={() => void handleSharpTableSync()}
                      className="mt-[var(--space-3)] w-full"
                    >
                      {syncingSharpTable ? "Syncing from SharpTable…" : "Sync Now from SharpTable"}
                    </Button>
                  </div>
                ) : null}

                {/* Bulk CSV Re-Import */}
                {user.role === "owner" || user.role === "manager" ? (
                  <form
                    onSubmit={handleCsvImport}
                    className="rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)] p-[var(--space-4)]"
                  >
                    <Heading as="h2" level="h3">
                      Bulk CSV Import
                    </Heading>
                    <Text variant="caption" tone="secondary" className="mt-[var(--space-1)]">
                      Headers: category,name,description,price,dietary_tags,available,sort_order
                    </Text>
                    <div className="mt-[var(--space-2)]">
                      <FormField id="csv-payload" label="CSV Content" required>
                        <TextArea
                          id="csv-payload"
                          rows={6}
                          value={csvText}
                          onChange={(e) => setCsvText(e.target.value)}
                          placeholder="category,name,description,price,dietary_tags,available,sort_order"
                        />
                      </FormField>
                    </div>
                    <Button
                      type="submit"
                      variant="secondary"
                      disabled={importingCsv}
                      className="mt-[var(--space-3)] w-full"
                    >
                      {importingCsv ? "Importing…" : "Run Idempotent CSV Import"}
                    </Button>
                  </form>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* TAB 3: Immutable Audit Log */}
          {activeTab === "audit" ? (
            <div className="mt-[var(--space-4)] overflow-x-auto rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)]">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[var(--color-border-strong)] bg-[var(--color-bg-subtle)]">
                    <th className="type-overline px-[var(--space-3)] py-[var(--space-2)]">Time</th>
                    <th className="type-overline px-[var(--space-3)] py-[var(--space-2)]">Actor</th>
                    <th className="type-overline px-[var(--space-3)] py-[var(--space-2)]">
                      Action
                    </th>
                    <th className="type-overline px-[var(--space-3)] py-[var(--space-2)]">
                      Entity
                    </th>
                    <th className="type-overline px-[var(--space-3)] py-[var(--space-2)]">
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border-subtle)]">
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="tabular-price type-caption whitespace-nowrap px-[var(--space-3)] py-[var(--space-2)] text-[var(--color-ink-secondary)]">
                        {new Date(log.createdAt).toLocaleString("en-NG", {
                          timeZone: "Africa/Lagos",
                        })}
                      </td>
                      <td className="type-small px-[var(--space-3)] py-[var(--space-2)]">
                        {log.actorEmail}
                      </td>
                      <td className="type-small px-[var(--space-3)] py-[var(--space-2)] font-medium">
                        {log.action}
                      </td>
                      <td className="type-caption px-[var(--space-3)] py-[var(--space-2)] text-[var(--color-ink-secondary)]">
                        {log.entityType}
                        {log.entityId ? `#${log.entityId}` : ""}
                      </td>
                      <td className="type-caption px-[var(--space-3)] py-[var(--space-2)] text-[var(--color-ink-secondary)]">
                        {JSON.stringify(log.metadata)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </Container>
      </Section>
    </main>
  );
}
