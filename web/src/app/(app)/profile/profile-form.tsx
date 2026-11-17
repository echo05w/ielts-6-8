"use client";

import { useActionState } from "react";
import { saveProfile, type ProfileState } from "./actions";

type Initial = {
  display_name: string;
  username: string;
  bio: string;
  target_band: number;
  programme_start: string;
};

const initialState: ProfileState = { ok: false, message: "" };

export function ProfileForm({ initial }: { initial: Initial }) {
  const [state, action, pending] = useActionState(saveProfile, initialState);

  return (
    <form action={action} className="card space-y-5 p-6 md:p-8">
      <Field label="Display name" name="display_name" defaultValue={initial.display_name} required maxLength={60} />
      <Field label="Username" name="username" defaultValue={initial.username} hint="3–24 letters, numbers or underscores. Used for friend search." />
      <div>
        <label className="eyebrow mb-2 block" htmlFor="bio">Bio (optional)</label>
        <textarea id="bio" name="bio" defaultValue={initial.bio} maxLength={280} rows={3} className="input" />
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label className="eyebrow mb-2 block" htmlFor="target_band">Target band</label>
          <select id="target_band" name="target_band" defaultValue={String(initial.target_band)} className="input">
            {[5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9].map((b) => (
              <option key={b} value={b}>{b.toFixed(1)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="eyebrow mb-2 block" htmlFor="programme_start">Programme start date</label>
          <input id="programme_start" name="programme_start" type="date" defaultValue={initial.programme_start} className="input" />
          <p className="mt-1 text-xs text-[var(--text-faint)]">Day 1 is this date. Leave empty until you begin.</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Saving…" : "Save profile"}
        </button>
        {state.message ? (
          <p role="status" className={`text-sm ${state.ok ? "text-[var(--success)]" : "text-[var(--danger)]"}`}>
            {state.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  defaultValue,
  hint,
  required,
  maxLength,
}: {
  label: string;
  name: string;
  defaultValue: string;
  hint?: string;
  required?: boolean;
  maxLength?: number;
}) {
  return (
    <div>
      <label className="eyebrow mb-2 block" htmlFor={name}>{label}</label>
      <input id={name} name={name} defaultValue={defaultValue} required={required} maxLength={maxLength} className="input" />
      {hint ? <p className="mt-1 text-xs text-[var(--text-faint)]">{hint}</p> : null}
    </div>
  );
}
