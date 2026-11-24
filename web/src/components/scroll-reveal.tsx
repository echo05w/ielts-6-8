"use client";

import { useEffect } from "react";

/**
 * Arms every `.reveal` element and fades it in when it scrolls into view.
 * Without JavaScript (or with reduced motion) nothing is armed, so all content stays visible.
 */
export function ScrollReveal() {
  useEffect(() => {
    const items = Array.from(document.querySelectorAll<HTMLElement>(".reveal"));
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
      { threshold: 0.18, rootMargin: "0px 0px -8% 0px" },
    );
    for (const el of items) {
      // Anything already on screen when we arm it shows at once, so the first view is never blank.
      const r = el.getBoundingClientRect();
      el.setAttribute("data-armed", "");
      if (r.top < window.innerHeight * 0.9) requestAnimationFrame(() => el.setAttribute("data-in", ""));
      else io.observe(el);
    }
    return () => io.disconnect();
  }, []);
  return null;
}
