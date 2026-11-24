/**
 * Avatars. user_profiles.avatar_url holds one of:
 *   - null                           (initials on a colour)
 *   - "preset:<id>"                  (one of the illustrated avatars below, drawn in code, so no image rights are involved)
 *   - "data:image/jpeg;base64,..."   (a small photo the learner uploaded and confirmed they may use)
 * Arbitrary web addresses are never stored, so a profile cannot load an image from another site.
 */

export const AVATAR_PRESETS = [
  { id: "bob", label: "Bob the Cat" },
  { id: "crown", label: "Crown" },
  { id: "tea", label: "Cup of tea" },
  { id: "bus", label: "Red bus" },
  { id: "phone", label: "Phone box" },
  { id: "bigben", label: "Big Ben" },
  { id: "raven", label: "Raven" },
  { id: "umbrella", label: "Umbrella" },
  { id: "rose", label: "Rose" },
  { id: "book", label: "Book" },
  { id: "ball", label: "Football" },
  { id: "mic", label: "Microphone" },
] as const;

export type PresetId = (typeof AVATAR_PRESETS)[number]["id"];

export const MAX_AVATAR_CHARS = 40_000;
const PHOTO_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;

export function presetId(value: string | null | undefined): PresetId | null {
  if (!value || !value.startsWith("preset:")) return null;
  const id = value.slice(7);
  return AVATAR_PRESETS.some((p) => p.id === id) ? (id as PresetId) : null;
}

export function isPhoto(value: string | null | undefined): value is string {
  return Boolean(value) && value!.length <= MAX_AVATAR_CHARS && PHOTO_RE.test(value!);
}

/** True for null, a known preset, or a well-formed small JPEG data address. */
export function isValidAvatar(value: string | null): boolean {
  return value === null || presetId(value) !== null || isPhoto(value);
}

/** Stable colour for the initials fallback, from the name. */
const COLOURS = ["#c8102e", "#1c3d8f", "#2f7d5b", "#8a5a12", "#6b3fa0", "#0f6b7a"];
export function colourFor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return COLOURS[h % COLOURS.length];
}
