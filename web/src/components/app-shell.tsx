"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MOBILE_NAV, NAV_GROUPS, type NavItem } from "@/lib/nav";
import { Icon, type IconName } from "@/components/icons";
import { BobChat } from "@/components/bob-chat";
import { ScrollReveal } from "@/components/scroll-reveal";
import { BobPet } from "@/components/bob-pet";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar } from "@/components/avatar";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

const ROUNDEL = "radial-gradient(circle, #1c3d8f 0 26%, #f3efe6 26% 46%, #c8102e 46% 100%)";
const TAB_ICONS: Record<string, IconName> = {
  "/dashboard": "home",
  "/programme": "route",
  "/writing": "pen",
  "/friends": "users",
  "/profile": "user",
};

export function AppShell({
  children,
  displayName,
  avatar = null,
  signOut,
}: {
  children: React.ReactNode;
  displayName: string;
  avatar?: string | null;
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
        <Link href="/dashboard" className="flex items-center gap-2.5 px-2">
          <span aria-hidden className="h-7 w-7 rounded-full" style={{ background: ROUNDEL }} />
          <span className="display text-xl font-bold tracking-tight">
            IELTS <span className="text-[var(--accent)]">6 → 8</span>
          </span>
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
          <div className="flex items-center justify-between gap-2 px-3">
            <Link href="/profile" className="flex min-w-0 items-center gap-2">
              <Avatar value={avatar} name={displayName} size={32} />
              <span className="truncate text-sm text-[var(--text-muted)]">{displayName}</span>
            </Link>
            <ThemeToggle />
          </div>
          <div className="mt-2">{signOut}</div>
        </div>
      </aside>

      {/* Content */}
      <main className="min-w-0 flex-1 px-4 pb-32 pt-0 md:px-10 md:pb-16 md:pt-10">
        {/* Mobile top bar: brand and who is signed in */}
        <div className="sticky top-0 z-30 -mx-4 mb-5 flex items-center justify-between border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--bg)_85%,transparent)] px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur md:hidden">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <span aria-hidden className="h-6 w-6 rounded-full" style={{ background: ROUNDEL }} />
            <span className="display text-lg font-bold tracking-tight">
              IELTS <span className="text-[var(--accent)]">6 → 8</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/profile" aria-label="Profile">
              <Avatar value={avatar} name={displayName} size={36} />
            </Link>
          </div>
        </div>
        <div className="app-content mx-auto max-w-5xl">{children}</div>
      </main>

      <ScrollReveal />
      <BobPet />
      <BobChat />

      {/* Mobile bottom navigation: floating pill */}
      <nav
        aria-label="Main"
        className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 rounded-full border border-[var(--border-strong)] bg-[color-mix(in_srgb,var(--bg-elevated)_88%,transparent)] px-2 py-1.5 shadow-[0_18px_40px_-16px_rgba(0,0,0,0.7)] backdrop-blur-xl md:hidden"
      >
        <ul className="grid grid-cols-6 gap-0.5">
          {MOBILE_NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-medium transition-colors ${
                    active ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "text-[var(--text-muted)]"
                  }`}
                >
                  <Icon name={TAB_ICONS[item.href] ?? "grid"} className="h-5 w-5" />
                  {item.label}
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
              className={`flex min-h-12 w-full flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-medium transition-colors ${
                moreActive ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "text-[var(--text-muted)]"
              }`}
            >
              <Icon name="grid" className="h-5 w-5" />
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
          <div className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-[28px] border-t border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border-strong)]" aria-hidden />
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
      className={`flex min-h-11 items-center justify-between rounded-xl px-3 py-2 text-sm transition-colors ${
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
