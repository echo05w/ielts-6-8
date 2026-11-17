import { connection } from "next/server";

/**
 * Marks its subtree as request-time rendered. Every page in this app is per-user,
 * so nothing is prerendered statically. Wrap in <Suspense> at the call site.
 */
export async function RequestTime({ children }: { children: React.ReactNode }) {
  await connection();
  return children;
}
