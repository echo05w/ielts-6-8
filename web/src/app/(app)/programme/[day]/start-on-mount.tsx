"use client";

import { useEffect } from "react";
import { startActivity } from "./actions";

/** Records that an activity was opened (status in_progress). Opening never completes it. */
export function StartOnMount({ day, activity }: { day: number; activity: string }) {
  useEffect(() => {
    // Best effort: if the network is down, the page still works and the next visit records it.
    startActivity(day, activity).catch(() => {});
  }, [day, activity]);
  return null;
}
