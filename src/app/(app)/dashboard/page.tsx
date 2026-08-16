"use client";

import { FormEvent, useEffect, useState } from "react";
import AddButton from "@/components/AddButton";
import InfraCard from "@/components/InfraCard";
import ModalForm from "@/components/ModalForm";
import { Field, inputClassName, textareaClassName } from "@/components/FormField";
import { apiFetch } from "@/lib/fetcher";
import type { InfraWithMeta } from "@/lib/types";

const emptyForm = {
  name: "",
  purpose: "",
  description: "",
  site_area: "",
  height: "",
  construction_instruction: "",
  investment_allocation: "",
};

export default function DashboardPage() {
  const [items, setItems] = useState<InfraWithMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<InfraWithMeta[]>("/api/infra");
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await apiFetch("/api/infra", {
        method: "POST",
        body: JSON.stringify({
          name: form.name,
          purpose: form.purpose || null,
          description: form.description || null,
          site_area: Number(form.site_area || 0),
          height: Number(form.height || 0),
          construction_instruction: form.construction_instruction || null,
          investment_allocation: Number(form.investment_allocation || 0),
        }),
      });
      setOpen(false);
      setForm(emptyForm);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Dashboard</h2>
          <p className="text-sm text-[var(--muted)]">
            Infrastructure you can access
          </p>
        </div>
        <AddButton label="Create New Infrastructure" onClick={() => setOpen(true)} />
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <section className="rounded-lg border border-[var(--border)] bg-white px-5">
        {loading ? (
          <p className="py-8 text-sm text-[var(--muted)]">Loading…</p>
        ) : items.length === 0 ? (
          <p className="py-8 text-sm text-[var(--muted)]">
            No infrastructure yet. Create your first project to get started.
          </p>
        ) : (
          items.map((infra) => <InfraCard key={infra.id} infra={infra} />)
        )}
      </section>

      <ModalForm
        open={open}
        title="Create Infrastructure"
        onClose={() => setOpen(false)}
        wide
      >
        <form onSubmit={onCreate} className="grid gap-4 sm:grid-cols-2">
          <Field label="Name">
            <input
              className={inputClassName}
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>
          <Field label="Purpose">
            <input
              className={inputClassName}
              value={form.purpose}
              onChange={(e) => setForm({ ...form, purpose: e.target.value })}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Description">
              <textarea
                className={textareaClassName}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </Field>
          </div>
          <Field label="Site area (m²)">
            <input
              className={inputClassName}
              type="number"
              min="0"
              step="any"
              value={form.site_area}
              onChange={(e) => setForm({ ...form, site_area: e.target.value })}
            />
          </Field>
          <Field label="Height (m)">
            <input
              className={inputClassName}
              type="number"
              min="0"
              step="any"
              value={form.height}
              onChange={(e) => setForm({ ...form, height: e.target.value })}
            />
          </Field>
          <Field label="Investment allocation">
            <input
              className={inputClassName}
              type="number"
              min="0"
              step="any"
              value={form.investment_allocation}
              onChange={(e) =>
                setForm({ ...form, investment_allocation: e.target.value })
              }
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Construction instruction">
              <textarea
                className={textareaClassName}
                value={form.construction_instruction}
                onChange={(e) =>
                  setForm({
                    ...form,
                    construction_instruction: e.target.value,
                  })
                }
              />
            </Field>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-md px-3 py-2 text-sm text-[var(--muted)] hover:bg-[var(--surface-hover)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-[var(--accent)] px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              {saving ? "Creating…" : "Create"}
            </button>
          </div>
        </form>
      </ModalForm>
    </div>
  );
}
