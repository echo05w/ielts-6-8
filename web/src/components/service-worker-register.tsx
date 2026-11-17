"use client";

import { useEffect } from "react";

/** Registers the service worker in production only, so development reloads are not cached. */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Installation is optional; the app works without it.
    });
  }, []);
  return null;
}
