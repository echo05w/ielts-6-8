"use client";

import { useState, useTransition } from "react";
import { setPrivacyFlag } from "./privacy-actions";
import { PRIVACY_FIELDS, type PrivacyField, type PrivacyValues } from "./privacy-fields";

export function PrivacyToggles({ initial, available }: { initial: PrivacyValues; available: boolean }) {
  const [values, setValues] = useState(initial);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<PrivacyField | null>(null);
  const [, startTransition] = useTransition();

  function toggle(field: PrivacyField) {
    const next = !values[field];
    setMessage("");
    setBusy(field);
    startTransition(async () => {
      try {
        const res = await setPrivacyFlag(field, next);
        if (res.ok) setValues((v) => ({ ...v, [field]: next }));
        setMessage(res.message);
      } catch {
        setMessage("Could not reach the server. Nothing was changed.");
      } finally {
        setBusy(null);
      }
    });
  }

  return (
    <div className="space-y-4">
      {!available ? (
        <p className="rounded-xl border border-[var(--border)] p-3 text-sm text-[var(--warning)]">
          Name and username controls are not switched on yet (database migration 0012 is pending). Until then your
          display name and username stay visible to friends.
        </p>
      ) : null}
      <ul className="divide-y divide-[var(--border)]">
        {PRIVACY_FIELDS.map((f) => {
          const on = values[f.field];
          const needsMigration = !available && (f.field === "share_display_name" || f.field === "share_username");
          return (
            <li key={f.field} className="flex items-start justify-between gap-4 py-3">
              <div>
                <p id={`lbl-${f.field}`} className="text-sm font-medium">{f.label}</p>
                <p className="mt-0.5 text-xs text-[var(--text-faint)]">{f.hint}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                aria-labelledby={`lbl-${f.field}`}
                disabled={busy !== null || needsMigration}
                onClick={() => toggle(f.field)}
                className={`${on ? "btn-primary" : "btn-ghost"} min-w-[5.5rem] shrink-0 text-sm`}
              >
                {busy === f.field ? "Saving…" : on ? "Shown" : "Hidden"}
              </button>
            </li>
          );
        })}
      </ul>
      {message ? <p role="status" className="text-sm text-[var(--text-muted)]">{message}</p> : null}
    </div>
  );
}
