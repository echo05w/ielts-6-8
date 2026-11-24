"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import * as snd from "@/lib/bob-sounds";

const RATIO = 427 / 608; // bob.png width / height
const RETURN_AFTER_MS = 10_000;
const RETURN_MS = 750;

type Rect = { x: number; y: number; w: number; h: number };

/** Where Bob sits on this page: the dashboard's cut-out, or the corner of the page header (read from its CSS). */
function homeRect(): Rect | null {
  const dh = document.querySelector<HTMLElement>(".dayhero .dh-bob");
  if (dh) {
    const r = dh.getBoundingClientRect();
    if (r.width > 0) return { x: r.left, y: r.top, w: r.width, h: r.height };
  }
  const header = document.querySelector<HTMLElement>(".app-content > div > header:first-of-type");
  if (!header) return null;
  const r = header.getBoundingClientRect();
  const cs = getComputedStyle(header, "::after");
  const w = parseFloat(cs.width);
  const h = parseFloat(cs.height);
  const right = parseFloat(cs.right);
  const top = parseFloat(cs.top);
  if (![w, h, right, top].every(Number.isFinite)) return null;
  const imgH = Math.min(h, w / RATIO);
  const imgW = imgH * RATIO;
  return { x: r.right - right - w + (w - imgW) / 2, y: r.top + top + (h - imgH), w: imgW, h: imgH };
}

/**
 * Bob as a toy: pick him up and drag him anywhere on the page. He squeaks when grabbed, whistles as you swoosh
 * him, boings and meows (or says a British phrase) when dropped, and purrs if you hold him still. If nobody
 * touches him for 10 seconds he slides back to his place. Sounds can be switched off in the Bob chat header.
 */
