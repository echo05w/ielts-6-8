"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/avatar";
import {
  blockMember,
  cancelRequest,
  findMember,
  removeFriend,
  respondToRequest,
  sendRequest,
  unblockMember,
} from "./actions";

export type FriendRow = {
  friendship_id: string;
  other_id: string;
  other_username: string | null;
  other_display_name: string;
  i_am_requester: boolean;
  status: "pending" | "accepted" | "declined" | "cancelled" | "blocked";
  i_blocked: boolean;
};

export type CardRow = {
  user_id: string;
  avatar_url?: string | null;
  target_band: number | null;
  programme_day: number | null;
  /** Null when the friend keeps it private, or before migration 0012. */
  study_streak?: number | null;
};

type Found = { user_id: string; username: string | null; display_name: string };

export function FriendsClient({
  friendships,
  cards,
  myCode,
  myUsername,
}: {
  friendships: FriendRow[];
  cards: CardRow[];
  myCode: string;
  myUsername: string | null;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Found | null>(null);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  const incoming = friendships.filter((f) => f.status === "pending" && !f.i_am_requester);
  const outgoing = friendships.filter((f) => f.status === "pending" && f.i_am_requester);
  const friends = friendships.filter((f) => f.status === "accepted");
  const blockedByMe = friendships.filter((f) => f.status === "blocked" && f.i_blocked);
  const cardFor = (id: string) => cards.find((c) => c.user_id === id);

  function run(fn: () => Promise<{ ok: boolean; message: string }>) {
    setMessage("");
    startTransition(async () => {
      const res = await fn();
      setMessage(res.message);
      if (res.ok) {
        // The search result's "Send request" button is stale once any action succeeds.
        setFound(null);
        router.refresh();
      }
    });
  }

  function search(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setFound(null);
    startTransition(async () => {
      const res = await findMember(query);
      if (res.ok && res.member) setFound(res.member);
      else setMessage(res.message);
    });
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(myCode);
      setMessage("Invitation code copied.");
    } catch {
      setMessage("Copy failed. Select the code and copy it manually.");
    }
  }

  return (
    <div className="space-y-8">
      {message ? <p role="status" className="text-sm text-[var(--text-muted)]">{message}</p> : null}

      <section className="card grid gap-6 p-5 md:grid-cols-2 md:p-6">
        <div>
          <p className="eyebrow">Find a member</p>
          <form onSubmit={search} className="mt-3 flex flex-col gap-3 sm:flex-row">
            <label htmlFor="q" className="sr-only">Username or invitation code</label>
            <input
              id="q"
              className="input"
              placeholder="Username or invitation code"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              maxLength={64}
            />
            <button type="submit" disabled={pending} className="btn-primary whitespace-nowrap">Search</button>
          </form>
          {found ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] p-4">
              <div>
                <p className="font-medium">{found.display_name}</p>
                {found.username && found.display_name !== `@${found.username}` ? (
                  <p className="text-sm text-[var(--text-muted)]">@{found.username}</p>
                ) : null}
              </div>
              <button
                type="button"
                disabled={pending}
                onClick={() => run(() => sendRequest(found.user_id))}
                className="btn-primary text-sm"
              >
                Send request
              </button>
            </div>
          ) : null}
        </div>

        <div>
          <p className="eyebrow">Your invitation code</p>
          <p className="mt-3 break-all rounded-xl border border-[var(--border)] px-4 py-3 font-mono text-sm">{myCode || "—"}</p>
          <button type="button" onClick={copyCode} className="btn-ghost mt-3 text-sm">Copy code</button>
          <p className="mt-2 text-xs text-[var(--text-faint)]">
            Share it only with people you know. Your username is {myUsername ? `@${myUsername}` : "not set (add one in Profile)"}.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Requests received ({incoming.length})</h2>
        {incoming.length === 0 ? <Empty text="No incoming requests." /> : null}
        {incoming.map((f) => (
          <Row key={f.friendship_id} name={f.other_display_name} username={f.other_username}>
            <button type="button" disabled={pending} onClick={() => run(() => respondToRequest(f.friendship_id, true))} className="btn-primary text-sm">Accept</button>
            <button type="button" disabled={pending} onClick={() => run(() => respondToRequest(f.friendship_id, false))} className="btn-ghost text-sm">Decline</button>
          </Row>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Requests sent ({outgoing.length})</h2>
        {outgoing.length === 0 ? <Empty text="No requests waiting." /> : null}
        {outgoing.map((f) => (
          <Row key={f.friendship_id} name={f.other_display_name} username={f.other_username}>
            <button type="button" disabled={pending} onClick={() => run(() => cancelRequest(f.friendship_id))} className="btn-ghost text-sm">Cancel request</button>
          </Row>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Friends ({friends.length})</h2>
        {friends.length === 0 ? <Empty text="No friends yet. Search for a username or invitation code above." /> : null}
        {friends.map((f) => {
          const card = cardFor(f.other_id);
          return (
            <Row
              key={f.friendship_id}
              name={f.other_display_name}
              username={f.other_username}
              avatar={card?.avatar_url ?? null}
              detail={
                card
                  ? [
                      card.target_band !== null ? `Target band ${card.target_band}` : null,
                      card.programme_day !== null ? `Day ${card.programme_day}` : null,
                      card.study_streak != null ? `${card.study_streak}-day streak` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "Nothing shared"
                  : "Nothing shared"
              }
            >
              <button type="button" disabled={pending} onClick={() => run(() => removeFriend(f.friendship_id))} className="btn-ghost text-sm">Remove</button>
              <button type="button" disabled={pending} onClick={() => run(() => blockMember(f.other_id, f.friendship_id))} className="btn-ghost text-sm">Block</button>
            </Row>
          );
        })}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Blocked by you ({blockedByMe.length})</h2>
        {blockedByMe.length === 0 ? <Empty text="You have not blocked anyone." /> : null}
        {blockedByMe.map((f) => (
          <Row key={f.friendship_id} name={f.other_display_name} username={f.other_username}>
            <button type="button" disabled={pending} onClick={() => run(() => unblockMember(f.friendship_id))} className="btn-ghost text-sm">Unblock</button>
          </Row>
        ))}
      </section>
    </div>
  );
}

function Row({
  name,
  username,
  avatar,
  detail,
  children,
}: {
  name: string;
  username: string | null;
  avatar?: string | null;
  detail?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
      <div className="flex items-center gap-3">
        <Avatar value={avatar} name={name} size={44} />
        <div>
          <p className="font-medium">{name}</p>
          {/* The name is already "@username" when the display name is hidden; do not repeat it. */}
          {username && name !== `@${username}` ? <p className="text-sm text-[var(--text-muted)]">@{username}</p> : null}
          {detail ? <p className="mt-1 text-xs text-[var(--text-faint)]">{detail}</p> : null}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="text-sm text-[var(--text-faint)]">{text}</p>;
}
