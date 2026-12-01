"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, FormField, Heading, Icon, Text, TextInput } from "@/components/ui";

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        setError(data.error ?? "Invalid email or password.");
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto w-full max-w-[28rem] rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)] p-[var(--space-5)]"
    >
      <Text variant="overline" tone="accent">
        Brown Sugar Hotels and Apartments · Staff Desk
      </Text>
      <Heading as="h1" level="h2" className="mt-[var(--space-1)]">
        Admin Sign In
      </Heading>
      <Text variant="small" tone="secondary" className="mt-[var(--space-1)]">
        Sign in with your authorized reception or management credentials. All sessions and edits are
        recorded in the audit log.
      </Text>

      {error ? (
        <div
          role="alert"
          className="mt-[var(--space-3)] flex items-start gap-[var(--space-1)] rounded-[var(--radius-xs)] border border-[var(--color-status-claret)] bg-[var(--color-status-claret-bg)] p-[var(--space-2)] text-[var(--color-status-claret)]"
        >
          <Icon name="alert" className="mt-[3px]" />
          <p className="type-small font-medium">{error}</p>
        </div>
      ) : null}

      <div className="mt-[var(--space-4)] space-y-[var(--space-3)]">
        <FormField id="admin-email" label="Staff Email" required>
          <TextInput
            id="admin-email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@brownsugarhotel.com"
          />
        </FormField>

        <FormField id="admin-password" label="Password" required>
          <TextInput
            id="admin-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </FormField>
      </div>

      <Button
        type="submit"
        variant="primary"
        disabled={submitting}
        className="mt-[var(--space-4)] w-full"
      >
        <span>{submitting ? "Verifying…" : "Sign In"}</span>
        <Icon name="arrow-right" />
      </Button>
    </form>
  );
}