export function BobPet() {
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement | null>(null);
  const hintRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let raf = 0;
    let away = false;
    let held = false;
    let returning = false;
    let pos = { x: -999, y: -999 };
    let size = { w: 110, h: 157 };
    let offset = { dx: 0, dy: 0 };
    let last = { x: 0, y: 0, t: 0 };
    let moved = 0;
    let returnTimer: ReturnType<typeof setTimeout> | null = null;
    let purrTimer: ReturnType<typeof setTimeout> | null = null;
    let purrStop: (() => void) | null = null;

    const clamp = () => {
      pos.x = Math.min(window.innerWidth - size.w * 0.6, Math.max(-size.w * 0.4, pos.x));
      pos.y = Math.min(window.innerHeight - size.h * 0.5, Math.max(-size.h * 0.2, pos.y));
    };

    const tick = () => {
      const home = homeRect();
      if (home) {
        size = { w: home.w, h: home.h };
        document.querySelectorAll(".app-content > div > header:first-of-type, .dayhero").forEach((n) => {
          if (!n.hasAttribute("data-bob-live")) n.setAttribute("data-bob-live", "");
        });
      }
      let visible = true;
      if (!held && !away) {
        if (home) {
          pos = { x: home.x, y: home.y };
          visible = home.y + home.h > 0 && home.y < window.innerHeight;
        } else visible = false;
      } else if (returning && home) {
        pos = { x: home.x, y: home.y };
      }
      el.style.width = `${size.w}px`;
      el.style.height = `${size.h}px`;
      el.style.left = `${pos.x}px`;
      el.style.top = `${pos.y}px`;
      el.style.opacity = visible ? "1" : "0";
      el.style.pointerEvents = visible ? "auto" : "none";
      raf = requestAnimationFrame(tick);
    };

    const stopPurr = () => {
      if (purrTimer) clearTimeout(purrTimer);
      purrTimer = null;
      purrStop?.();
      purrStop = null;
    };

    const hop = () => {
      el.classList.remove("bob-hop");
      void el.offsetWidth; // restart the animation
      el.classList.add("bob-hop");
      setTimeout(() => el.classList.remove("bob-hop"), 560); // so the idle float resumes
    };

    // ---- spelling: drop Bob on any element marked data-bob-word and he spells it out ----
    let overEl: HTMLElement | null = null;
    let stopSpell: (() => void) | null = null;
    let spellBox: HTMLElement | null = null;

    const wordUnder = (): HTMLElement | null => {
      const cx = pos.x + size.w / 2;
      const cy = pos.y + size.h * 0.6;
      for (const n of document.elementsFromPoint(cx, cy)) {
        if (n === el || el.contains(n)) continue;
        const w = (n as HTMLElement).closest?.("[data-bob-word]") as HTMLElement | null;
        if (w) return w;
      }
      return null;
    };

    const setOver = (w: HTMLElement | null) => {
      if (overEl === w) return;
      overEl?.classList.remove("bob-over");
      overEl = w;
      w?.classList.add("bob-over");
    };

    const clearSpell = () => {
      stopSpell?.();
      stopSpell = null;
      spellBox?.remove();
      spellBox = null;
    };

    const spell = (target: HTMLElement) => {
      const word = target.getAttribute("data-bob-word") ?? "";
      const letters = word.replace(/[^a-zA-Z]/g, "");
      if (!letters) return;
      clearSpell();
      const box = document.createElement("div");
      box.className = "bob-spell";
      box.setAttribute("aria-hidden", "true");
      const spans = letters.split("").map((ch) => {
        const s = document.createElement("span");
        s.textContent = ch.toUpperCase();
        box.appendChild(s);
        return s;
      });
      const r = target.getBoundingClientRect();
      box.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - 40 - letters.length * 30))}px`;
      box.style.top = `${r.top > 70 ? r.top - 58 : r.top + 10}px`;
      document.body.appendChild(box);
      spellBox = box;
      stopSpell = snd.spellWord(
        word,
        (i) => spans.forEach((s, k) => {
          s.classList.toggle("on", k <= i);
          s.classList.toggle("now", k === i);
        }),
        () => {
          spans.forEach((s) => s.classList.add("on"));
          spans.forEach((s) => s.classList.remove("now"));
          setTimeout(() => {
            if (spellBox === box) {
              box.remove();
              spellBox = null;
              stopSpell = null;
            }
          }, 1600);
          // Bob goes home 10 seconds after he has finished.
          if (!held && away && !returnTimer) returnTimer = setTimeout(goHome, RETURN_AFTER_MS);
        },
      );
    };

    const goHome = () => {
      returnTimer = null;
      returning = true;
      el.style.transition = `left ${RETURN_MS}ms cubic-bezier(0.3, 1.35, 0.5, 1), top ${RETURN_MS}ms cubic-bezier(0.3, 1.35, 0.5, 1)`;
      snd.slideDown();
      setTimeout(() => {
        returning = false;
        away = false;
        el.style.transition = "";
        snd.meow();
      }, RETURN_MS + 30);
    };

    const onDown = (e: PointerEvent) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      if (returnTimer) clearTimeout(returnTimer);
      returnTimer = null;
      clearSpell();
      if (returning) {
        returning = false;
        el.style.transition = "";
      }
      held = true;
      moved = 0;
      offset = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
      last = { x: e.clientX, y: e.clientY, t: performance.now() };
      el.classList.add("bob-held");
      snd.squeak();
      purrTimer = setTimeout(() => {
        if (held && moved < 6) purrStop = snd.purr();
      }, 800);
    };

    const onMove = (e: PointerEvent) => {
      if (!held) return;
      const now = performance.now();
      const d = Math.hypot(e.clientX - last.x, e.clientY - last.y);
      moved += d;
      if (moved >= 6) {
        stopPurr();
        away = true;
        pos = { x: e.clientX - offset.dx, y: e.clientY - offset.dy };
        clamp();
        setOver(wordUnder());
        const speed = d / Math.max(1, now - last.t); // px per ms
        snd.whistle(speed);
      }
      last = { x: e.clientX, y: e.clientY, t: now };
    };

    const onUp = () => {
      if (!held) return;
      held = false;
      el.classList.remove("bob-held");
      stopPurr();
      snd.whistleStop();
      if (moved >= 6) {
        snd.boing();
        hop();
        const target = overEl ?? wordUnder();
        setOver(null);
        if (target) {
          // Dropped on a word: spell it (the return timer starts when he has finished).
          setTimeout(() => spell(target), 350);
        } else {
          setTimeout(() => (Math.random() < 0.55 ? snd.meow() : snd.sayPhrase()), 260);
          returnTimer = setTimeout(goHome, RETURN_AFTER_MS);
        }
      } else {
        const r = Math.random();
        if (r < 0.5) snd.meow();
        else if (r < 0.8) snd.squeak();
        else snd.sayPhrase();
        hop();
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        snd.meow();
        hop();
      }
    };

    const onResize = () => {
      if (away) clamp();
    };

    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    raf = requestAnimationFrame(tick);

    // One-time hint so people know Bob is a toy.
    let hintTimer: ReturnType<typeof setTimeout> | null = null;
    try {
      if (!localStorage.getItem("bob-hint")) {
        hintTimer = setTimeout(() => {
          const h = hintRef.current;
          if (!h) return;
          h.style.display = "block";
          setTimeout(() => {
            h.style.display = "none";
          }, 5500);
          localStorage.setItem("bob-hint", "1");
        }, 1500);
      }
    } catch {
      /* storage blocked: no hint */
    }

    return () => {
      cancelAnimationFrame(raf);
      if (returnTimer) clearTimeout(returnTimer);
      if (hintTimer) clearTimeout(hintTimer);
      stopPurr();
      snd.whistleStop();
      clearSpell();
      setOver(null);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      document.querySelectorAll("[data-bob-live]").forEach((n) => n.removeAttribute("data-bob-live"));
    };
  }, [pathname]);

  return (
    <div
      ref={ref}
      className="bob-pet"
      role="button"
      tabIndex={0}
      aria-label="Bob the Cat. Drag me around, tap for a noise, or press Enter for a meow."
      style={{ opacity: 0 }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- the mascot */}
      <img src="/img/bob.png" alt="" draggable={false} />
      <span ref={hintRef} className="bob-hint" role="status">
        Psst… drag me! 🐾
      </span>
    </div>
  );
}
