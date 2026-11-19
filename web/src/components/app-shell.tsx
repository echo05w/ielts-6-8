"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MOBILE_NAV, NAV_GROUPS, type NavItem } from "@/lib/nav";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

export function AppShell({
  children,
  displayName,
  signOut,
}: {
  children: React.ReactNode;
  displayName: string;
  signOut: React.ReactNode;
}) {
  const pathname = usePathname();
  // The sheet remembers the page it was opened on, so navigating closes it.
  const [moreOpenOn, setMoreOpenOn] = useState<string | null>(null);
  const moreOpen = moreOpenOn === pathname;
  const setMoreOpen = (open: boolean) => setMoreOpenOn(open ? pathname : null);
  // Highlight "More" when the current page is not one of the bottom-bar items.
  const moreActive = !MOBILE_NAV.some((item) => isActive(pathname, item.href));

  // Close on Escape.
  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMoreOpenOn(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moreOpen]);

  return (
    <div className="min-h-dvh md:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[var(--border)] bg-[var(--bg-elevated)]/70 px-4 py-6 md:flex md:flex-col">
        <Link href="/dashboard" className="px-2">
          <span className="text-lg font-semibold tracking-tight">IELTS 6 → 8</span>
        </Link>
        <nav className="mt-8 flex flex-1 flex-col gap-6" aria-label="Main">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="eyebrow px-3 pb-2">{group.title}</p>
              <ul className="flex flex-col gap-1">
                {group.items.map((item) => (
                  <li key={item.href}>
                    <NavLink item={item} active={isActive(pathname, item.href)} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="border-t border-[var(--border)] pt-4">
          <p className="truncate px-3 text-sm text-[var(--text-muted)]">{displayName}</p>
          <div className="mt-2">{signOut}</div>
        </div>
      </aside>

      {/* Content */}
      <main className="min-w-0 flex-1 px-4 pb-28 pt-6 md:px-10 md:pb-16 md:pt-10">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--bg-elevated)]/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur md:hidden"
      >
        <ul className="grid grid-cols-6 gap-1">
          {MOBILE_NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-12 flex-col items-center justify-center rounded-xl text-[11px] font-medium ${
                    active ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
                  }`}
                >
                  {item.label}
                  {item.availableIn ? <span className="text-[9px] text-[var(--text-faint)]">soon</span> : null}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-expanded={moreOpen}
              aria-controls="mobile-more"
              className={`flex min-h-12 w-full flex-col items-center justify-center rounded-xl text-[11px] font-medium ${
                moreActive ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
              }`}
            >
              More
            </button>
          </li>
        </ul>
      </nav>

      {/* Mobile "More" sheet: every section, so nothing is desktop-only */}
      {moreOpen ? (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="All sections" id="mobile-more">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-black/50"
            onClick={() => setMoreOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-3xl border-t border-[var(--border)] bg-[var(--bg-elevated)] px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
            <div className="flex items-center justify-between">
              <p className="truncate text-sm text-[var(--text-muted)]">{displayName}</p>
              <button type="button" onClick={() => setMoreOpen(false)} className="btn-ghost text-sm">
                Close
              </button>
            </div>
            <nav className="mt-4 flex flex-col gap-5" aria-label="All sections">
              {NAV_GROUPS.map((group) => (
                <div key={group.title}>
                  <p className="eyebrow px-3 pb-2">{group.title}</p>
                  <ul className="grid grid-cols-2 gap-1">
                    {group.items.map((item) => (
                      <li key={item.href}>
                        <NavLink item={item} active={isActive(pathname, item.href)} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
            <div className="mt-5 border-t border-[var(--border)] pt-4">{signOut}</div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm transition-colors ${
        active
          ? "bg-[var(--accent-soft)] text-[var(--text)]"
          : "text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text)]"
      }`}
    >
      <span>{item.label}</span>
      {item.availableIn ? (
        <span className="rounded-md border border-[var(--border)] px-1.5 py-0.5 text-[10px] text-[var(--text-faint)]">
          {item.availableIn}
        </span>
      ) : null}
    </Link>
  );
}
