import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NAV_GROUPS } from "@/lib/nav";

export const metadata: Metadata = { title: "Coming soon" };

/**
 * Placeholder for sections not built yet. It does not pretend to work:
 * it states the milestone in which the feature is scheduled.
 */
export default async function ComingSoonPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const item = NAV_GROUPS.flatMap((g) => g.items).find((i) => i.href === `/${section}`);
  if (!item || !item.availableIn) notFound();

  return (
    <section className="card p-8">
      <p className="eyebrow">{item.availableIn}</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">{item.label}</h1>
      <p className="mt-4 max-w-xl text-[var(--text-muted)]">
        This section is not built yet. It is scheduled for {item.availableIn} in PROJECT_STATUS.md. Nothing here
        is saved or scored until the feature exists.
      </p>
    </section>
  );
}
