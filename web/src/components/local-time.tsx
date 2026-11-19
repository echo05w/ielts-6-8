"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * Shows a timestamp in the viewer's own time zone and locale.
 *
 * Server rendering would format in the server's zone (UTC on Vercel): a message sent at 09:43 in Tashkent showed
 * as 04:43. The server pass prints a neutral UTC date; the browser replaces it with local time after hydration.
 */
export function LocalTime({ iso, mode = "datetime" }: { iso: string; mode?: "date" | "datetime" }) {
  const isClient = useSyncExternalStore(subscribe, () => true, () => false);
  const d = new Date(iso);
  const valid = !Number.isNaN(d.getTime());

  let text: string;
  if (!valid) text = "";
  else if (!isClient) text = iso.slice(0, 10);
  else if (mode === "date") text = d.toLocaleDateString();
  else text = d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

  return (
    <time dateTime={valid ? d.toISOString() : undefined} suppressHydrationWarning>
      {text}
    </time>
  );
}
