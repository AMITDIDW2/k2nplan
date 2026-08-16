import type { Role } from "@/lib/types";

const styles: Record<Role, string> = {
  viewer: "bg-slate-100 text-slate-700",
  editor: "bg-sky-100 text-sky-800",
  admin: "bg-emerald-100 text-emerald-800",
};

export default function RoleBadge({ role }: { role: Role }) {
  return (
    <span
      className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium capitalize ${styles[role]}`}
    >
      {role}
    </span>
  );
}
