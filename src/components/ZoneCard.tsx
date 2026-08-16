import Link from "next/link";
import { formatArea, formatCurrency } from "@/lib/calculations";
import type { ZoneWithTotals } from "@/lib/types";

type Props = {
  zone: ZoneWithTotals;
  infraId: string;
  onDelete?: () => void;
  canEdit?: boolean;
};

export default function ZoneCard({ zone, infraId, onDelete, canEdit }: Props) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] py-4">
      <div className="min-w-0 space-y-1">
        <Link
          href={`/infra/${infraId}/zones/${zone.id}`}
          className="text-base font-semibold text-[var(--foreground)] hover:text-[var(--accent)]"
        >
          {zone.zone_name}
        </Link>
        <p className="line-clamp-2 text-sm text-[var(--muted)]">
          {zone.purpose || zone.description || "No description"}
        </p>
        <p className="text-xs text-[var(--muted)]">
          {zone.subitem_count} sub-items · Height {Number(zone.height ?? 0)} m
        </p>
      </div>
      <div className="flex items-start gap-4">
        <div className="text-right text-sm">
          <div className="font-medium text-[var(--foreground)]">
            {formatCurrency(zone.total_cost)}
          </div>
          <div className="text-[var(--muted)]">
            {formatArea(zone.total_area)}
          </div>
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
    </div>
  );
}
