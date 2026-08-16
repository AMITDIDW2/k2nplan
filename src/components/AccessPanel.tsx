"use client";

import { FormEvent, useState } from "react";
import RoleBadge from "@/components/RoleBadge";
import { Field, inputClassName } from "@/components/FormField";
import { apiFetch } from "@/lib/fetcher";
import type { InfraAccessWithProfile, Role } from "@/lib/types";

type Props = {
  infraId: string;
  access: InfraAccessWithProfile[];
  canManage: boolean;
  onChanged: () => Promise<void> | void;
};

export default function AccessPanel({
  infraId,
  access,
  canManage,
  onChanged,
}: Props) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("viewer");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function invite(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await apiFetch("/api/infra_access", {
        method: "POST",
        body: JSON.stringify({
          infra_id: infraId,
          email,
          role,
        }),
      });
      setEmail("");
      setRole("viewer");
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to invite");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-4">
      {canManage ? (
        <form
          onSubmit={invite}
          className="grid gap-3 rounded-lg border border-[var(--border)] bg-white p-4 sm:grid-cols-[1fr_160px_auto]"
        >
          <Field label="Invite by email">
            <input
              className={inputClassName}
              type="email"
              required
              placeholder="user@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="Role">
            <select
              className={inputClassName}
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
            >
              <option value="viewer">Viewer</option>
              <option value="editor">Editor</option>
              <option value="admin">Admin</option>
            </select>
          </Field>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span aria-hidden>+</span>
              {saving ? "Adding…" : "Add user"}
            </button>
          </div>
        </form>
      ) : (
        <p className="text-sm text-[var(--muted)]">
          Only admins can manage access.
        </p>
      )}

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="rounded-lg border border-[var(--border)] bg-white px-5">
        {access.length === 0 ? (
          <p className="py-8 text-sm text-[var(--muted)]">No users yet.</p>
        ) : (
          access.map((row) => (
            <div
              key={row.id}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] py-4"
            >
              <div>
                <div className="font-medium">
                  {row.profiles?.full_name || "User"}
                </div>
                <div className="text-sm text-[var(--muted)]">
                  {row.profiles?.email || row.user_id}
                </div>
              </div>
              <div className="flex items-center gap-3">
                {canManage ? (
                  <select
                    className={inputClassName}
                    value={row.role}
                    onChange={async (e) => {
                      await apiFetch(`/api/infra_access/${row.id}`, {
                        method: "PUT",
                        body: JSON.stringify({ role: e.target.value }),
                      });
                      await onChanged();
                    }}
                  >
                    <option value="viewer">Viewer</option>
                    <option value="editor">Editor</option>
                    <option value="admin">Admin</option>
                  </select>
                ) : (
                  <RoleBadge role={row.role} />
                )}
                {canManage ? (
                  <button
                    type="button"
                    className="text-sm text-red-600 hover:underline"
                    onClick={async () => {
                      if (!confirm("Remove this user's access?")) return;
                      await apiFetch(`/api/infra_access/${row.id}`, {
                        method: "DELETE",
                      });
                      await onChanged();
                    }}
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
