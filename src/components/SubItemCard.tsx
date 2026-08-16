import { formatArea, formatCurrency } from "@/lib/calculations";
import type { ZoneSubitem } from "@/lib/types";

type Props = {
  item: ZoneSubitem;
  canEdit?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
};

export default function SubItemCard({
  item,
  canEdit,
  onEdit,
  onDelete,
}: Props) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] py-3">
      <div className="min-w-0 space-y-1">
        <h4 className="font-medium text-[var(--foreground)]">
          {item.subitem_name}
        </h4>
        <p className="text-sm text-[var(--muted)]">
          {item.purpose || item.description || "No description"}
        </p>
      </div>
      <div className="flex items-start gap-4">
        <div className="text-right text-sm">
          <div className="font-medium">{formatCurrency(item.cost)}</div>
          <div className="text-[var(--muted)]">
            {formatArea(item.sub_area)}
          </div>
        </div>
        {canEdit ? (
          <div className="flex gap-2 text-sm">
            {onEdit ? (
              <button
                type="button"
                onClick={onEdit}
                className="text-[var(--accent)] hover:underline"
              >
                Edit
              </button>
            ) : null}
            {onDelete ? (
              <button
                type="button"
                onClick={onDelete}
                className="text-red-600 hover:underline"
              >
                Delete
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
