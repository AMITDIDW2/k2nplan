"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import AddButton from "@/components/AddButton";
import ModalForm from "@/components/ModalForm";
import RoleBadge from "@/components/RoleBadge";
import TaskCard from "@/components/TaskCard";
import ZoneCard from "@/components/ZoneCard";
import { Field, inputClassName, textareaClassName } from "@/components/FormField";
import AccessPanel from "@/components/AccessPanel";
import { formatArea, formatCurrency } from "@/lib/calculations";
import { apiFetch } from "@/lib/fetcher";
import {
  canEdit,
  isAdmin,
  type Infra,
  type InfraAccessWithProfile,
  type Role,
  type Task,
  type TaskStatus,
  type ZoneWithTotals,
} from "@/lib/types";

type InfraDetail = Infra & {
  role: Role | null;
  total_cost: number;
  zones: ZoneWithTotals[];
  tasks: Task[];
  access: InfraAccessWithProfile[];
};

type Tab = "summary" | "zones" | "tasks" | "access";

export default function InfraDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("summary");
  const [data, setData] = useState<InfraDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [zoneOpen, setZoneOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [zoneForm, setZoneForm] = useState({
    zone_name: "",
    purpose: "",
    description: "",
    height: "",
  });
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    status: "pending" as TaskStatus,
    assigned_to: "",
  });
  const [editForm, setEditForm] = useState({
    name: "",
    purpose: "",
    description: "",
    site_area: "",
    height: "",
    construction_instruction: "",
    investment_allocation: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const detail = await apiFetch<InfraDetail>(`/api/infra/${params.id}`);
      setData(detail);
      setEditForm({
        name: detail.name,
        purpose: detail.purpose ?? "",
        description: detail.description ?? "",
        site_area: String(detail.site_area ?? ""),
        height: String(detail.height ?? ""),
        construction_instruction: detail.construction_instruction ?? "",
        investment_allocation: String(detail.investment_allocation ?? ""),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const editable = canEdit(data?.role);
  const admin = isAdmin(data?.role);

  async function createZone(event: FormEvent) {
    event.preventDefault();
    try {
      await apiFetch("/api/zones", {
        method: "POST",
        body: JSON.stringify({
          infra_id: params.id,
          zone_name: zoneForm.zone_name,
          purpose: zoneForm.purpose || null,
          description: zoneForm.description || null,
          height: Number(zoneForm.height || 0),
        }),
      });
      setZoneOpen(false);
      setZoneForm({ zone_name: "", purpose: "", description: "", height: "" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create zone");
    }
  }

  async function createTask(event: FormEvent) {
    event.preventDefault();
    try {
      await apiFetch("/api/tasks", {
        method: "POST",
        body: JSON.stringify({
          infra_id: params.id,
          title: taskForm.title,
          description: taskForm.description || null,
          status: taskForm.status,
          assigned_to: taskForm.assigned_to || null,
        }),
      });
      setTaskOpen(false);
      setTaskForm({
        title: "",
        description: "",
        status: "pending",
        assigned_to: "",
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create task");
    }
  }

  async function saveInfra(event: FormEvent) {
    event.preventDefault();
    try {
      await apiFetch(`/api/infra/${params.id}`, {
        method: "PUT",
        body: JSON.stringify({
          name: editForm.name,
          purpose: editForm.purpose || null,
          description: editForm.description || null,
          site_area: Number(editForm.site_area || 0),
          height: Number(editForm.height || 0),
          construction_instruction: editForm.construction_instruction || null,
          investment_allocation: Number(editForm.investment_allocation || 0),
        }),
      });
      setEditOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update");
    }
  }

  async function deleteInfra() {
    if (!confirm("Delete this infrastructure and all related data?")) return;
    try {
      await apiFetch(`/api/infra/${params.id}`, { method: "DELETE" });
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete");
    }
  }

  if (loading) {
    return <p className="text-sm text-[var(--muted)]">Loading…</p>;
  }

  if (!data) {
    return (
      <p className="text-sm text-red-600">{error || "Infrastructure not found"}</p>
    );
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "summary", label: "Summary" },
    { id: "zones", label: "Zones" },
    { id: "tasks", label: "Tasks" },
    { id: "access", label: "Access Control" },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <Link
            href="/dashboard"
            className="text-sm text-[var(--muted)] hover:text-[var(--accent)]"
          >
            ← Dashboard
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-semibold tracking-tight">{data.name}</h2>
            {data.role ? <RoleBadge role={data.role} /> : null}
          </div>
          <p className="text-sm text-[var(--muted)]">
            {data.purpose || "No purpose set"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {admin ? (
            <>
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={deleteInfra}
                className="rounded-md border border-red-200 px-3 py-2 text-sm text-red-600"
              >
                Delete
              </button>
            </>
          ) : null}
        </div>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="flex flex-wrap gap-2 border-b border-[var(--border)] pb-2">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-md px-3 py-1.5 text-sm ${
              tab === item.id
                ? "bg-[var(--accent-muted)] font-medium text-[var(--accent)]"
                : "text-[var(--muted)] hover:bg-[var(--surface-hover)]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "summary" ? (
        <section className="grid gap-4 rounded-lg border border-[var(--border)] bg-white p-5 sm:grid-cols-2">
          <SummaryItem label="Total cost" value={formatCurrency(data.total_cost)} />
          <SummaryItem
            label="Site area"
            value={formatArea(data.site_area)}
          />
          <SummaryItem label="Height" value={`${Number(data.height ?? 0)} m`} />
          <SummaryItem
            label="Investment allocation"
            value={formatCurrency(data.investment_allocation)}
          />
          <div className="sm:col-span-2">
            <SummaryItem
              label="Description"
              value={data.description || "—"}
            />
          </div>
          <div className="sm:col-span-2">
            <SummaryItem
              label="Construction instruction"
              value={data.construction_instruction || "—"}
            />
          </div>
        </section>
      ) : null}

      {tab === "zones" ? (
        <section className="space-y-4">
          <div className="flex justify-end">
            {editable ? (
              <AddButton label="Add Zone" onClick={() => setZoneOpen(true)} />
            ) : null}
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-white px-5">
            {data.zones.length === 0 ? (
              <p className="py-8 text-sm text-[var(--muted)]">No zones yet.</p>
            ) : (
              data.zones.map((zone) => (
                <ZoneCard
                  key={zone.id}
                  zone={zone}
                  infraId={data.id}
                  canEdit={editable}
                  onDelete={async () => {
                    if (!confirm("Delete this zone?")) return;
                    await apiFetch(`/api/zones/${zone.id}`, {
                      method: "DELETE",
                    });
                    await load();
                  }}
                />
              ))
            )}
          </div>
        </section>
      ) : null}

      {tab === "tasks" ? (
        <section className="space-y-4">
          <div className="flex justify-end">
            {editable ? (
              <AddButton label="Add Task" onClick={() => setTaskOpen(true)} />
            ) : null}
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-white px-5">
            {data.tasks.length === 0 ? (
              <p className="py-8 text-sm text-[var(--muted)]">No tasks yet.</p>
            ) : (
              data.tasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  canEdit={editable}
                  onStatusChange={async (status) => {
                    await apiFetch(`/api/tasks/${task.id}`, {
                      method: "PUT",
                      body: JSON.stringify({ status }),
                    });
                    await load();
                  }}
                  onDelete={async () => {
                    if (!confirm("Delete this task?")) return;
                    await apiFetch(`/api/tasks/${task.id}`, {
                      method: "DELETE",
                    });
                    await load();
                  }}
                />
              ))
            )}
          </div>
        </section>
      ) : null}

      {tab === "access" ? (
        <AccessPanel
          infraId={data.id}
          access={data.access}
          canManage={admin}
          onChanged={load}
        />
      ) : null}

      <ModalForm open={zoneOpen} title="Add Zone" onClose={() => setZoneOpen(false)}>
        <form onSubmit={createZone} className="space-y-4">
          <Field label="Zone name">
            <input
              className={inputClassName}
              required
              value={zoneForm.zone_name}
              onChange={(e) =>
                setZoneForm({ ...zoneForm, zone_name: e.target.value })
              }
            />
          </Field>
          <Field label="Purpose">
            <input
              className={inputClassName}
              value={zoneForm.purpose}
              onChange={(e) =>
                setZoneForm({ ...zoneForm, purpose: e.target.value })
              }
            />
          </Field>
          <Field label="Description">
            <textarea
              className={textareaClassName}
              value={zoneForm.description}
              onChange={(e) =>
                setZoneForm({ ...zoneForm, description: e.target.value })
              }
            />
          </Field>
          <Field label="Height (m)">
            <input
              className={inputClassName}
              type="number"
              min="0"
              step="any"
              value={zoneForm.height}
              onChange={(e) =>
                setZoneForm({ ...zoneForm, height: e.target.value })
              }
            />
          </Field>
          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-md bg-[var(--accent)] px-3 py-2 text-sm font-medium text-white"
            >
              Create zone
            </button>
          </div>
        </form>
      </ModalForm>

      <ModalForm open={taskOpen} title="Add Task" onClose={() => setTaskOpen(false)}>
        <form onSubmit={createTask} className="space-y-4">
          <Field label="Title">
            <input
              className={inputClassName}
              required
              value={taskForm.title}
              onChange={(e) =>
                setTaskForm({ ...taskForm, title: e.target.value })
              }
            />
          </Field>
          <Field label="Description">
            <textarea
              className={textareaClassName}
              value={taskForm.description}
              onChange={(e) =>
                setTaskForm({ ...taskForm, description: e.target.value })
              }
            />
          </Field>
          <Field label="Status">
            <select
              className={inputClassName}
              value={taskForm.status}
              onChange={(e) =>
                setTaskForm({
                  ...taskForm,
                  status: e.target.value as TaskStatus,
                })
              }
            >
              <option value="pending">Pending</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </Field>
          <Field label="Assign to user">
            <select
              className={inputClassName}
              value={taskForm.assigned_to}
              onChange={(e) =>
                setTaskForm({ ...taskForm, assigned_to: e.target.value })
              }
            >
              <option value="">Unassigned</option>
              {data.access.map((row) => (
                <option key={row.id} value={row.user_id}>
                  {row.profiles?.full_name ||
                    row.profiles?.email ||
                    row.user_id}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-md bg-[var(--accent)] px-3 py-2 text-sm font-medium text-white"
            >
              Create task
            </button>
          </div>
        </form>
      </ModalForm>

      <ModalForm
        open={editOpen}
        title="Edit Infrastructure"
        onClose={() => setEditOpen(false)}
        wide
      >
        <form onSubmit={saveInfra} className="grid gap-4 sm:grid-cols-2">
          <Field label="Name">
            <input
              className={inputClassName}
              required
              value={editForm.name}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
            />
          </Field>
          <Field label="Purpose">
            <input
              className={inputClassName}
              value={editForm.purpose}
              onChange={(e) =>
                setEditForm({ ...editForm, purpose: e.target.value })
              }
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Description">
              <textarea
                className={textareaClassName}
                value={editForm.description}
                onChange={(e) =>
                  setEditForm({ ...editForm, description: e.target.value })
                }
              />
            </Field>
          </div>
          <Field label="Site area">
            <input
              className={inputClassName}
              type="number"
              value={editForm.site_area}
              onChange={(e) =>
                setEditForm({ ...editForm, site_area: e.target.value })
              }
            />
          </Field>
          <Field label="Height">
            <input
              className={inputClassName}
              type="number"
              value={editForm.height}
              onChange={(e) =>
                setEditForm({ ...editForm, height: e.target.value })
              }
            />
          </Field>
          <Field label="Investment allocation">
            <input
              className={inputClassName}
              type="number"
              value={editForm.investment_allocation}
              onChange={(e) =>
                setEditForm({
                  ...editForm,
                  investment_allocation: e.target.value,
                })
              }
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Construction instruction">
              <textarea
                className={textareaClassName}
                value={editForm.construction_instruction}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    construction_instruction: e.target.value,
                  })
                }
              />
            </Field>
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              className="rounded-md bg-[var(--accent)] px-3 py-2 text-sm font-medium text-white"
            >
              Save changes
            </button>
          </div>
        </form>
      </ModalForm>
    </div>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <div className="text-xs uppercase tracking-wide text-[var(--muted)]">
        {label}
      </div>
      <div className="text-sm text-[var(--foreground)] whitespace-pre-wrap">
        {value}
      </div>
    </div>
  );
}
