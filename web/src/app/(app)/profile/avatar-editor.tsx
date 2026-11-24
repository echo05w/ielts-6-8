"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { AVATAR_PRESETS, MAX_AVATAR_CHARS } from "@/lib/avatar";
import { saveAvatar } from "./avatar-actions";

/** Crops the middle square of an image and shrinks it to a small JPEG, so the stored photo stays tiny. */
async function toSmallJpeg(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  for (const [size, quality] of [[160, 0.82], [128, 0.75], [96, 0.7]] as const) {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
    const url = canvas.toDataURL("image/jpeg", quality);
    if (url.length <= MAX_AVATAR_CHARS) return url;
  }
  throw new Error("too large");
}

export function AvatarEditor({ current, name }: { current: string | null; name: string }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [rights, setRights] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(true);
  const [pending, startTransition] = useTransition();

  function save(value: string | null, confirmed = false) {
    setMessage("");
    startTransition(async () => {
      const res = await saveAvatar(value, confirmed);
      setOk(res.ok);
      setMessage(res.message);
      if (res.ok) {
        setPhoto(null);
        setRights(false);
        router.refresh();
      }
    });
  }

  async function onFile(file: File | undefined) {
    setMessage("");
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setOk(false);
      setMessage("Choose a JPEG, PNG or WebP image.");
      return;
    }
    try {
      setPhoto(await toSmallJpeg(file));
    } catch {
      setOk(false);
      setMessage("Could not use that image. Try another one.");
    }
  }

  return (
    <section className="card space-y-5 p-5 md:p-6" aria-labelledby="avatar-heading">
      <div className="flex items-center gap-4">
        <Avatar value={photo ?? current} name={name} size={72} />
        <div>
          <h2 id="avatar-heading" className="text-lg font-semibold">Your avatar</h2>
          <p className="text-sm text-[var(--text-muted)]">Accepted friends see it next to your name. Pick a picture, or upload your own photo.</p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-3 sm:grid-cols-6" role="radiogroup" aria-label="Illustrated avatars">
        {AVATAR_PRESETS.map((p) => {
          const value = `preset:${p.id}`;
          const selected = current === value && !photo;
          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={p.label}
              title={p.label}
              disabled={pending}
              onClick={() => save(value)}
              className="rounded-full p-0.5 transition-transform active:scale-95"
              style={selected ? { outline: "2px solid var(--accent)", outlineOffset: 2 } : undefined}
            >
              <Avatar value={value} name={p.label} size={56} />
            </button>
          );
        })}
      </div>

      <div className="space-y-3 border-t border-[var(--border)] pt-4">
        <p className="eyebrow">Or use your own photo</p>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} aria-label="Choose a photo" />
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn-ghost text-sm" onClick={() => fileRef.current?.click()} disabled={pending}>
            Choose a photo
          </button>
          {current ? (
            <button type="button" className="btn-ghost text-sm" onClick={() => save(null)} disabled={pending}>
              Remove avatar
            </button>
          ) : null}
        </div>
        {photo ? (
          <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} className="mt-1" />
              <span>I took this photo or have permission to use it, and I am happy for my accepted friends to see it.</span>
            </label>
            <div className="flex gap-3">
              <button type="button" className="btn-primary text-sm" disabled={!rights || pending} onClick={() => save(photo, rights)}>
                {pending ? "Saving…" : "Use this photo"}
              </button>
              <button type="button" className="btn-ghost text-sm" onClick={() => setPhoto(null)} disabled={pending}>
                Cancel
              </button>
            </div>
          </div>
        ) : null}
        {message ? (
          <p role="status" className={`text-sm ${ok ? "text-[var(--success)]" : "text-[var(--danger)]"}`}>
            {message}
          </p>
        ) : null}
        <p className="text-xs text-[var(--text-faint)]">Photos are cropped to a small square and stored with your profile. Do not upload photos of other people without their permission.</p>
      </div>
    </section>
  );
}
