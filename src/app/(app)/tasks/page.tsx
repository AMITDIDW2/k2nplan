"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import AddButton from "@/components/AddButton";
import ModalForm from "@/components/ModalForm";
import TaskCard from "@/components/TaskCard";
import { Field, inputClassName, textareaClassName } from "@/components/FormField";
import { apiFetch } from "@/lib/fetcher";
import type {
  InfraAccessWithProfile,
  InfraWithMeta,
  TaskStatus,
  TaskWithAssignee,
} from "@/lib/types";

export default function TaskManagerPage() {
  const [infras, setInfras] = useState<InfraWithMeta[]>([]);
  const [tasks, setTasks] = useState<TaskWithAssignee[]>([]);
  const [access, setAccess] = useState<InfraAccessWithProfile[]>([]);
  const [infraId, setInfraId] = useState("");
  const [status, setStatus] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    status: "pending" as TaskStatus,
    assigned_to: "",
    infra_id: "",
  });

  const selectedRole = useMemo(
    () => infras.find((i) => i.id === (infraId || form.infra_id))?.role,
    [infras, infraId, form.infra_id],
  );
  const canCreate =
    selectedRole === "editor" || selectedRole === "admin" || (!infraId && infras.some((i) => i.role === "editor" || i.role === "admin"));

  async function loadInfras() {
    const data = await apiFetch<InfraWithMeta[]>("/api/infra");
    setInfras(data);
    if (!infraId && data[0]) {
      setInfraId(data[0].id);
      setForm((prev) => ({ ...prev, infra_id: data[0].id }));
    }
  }

  async function loadTasks(currentInfraId = infraId) {
    if (!currentInfraId) {
      setTasks([]);
      return;
    }
    const params = new URLSearchParams({ infra_id: currentInfraId });
    if (status) params.set("status", status);
    if (assignedTo) params.set("assigned_to", assignedTo);
    const data = await apiFetch<TaskWithAssignee[]>(`/api/tasks?${params}`);
    setTasks(data);
  }

  async function loadAccess(currentInfraId = infraId) {
    if (!currentInfraId) {
      setAccess([]);
      return;
    }
    const data = await apiFetch<InfraAccessWithProfile[]>(
      `/api/infra_access?infra_id=${currentInfraId}`,
    );
    setAccess(data);
  }

  useEffect(() => {
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        await loadInfras();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load");
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!infraId) return;
    void (async () => {
      try {
        await Promise.all([loadTasks(infraId), loadAccess(infraId)]);
        setForm((prev) => ({ ...prev, infra_id: infraId }));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load tasks");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [infraId, status, assignedTo]);

  async function createTask(event: FormEvent) {
    event.preventDefault();
    try {
      await apiFetch("/api/tasks", {
        method: "POST",
        body: JSON.stringify({
          infra_id: form.infra_id,
          title: form.title,
          description: form.description || null,
          status: form.status,
          assigned_to: form.assigned_to || null,
        }),
      });
      setOpen(false);
      setForm({
        title: "",
        description: "",
        status: "pending",
        assigned_to: "",
        infra_id: infraId,
      });
      await loadTasks(infraId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create task");
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Task Manager</h2>
          <p className="text-sm text-[var(--muted)]">
            Filter and update tasks across infrastructure
          </p>
        </div>
        {canCreate ? (
          <AddButton label="Create task" onClick={() => setOpen(true)} />
        ) : null}
      </div>

      <div className="grid gap-3 rounded-lg border border-[var(--border)] bg-white p-4 sm:grid-cols-3">
        <Field label="Infrastructure">
          <select
            className={inputClassName}
            value={infraId}
            onChange={(e) => setInfraId(e.target.value)}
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
        <Field label="Status">
          <select
            className={inputClassName}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All</option>
            <option value="pending">Pending</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        </Field>
        <Field label="Assigned to">
          <select
            className={inputClassName}
            value={assignedTo}
            onChange={(e) => setAssignedTo(e.target.value)}
          >
            <option value="">Anyone</option>
            {access.map((row) => (
              <option key={row.id} value={row.user_id}>
                {row.profiles?.full_name || row.profiles?.email || row.user_id}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <section className="rounded-lg border border-[var(--border)] bg-white px-5">
        {loading ? (
          <p className="py-8 text-sm text-[var(--muted)]">Loading…</p>
        ) : tasks.length === 0 ? (
          <p className="py-8 text-sm text-[var(--muted)]">No tasks found.</p>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              canEdit={
                infras.find((i) => i.id === task.infra_id)?.role === "editor" ||
                infras.find((i) => i.id === task.infra_id)?.role === "admin"
              }
              onStatusChange={async (next) => {
                await apiFetch(`/api/tasks/${task.id}`, {
                  method: "PUT",
                  body: JSON.stringify({ status: next }),
                });
                await loadTasks(infraId);
              }}
              onDelete={async () => {
                if (!confirm("Delete this task?")) return;
                await apiFetch(`/api/tasks/${task.id}`, { method: "DELETE" });
                await loadTasks(infraId);
              }}
            />
          ))
        )}
      </section>

      <ModalForm open={open} title="Create task" onClose={() => setOpen(false)}>
        <form onSubmit={createTask} className="space-y-4">
          <Field label="Infrastructure">
            <select
              className={inputClassName}
              required
              value={form.infra_id}
              onChange={async (e) => {
                const id = e.target.value;
                setForm({ ...form, infra_id: id, assigned_to: "" });
                const rows = await apiFetch<InfraAccessWithProfile[]>(
                  `/api/infra_access?infra_id=${id}`,
                );
                setAccess(rows);
              }}
            >
              {infras
                .filter((i) => i.role === "editor" || i.role === "admin")
                .map((infra) => (
                  <option key={infra.id} value={infra.id}>
                    {infra.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Title">
            <input
              className={inputClassName}
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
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
          <Field label="Status">
            <select
              className={inputClassName}
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as TaskStatus })
              }
            >
              <option value="pending">Pending</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </Field>
          <Field label="Assign to">
            <select
              className={inputClassName}
              value={form.assigned_to}
              onChange={(e) =>
                setForm({ ...form, assigned_to: e.target.value })
              }
            >
              <option value="">Unassigned</option>
              {access.map((row) => (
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
    </div>
  );
}
