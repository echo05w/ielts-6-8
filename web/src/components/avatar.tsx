import { colourFor, isPhoto, presetId, type PresetId } from "@/lib/avatar";

/** Draws one preset in a 64x64 box. Simple flat shapes in the app's Britannia colours. */
function PresetArt({ id }: { id: PresetId }) {
  switch (id) {
    case "bob":
      // eslint-disable-next-line @next/next/no-img-element -- the mascot image
      return <img src="/img/bob.png" alt="" className="h-full w-full object-cover object-top" />;
    case "crown":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden>
          <rect width="64" height="64" fill="#1c3d8f" />
          <path d="M12 44 L10 22 L24 32 L32 16 L40 32 L54 22 L52 44 Z" fill="#e8bb55" />
          <rect x="12" y="44" width="40" height="6" rx="2" fill="#c8102e" />
          <circle cx="10" cy="21" r="3" fill="#f3efe6" /><circle cx="32" cy="15" r="3" fill="#f3efe6" /><circle cx="54" cy="21" r="3" fill="#f3efe6" />
        </svg>
      );
    case "tea":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden>
          <rect width="64" height="64" fill="#f3efe6" />
          <path d="M14 28 H46 V38 A12 12 0 0 1 34 50 H26 A12 12 0 0 1 14 38 Z" fill="#1c3d8f" />
          <path d="M46 31 H50 A5 5 0 0 1 50 41 H45" fill="none" stroke="#1c3d8f" strokeWidth="4" />
          <rect x="12" y="52" width="38" height="3" rx="1.5" fill="#c8102e" />
          <path d="M24 22 q-3-4 0-8 M32 22 q-3-4 0-8 M40 22 q-3-4 0-8" fill="none" stroke="#8a93a8" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case "bus":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden>
          <rect width="64" height="64" fill="#16213a" />
          <rect x="10" y="12" width="44" height="38" rx="5" fill="#c8102e" />
          <rect x="14" y="17" width="10" height="9" rx="1.5" fill="#f3efe6" /><rect x="27" y="17" width="10" height="9" rx="1.5" fill="#f3efe6" /><rect x="40" y="17" width="10" height="9" rx="1.5" fill="#f3efe6" />
          <rect x="14" y="31" width="10" height="9" rx="1.5" fill="#f3efe6" /><rect x="27" y="31" width="10" height="9" rx="1.5" fill="#f3efe6" /><rect x="40" y="31" width="10" height="9" rx="1.5" fill="#f3efe6" />
          <circle cx="21" cy="51" r="5" fill="#0a0f1c" /><circle cx="43" cy="51" r="5" fill="#0a0f1c" />
        </svg>
      );
    case "phone":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden>
          <rect width="64" height="64" fill="#f3efe6" />
          <path d="M18 54 V20 Q18 10 32 10 Q46 10 46 20 V54 Z" fill="#c8102e" />
          <rect x="22" y="22" width="20" height="26" rx="1.5" fill="#16213a" />
          <path d="M32 22 V48 M22 35 H42" stroke="#c8102e" strokeWidth="2" />
          <rect x="26" y="14" width="12" height="4" rx="1" fill="#f3efe6" />
        </svg>
      );
    case "bigben":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden>
          <rect width="64" height="64" fill="#1c3d8f" />
          <path d="M32 4 L38 16 H26 Z" fill="#e8bb55" />
          <rect x="24" y="16" width="16" height="42" fill="#d9c9a0" />
          <rect x="22" y="14" width="20" height="5" fill="#b9a878" />
          <circle cx="32" cy="28" r="6" fill="#f3efe6" /><path d="M32 28 V24 M32 28 L35 29" stroke="#16213a" strokeWidth="1.5" />
          <rect x="29" y="40" width="6" height="10" rx="3" fill="#8a7a50" />
        </svg>
      );
    case "raven":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden>
          <rect width="64" height="64" fill="#e6dfd0" />
          <path d="M12 40 Q14 22 32 20 Q46 18 52 28 L58 30 L50 34 Q46 50 30 50 Q18 50 12 40 Z" fill="#0a0f1c" />
          <circle cx="42" cy="27" r="2" fill="#f3efe6" />
          <path d="M30 50 V57 M36 49 V57" stroke="#0a0f1c" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case "umbrella":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden>
          <rect width="64" height="64" fill="#8a93a8" />
          <path d="M8 36 A24 24 0 0 1 56 36 Z" fill="#c8102e" />
          <path d="M20 36 Q22 28 32 12 Q42 28 44 36 Z" fill="#f3efe6" opacity="0.9" />
          <path d="M32 36 V52 Q32 57 27 57" fill="none" stroke="#16213a" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "rose":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden>
          <rect width="64" height="64" fill="#f3efe6" />
          <path d="M32 40 V58" stroke="#2f7d5b" strokeWidth="3" strokeLinecap="round" />
          <path d="M32 50 Q42 44 46 46 Q42 54 32 52 Z" fill="#2f7d5b" />
          <circle cx="32" cy="26" r="15" fill="#c8102e" />
          <path d="M32 26 m-8 0 a8 8 0 1 1 8 8 M32 26 m-3 0 a3 3 0 1 1 3 3" fill="none" stroke="#f3efe6" strokeWidth="2" />
        </svg>
      );
    case "book":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden>
          <rect width="64" height="64" fill="#16213a" />
          <path d="M10 18 Q22 14 32 20 Q42 14 54 18 V50 Q42 46 32 52 Q22 46 10 50 Z" fill="#f3efe6" />
          <path d="M32 20 V52" stroke="#1c3d8f" strokeWidth="2" />
          <path d="M16 26 Q24 24 28 27 M16 33 Q24 31 28 34 M36 27 Q40 24 48 26 M36 34 Q40 31 48 33" fill="none" stroke="#8a93a8" strokeWidth="2" />
        </svg>
      );
    case "ball":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden>
          <rect width="64" height="64" fill="#2f7d5b" />
          <circle cx="32" cy="32" r="20" fill="#f3efe6" />
          <path d="M32 22 L41 28 L38 39 H26 L23 28 Z" fill="#0a0f1c" />
          <path d="M32 22 V12 M41 28 L50 24 M38 39 L44 47 M26 39 L20 47 M23 28 L14 24" stroke="#0a0f1c" strokeWidth="2" />
        </svg>
      );
    case "mic":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden>
          <rect width="64" height="64" fill="#c8102e" />
          <rect x="25" y="10" width="14" height="26" rx="7" fill="#f3efe6" />
          <path d="M18 30 Q18 46 32 46 Q46 46 46 30" fill="none" stroke="#f3efe6" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M32 46 V54 M24 54 H40" stroke="#f3efe6" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
  }
}

/** Round avatar: illustrated preset, uploaded photo, or the first letter of the name on a colour. */
export function Avatar({ value, name, size = 36, className = "" }: { value?: string | null; name: string; size?: number; className?: string }) {
  const preset = presetId(value);
  const style = { width: size, height: size, fontSize: size * 0.42 };
  const base = `inline-block shrink-0 overflow-hidden rounded-full border border-[var(--border-strong)] ${className}`;
  if (preset) {
    return (
      <span className={base} style={style} role="img" aria-label={`${name} avatar`}>
        <PresetArt id={preset} />
      </span>
    );
  }
  if (isPhoto(value)) {
    return (
      <span className={base} style={style} role="img" aria-label={`${name} avatar`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- small data address, not a remote image */}
        <img src={value} alt="" className="h-full w-full object-cover" />
      </span>
    );
  }
  const initial = (name || "?").trim().charAt(0).toUpperCase() || "?";
  return (
    <span className={`${base} grid place-items-center font-semibold text-white`} style={{ ...style, background: colourFor(name) }} role="img" aria-label={`${name} avatar`}>
      {initial}
    </span>
  );
}
