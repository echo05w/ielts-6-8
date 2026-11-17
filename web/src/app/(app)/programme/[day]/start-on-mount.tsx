"use client";

import { useEffect } from "react";
import { startActivity } from "./actions";

/** Records that an activity was opened (status in_progress). Opening never completes it. */
export function StartOnMount({ day, activity }: { day: number; activity: string }) {
  useEffect(() => {
    void startActivity(day, activity);
  }, [day, activity]);
  return null;
}
