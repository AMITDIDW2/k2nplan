"use client";

import { usePathname } from "next/navigation";

const titles: Record<string, string> = {
  "/": "Home",
  "/dashboard": "Dashboard",
  "/projects": "Projects",
  "/settings": "Settings",
};

export default function TopNav() {
  const pathname = usePathname();
  const title = titles[pathname] ?? "K2N Plan";

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-6">
      <h1 className="text-base font-medium text-[var(--foreground)]">{title}</h1>
      <div className="flex items-center gap-4">
        <input
          type="search"
          placeholder="Search…"
          aria-label="Search"
          className="hidden w-56 rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] outline-none focus:border-[var(--accent)] sm:block"
        />
        <button
          type="button"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-semibold text-white"
          aria-label="User menu"
        >
          KP
        </button>
      </div>
    </header>
  );
}
