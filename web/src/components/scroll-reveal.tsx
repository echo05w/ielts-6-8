"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Fades elements in as they scroll into view: every `.reveal`, plus every card inside the signed-in app.
 * Elements that are already on screen show at once, and nothing is armed without IntersectionObserver or
 * with reduced motion, so content can never end up hidden. Runs again on every page change.
 */
export function ScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    const items = Array.from(document.querySelectorAll<HTMLElement>(".reveal, .app-content .card"));
    if (items.length === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            (e.target as HTMLElement).setAttribute("data-in", "");
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    for (const el of items) {
      if (el.hasAttribute("data-armed")) continue;
      const r = el.getBoundingClientRect();
      el.setAttribute("data-armed", "");
      if (r.top < window.innerHeight * 0.92) requestAnimationFrame(() => el.setAttribute("data-in", ""));
      else io.observe(el);
    }
    return () => io.disconnect();
  }, [pathname]);

  return null;
}
