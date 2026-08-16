import StatusBadge from "@/components/StatusBadge";
import type { Task, TaskStatus } from "@/lib/types";

type Props = {
  task: Task & { assignee?: { full_name?: string | null; email?: string | null } | null };
  canEdit?: boolean;
  onStatusChange?: (status: TaskStatus) => void;
  onDelete?: () => void;
};

const nextStatuses: TaskStatus[] = ["pending", "in-progress", "completed"];

export default function TaskCard({
  task,
  canEdit,
  onStatusChange,
  onDelete,
}: Props) {
  const assigneeName =
    task.assignee?.full_name || task.assignee?.email || "Unassigned";

  return (
    <div className="space-y-2 border-b border-[var(--border)] py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="font-semibold text-[var(--foreground)]">
              {task.title}
            </h4>
            <StatusBadge status={task.status} />
          </div>
          <p className="text-sm text-[var(--muted)]">
            {task.description || "No description"}
          </p>
          <p className="text-xs text-[var(--muted)]">Assigned to {assigneeName}</p>
        </div>
        {canEdit && onDelete ? (
          <button
            type="button"
            onClick={onDelete}
            className="text-sm text-red-600 hover:underline"
          >
            Delete
          </button>
        ) : null}
      </div>
      {canEdit && onStatusChange ? (
        <div className="flex flex-wrap gap-2">
          {nextStatuses.map((status) => (
            <button
              key={status}
              type="button"
              disabled={task.status === status}
              onClick={() => onStatusChange(status)}
              className="rounded border border-[var(--border)] px-2 py-1 text-xs capitalize text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-default disabled:opacity-40"
            >
              {status}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
