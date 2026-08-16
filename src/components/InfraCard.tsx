import Link from "next/link";
import RoleBadge from "@/components/RoleBadge";
import { formatCurrency } from "@/lib/calculations";
import type { InfraWithMeta } from "@/lib/types";

export default function InfraCard({ infra }: { infra: InfraWithMeta }) {
  return (
    <Link
      href={`/infra/${infra.id}`}
      className="block border-b border-[var(--border)] py-4 transition hover:bg-[var(--surface-hover)]/60"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-base font-semibold text-[var(--foreground)]">
              {infra.name}
            </h3>
            {infra.role ? <RoleBadge role={infra.role} /> : null}
          </div>
          <p className="line-clamp-2 text-sm text-[var(--muted)]">
            {infra.purpose || infra.description || "No purpose set"}
          </p>
        </div>
        <div className="text-right text-sm text-[var(--muted)]">
          <div className="font-medium text-[var(--foreground)]">
            {formatCurrency(infra.total_cost)}
          </div>
          <div>
            {infra.zone_count ?? 0} zones · {infra.task_count ?? 0} tasks
          </div>
        </div>
      </div>
    </Link>
  );
}
