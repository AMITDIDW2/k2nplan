"use client";

import { useEffect, useState } from "react";
import AccessPanel from "@/components/AccessPanel";
import { Field, inputClassName } from "@/components/FormField";
import { apiFetch } from "@/lib/fetcher";
import {
  isAdmin,
  type InfraAccessWithProfile,
  type InfraWithMeta,
} from "@/lib/types";

export default function AccessControlPage() {
  const [infras, setInfras] = useState<InfraWithMeta[]>([]);
  const [infraId, setInfraId] = useState("");
  const [access, setAccess] = useState<InfraAccessWithProfile[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const selected = infras.find((i) => i.id === infraId);

  async function loadAccess(id: string) {
    const rows = await apiFetch<InfraAccessWithProfile[]>(
      `/api/infra_access?infra_id=${id}`,
    );
    setAccess(rows);
  }

  useEffect(() => {
    void (async () => {
      try {
        const data = await apiFetch<InfraWithMeta[]>("/api/infra");
        setInfras(data);
        if (data[0]) {
          setInfraId(data[0].id);
          await loadAccess(data[0].id);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Access Control</h2>
        <p className="text-sm text-[var(--muted)]">
          Invite users and assign viewer, editor, or admin roles
        </p>
      </div>

      <Field label="Infrastructure">
        <select
          className={inputClassName}
          value={infraId}
          onChange={async (e) => {
            const id = e.target.value;
            setInfraId(id);
            setError(null);
            try {
              await loadAccess(id);
            } catch (err) {
              setError(err instanceof Error ? err.message : "Failed to load");
            }
          }}
        >
          {infras.length === 0 ? (
            <option value="">No infrastructure</option>
          ) : null}
          {infras.map((infra) => (
            <option key={infra.id} value={infra.id}>
              {infra.name}
            </option>
          ))}
        </select>
      </Field>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {loading ? (
        <p className="text-sm text-[var(--muted)]">Loading…</p>
      ) : infraId ? (
        <AccessPanel
          infraId={infraId}
          access={access}
          canManage={isAdmin(selected?.role)}
          onChanged={() => loadAccess(infraId)}
        />
      ) : (
        <p className="text-sm text-[var(--muted)]">
          Create infrastructure first to manage access.
        </p>
      )}
    </div>
  );
}
