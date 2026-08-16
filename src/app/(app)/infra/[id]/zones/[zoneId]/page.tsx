"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import AddButton from "@/components/AddButton";
import ModalForm from "@/components/ModalForm";
import SubItemCard from "@/components/SubItemCard";
import { Field, inputClassName, textareaClassName } from "@/components/FormField";
import { formatArea, formatCurrency, sumSubitemArea, sumSubitemCost } from "@/lib/calculations";
import { apiFetch } from "@/lib/fetcher";
import { canEdit, type Role, type Zone, type ZoneSubitem } from "@/lib/types";

type ZonePayload = Zone & {
  role?: Role | null;
};

const emptyItem = {
  subitem_name: "",
  purpose: "",
  description: "",
  sub_area: "",
  cost: "",
};

export default function ZoneDetailPage() {
  const params = useParams<{ id: string; zoneId: string }>();
  const [zone, setZone] = useState<ZonePayload | null>(null);
  const [items, setItems] = useState<ZoneSubitem[]>([]);
  const [role, setRole] = useState<Role | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ZoneSubitem | null>(null);
  const [form, setForm] = useState(emptyItem);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const infra = await apiFetch<{
        role: Role | null;
        zones: Zone[];
      }>(`/api/infra/${params.id}`);
      const current = infra.zones.find((z) => z.id === params.zoneId) ?? null;
      setZone(current);
      setRole(infra.role);

      const sub = await apiFetch<{
        items: ZoneSubitem[];
      }>(`/api/zone_subitems?zone_id=${params.zoneId}`);
      setItems(sub.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [params.id, params.zoneId]);

  useEffect(() => {
    void load();
  }, [load]);

  const editable = canEdit(role);
  const totalCost = sumSubitemCost(items);
  const totalArea = sumSubitemArea(items);

  async function saveItem(event: FormEvent) {
    event.preventDefault();
    const payload = {
      zone_id: params.zoneId,
      subitem_name: form.subitem_name,
      purpose: form.purpose || null,
      description: form.description || null,
      sub_area: Number(form.sub_area || 0),
      cost: Number(form.cost || 0),
    };

    try {
      if (editing) {
        await apiFetch(`/api/zone_subitems/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch("/api/zone_subitems", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setOpen(false);
      setEditing(null);
      setForm(emptyItem);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save sub-item");
    }
  }

  if (loading) {
    return <p className="text-sm text-[var(--muted)]">Loading…</p>;
  }

  if (!zone) {
    return (
      <p className="text-sm text-red-600">{error || "Zone not found"}</p>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-2">
        <Link
          href={`/infra/${params.id}`}
          className="text-sm text-[var(--muted)] hover:text-[var(--accent)]"
        >
          ← Back to infrastructure
        </Link>
        <h2 className="text-2xl font-semibold tracking-tight">{zone.zone_name}</h2>
        <p className="text-sm text-[var(--muted)]">
          {zone.purpose || zone.description || "No description"}
        </p>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <section className="grid gap-4 rounded-lg border border-[var(--border)] bg-white p-5 sm:grid-cols-3">
        <div>
          <div className="text-xs uppercase tracking-wide text-[var(--muted)]">
            Total cost
          </div>
          <div className="text-lg font-semibold">{formatCurrency(totalCost)}</div>
        </div>
        <div>
          <div className="text-xs uppercase tracking-wide text-[var(--muted)]">
            Total area
          </div>
          <div className="text-lg font-semibold">{formatArea(totalArea)}</div>
        </div>
        <div>
          <div className="text-xs uppercase tracking-wide text-[var(--muted)]">
            Height
          </div>
          <div className="text-lg font-semibold">{Number(zone.height ?? 0)} m</div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Sub-items</h3>
          {editable ? (
            <AddButton
              label="Add sub-item"
              onClick={() => {
                setEditing(null);
                setForm(emptyItem);
                setOpen(true);
              }}
            />
          ) : null}
        </div>
        <div className="rounded-lg border border-[var(--border)] bg-white px-5">
          {items.length === 0 ? (
            <p className="py-8 text-sm text-[var(--muted)]">No sub-items yet.</p>
          ) : (
            items.map((item) => (
              <SubItemCard
                key={item.id}
                item={item}
                canEdit={editable}
                onEdit={() => {
                  setEditing(item);
                  setForm({
                    subitem_name: item.subitem_name,
                    purpose: item.purpose ?? "",
                    description: item.description ?? "",
                    sub_area: String(item.sub_area ?? ""),
                    cost: String(item.cost ?? ""),
                  });
                  setOpen(true);
                }}
                onDelete={async () => {
                  if (!confirm("Delete this sub-item?")) return;
                  await apiFetch(`/api/zone_subitems/${item.id}`, {
                    method: "DELETE",
                  });
                  await load();
                }}
              />
            ))
          )}
        </div>
      </section>

      <ModalForm
        open={open}
        title={editing ? "Edit sub-item" : "Add sub-item"}
        onClose={() => {
          setOpen(false);
          setEditing(null);
        }}
      >
        <form onSubmit={saveItem} className="space-y-4">
          <Field label="Name">
            <input
              className={inputClassName}
              required
              value={form.subitem_name}
              onChange={(e) =>
                setForm({ ...form, subitem_name: e.target.value })
              }
            />
          </Field>
          <Field label="Purpose">
            <input
              className={inputClassName}
              value={form.purpose}
              onChange={(e) => setForm({ ...form, purpose: e.target.value })}
            />
          </Field>
          <Field label="Description">
            <textarea
              className={textareaClassName}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </Field>
          <Field label="Sub area (m²)">
            <input
              className={inputClassName}
              type="number"
              min="0"
              step="any"
              value={form.sub_area}
              onChange={(e) => setForm({ ...form, sub_area: e.target.value })}
            />
          </Field>
          <Field label="Cost">
            <input
              className={inputClassName}
              type="number"
              min="0"
              step="any"
              value={form.cost}
              onChange={(e) => setForm({ ...form, cost: e.target.value })}
            />
          </Field>
          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-md bg-[var(--accent)] px-3 py-2 text-sm font-medium text-white"
            >
              {editing ? "Save" : "Add sub-item"}
            </button>
          </div>
        </form>
      </ModalForm>
    </div>
  );
}
