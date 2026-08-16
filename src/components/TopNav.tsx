"use client";

import { usePathname } from "next/navigation";

function titleFromPath(pathname: string): string {
  if (pathname.startsWith("/tasks")) return "Task Manager";
  if (pathname.startsWith("/access")) return "Access Control";
  if (pathname.includes("/zones/")) return "Zone Detail";
  if (pathname.startsWith("/infra/")) return "Infrastructure";
  if (pathname.startsWith("/dashboard")) return "Dashboard";
  return "K2N Plan";
}

export default function TopNav({
  email,
}: {
  email?: string | null;
}) {
  const pathname = usePathname();
  const title = titleFromPath(pathname);
  const initials = (email?.[0] ?? "U").toUpperCase();

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-6">
      <h1 className="text-base font-medium text-[var(--foreground)]">{title}</h1>
      <div className="flex items-center gap-3">
        {email ? (
          <span className="hidden text-sm text-[var(--muted)] sm:inline">
            {email}
          </span>
        ) : null}
        <div
          className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-semibold text-white"
          aria-hidden
        >
          {initials}
        </div>
      </div>
    </header>
  );
}
