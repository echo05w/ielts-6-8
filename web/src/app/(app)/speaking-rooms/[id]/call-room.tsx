"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { inviteFriend, markJoined, markLeft, receiveSignals, sendSignal } from "../actions";

type Invitable = { id: string; name: string };
type Status = "idle" | "waiting" | "calling" | "connecting" | "connected" | "failed" | "ended";

const ICE_SERVERS: RTCIceServer[] = [{ urls: "stun:stun.l.google.com:19302" }];
const CONNECT_TIMEOUT_MS = 25_000;
const POLL_MS = 1000;
/**
 * Signals are deleted once read, so a callee who reloads would lose the offer. While ringing, the caller re-sends
 * its local description (which by then carries the gathered ICE candidates) so a reloaded callee still sees the call.
 */
const OFFER_RESEND_MS = 4000;
const OFFER_MAX_AGE_MS = 30_000;
/** How long the caller rings before giving up. The connect timeout only starts once both sides have answered. */
const RING_TIMEOUT_MS = 60_000;
/**
 * Calls use STUN only (no TURN relay: a relay can cost money and needs the owner's approval).
 * Networks that block direct peer-to-peer traffic therefore cannot connect.
 */
const STRICT_NETWORK_HELP =
  "Your network or your friend's may block direct audio connections. This is common on office, school or hotel Wi-Fi, some mobile data networks and VPNs. A relay server is not set up, so try a home Wi-Fi or a different network.";

export function CallRoom({
  roomId,
  myId,
  isCreator,
  otherId,
  otherName,
  invitable,
}: {
  roomId: string;
  myId: string;
  isCreator: boolean;
  otherId: string | null;
  otherName: string | null;
  invitable: Invitable[];
}) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>(otherId ? "idle" : "waiting");
  const [muted, setMuted] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [message, setMessage] = useState("");
  const [incomingOffer, setIncomingOffer] = useState(false);
  const [pending, startTransition] = useTransition();

  const pc = useRef<RTCPeerConnection | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const remoteAudio = useRef<HTMLAudioElement | null>(null);
  const pendingIce = useRef<RTCIceCandidateInit[]>([]);
  const offerSdp = useRef<RTCSessionDescriptionInit | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasRemote = useRef(false);

  // Call timer runs only while connected.
  useEffect(() => {
    if (status !== "connected") return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [status]);

  // Poll for signalling messages addressed to me.
  useEffect(() => {
    let active = true;
    let busy = false; // a slow poll must not overlap the next one, or signals could be applied twice
    const id = setInterval(async () => {
      if (!active || busy || document.visibilityState !== "visible") return;
      busy = true;
      try {
        await pollOnce();
      } catch {
        // Network blip or a stale candidate; the next poll tries again.
      } finally {
        busy = false;
      }
    }, POLL_MS);

    async function pollOnce() {
      const res = await receiveSignals(roomId);
      if (!res.ok || !active) return;
      for (const s of res.signals) {
        if (s.kind === "offer") {
          // Ignore offers while already in a call, and offers from a caller who has probably given up.
          if (pc.current || s.age_ms > OFFER_MAX_AGE_MS) continue;
          offerSdp.current = s.payload as unknown as RTCSessionDescriptionInit;
          setIncomingOffer(true);
          setStatus("waiting");
        } else if (s.kind === "answer") {
          if (pc.current && !hasRemote.current) {
            await pc.current.setRemoteDescription(s.payload as unknown as RTCSessionDescriptionInit);
            hasRemote.current = true;
            armConnectTimeout(pc.current);
            setStatus("connecting");
            for (const c of pendingIce.current) await pc.current.addIceCandidate(c);
            pendingIce.current = [];
          }
        } else if (s.kind === "bye") {
          // The other person hung up (or stopped ringing). Older 'bye's are harmless: they only clear state.
          offerSdp.current = null;
          setIncomingOffer(false);
          if (pc.current) {
            teardown();
            setSeconds(0);
            setStatus("ended");
            setMessage("The other person ended the call.");
          } else {
            setStatus((st) => (st === "waiting" ? "idle" : st));
          }
        } else if (s.kind === "ice") {
          const cand = s.payload as unknown as RTCIceCandidateInit;
          if (pc.current && hasRemote.current) await pc.current.addIceCandidate(cand);
          else pendingIce.current.push(cand);
        }
      }
    }
    return () => {
      active = false;
      clearInterval(id);
    };
    // armConnectTimeout only touches refs and state setters, so the first render's copy is safe to keep.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  // While ringing, re-send the offer until an answer arrives (see OFFER_RESEND_MS).
  useEffect(() => {
    if (status !== "calling" || !otherId) return;
    const id = setInterval(() => {
      const desc = pc.current?.localDescription;
      if (!desc || hasRemote.current) return;
      void sendSignal(roomId, otherId, "offer", desc.toJSON() as unknown as Record<string, unknown>);
    }, OFFER_RESEND_MS);
    const giveUp = setTimeout(() => {
      if (hasRemote.current) return;
      teardown();
      void sendSignal(roomId, otherId, "bye", {});
      setStatus("ended");
      setMessage("No answer. Try again when your friend is in the room.");
    }, RING_TIMEOUT_MS);
    return () => {
      clearInterval(id);
      clearTimeout(giveUp);
    };
  }, [status, otherId, roomId]);

  // Clean up on leaving the page.
  useEffect(() => {
    return () => teardown();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function teardown() {
    if (timeout.current) clearTimeout(timeout.current);
    pc.current?.close();
    pc.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    hasRemote.current = false;
    pendingIce.current = [];
  }

  function buildConnection(peerId: string) {
    const conn = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    pc.current = conn;
    stream.current?.getTracks().forEach((t) => conn.addTrack(t, stream.current!));

    conn.onicecandidate = (e) => {
      if (e.candidate) void sendSignal(roomId, peerId, "ice", e.candidate.toJSON() as unknown as Record<string, unknown>);
    };
    conn.ontrack = (e) => {
      if (remoteAudio.current) remoteAudio.current.srcObject = e.streams[0];
    };
    conn.onconnectionstatechange = () => {
      if (conn.connectionState === "connected") {
        if (timeout.current) clearTimeout(timeout.current);
        setStatus("connected");
        setMessage("");
      } else if (conn.connectionState === "disconnected") {
        // Often temporary (Wi-Fi hand-over); WebRTC may recover on its own, and "failed" follows if not.
        setMessage("The connection dropped. Trying to recover…");
      } else if (conn.connectionState === "failed") {
        teardown();
        setStatus("failed");
        setMessage(STRICT_NETWORK_HELP);
      }
    };

    return conn;
  }

  // Started once both descriptions are set (caller: answer received; callee: answer sent), not while ringing.
  function armConnectTimeout(conn: RTCPeerConnection) {
    if (timeout.current) clearTimeout(timeout.current);
    timeout.current = setTimeout(() => {
      if (pc.current === conn && conn.connectionState !== "connected") {
        teardown();
        setStatus("failed");
        setMessage(`The call did not connect in time. ${STRICT_NETWORK_HELP}`);
      }
    }, CONNECT_TIMEOUT_MS);
  }

  async function getMicrophone() {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("This browser cannot use the microphone.");
    stream.current = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
  }

  async function startCall() {
    if (!otherId) return;
    setMessage("");
    try {
      await getMicrophone();
      const conn = buildConnection(otherId);
      const offer = await conn.createOffer();
      await conn.setLocalDescription(offer);
      setStatus("calling");
      await sendSignal(roomId, otherId, "offer", offer as unknown as Record<string, unknown>);
      await markJoined(roomId);
    } catch (err) {
      teardown();
      setStatus("failed");
      setMessage(err instanceof Error ? err.message : "Could not start the call.");
    }
  }

  async function acceptCall() {
    if (!offerSdp.current || !otherId) return;
    setMessage("");
    try {
      await getMicrophone();
      const conn = buildConnection(otherId);
      await conn.setRemoteDescription(offerSdp.current);
      hasRemote.current = true;
      for (const c of pendingIce.current) await conn.addIceCandidate(c);
      pendingIce.current = [];
      const answer = await conn.createAnswer();
      await conn.setLocalDescription(answer);
      await sendSignal(roomId, otherId, "answer", answer as unknown as Record<string, unknown>);
      setIncomingOffer(false);
      setStatus("connecting");
      armConnectTimeout(conn);
      await markJoined(roomId);
    } catch (err) {
      teardown();
      setStatus("failed");
      setMessage(err instanceof Error ? err.message : "Could not accept the call.");
    }
  }

  // Ending a call keeps both people in the room so they can call again; "Leave room" is the way out.
  // (Before 20 Nov this also marked the user as left, which removed the callee from the room.)
  function endCall() {
    if (otherId) void sendSignal(roomId, otherId, "bye", {});
    teardown();
    setMessage("");
    setStatus("ended");
    setSeconds(0);
    setIncomingOffer(false);
  }

  function toggleMute() {
    const next = !muted;
    stream.current?.getAudioTracks().forEach((t) => (t.enabled = !next));
    setMuted(next);
  }

  function invite(id: string) {
    startTransition(async () => {
      const res = await inviteFriend(roomId, id);
      setMessage(res.message);
      if (res.ok) router.refresh();
    });
  }

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <div className="space-y-6">
      <section className="card space-y-4 p-5 md:p-6">
        <p className="eyebrow">Call</p>
        <p className="text-lg font-medium">{statusLabel(status, otherName)}</p>
        {status === "connected" ? <p className="font-mono text-2xl tabular-nums">{mm}:{ss}</p> : null}

        <div className="flex flex-wrap gap-3">
          {otherId && !incomingOffer && (status === "idle" || status === "ended" || status === "failed") ? (
            <button type="button" onClick={startCall} disabled={pending} className="btn-primary">Start call</button>
          ) : null}
          {incomingOffer ? (
            <button type="button" onClick={acceptCall} className="btn-primary">Accept incoming call</button>
          ) : null}
          {status === "connected" || status === "calling" || status === "connecting" ? (
            <button type="button" onClick={toggleMute} className="btn-ghost">{muted ? "Unmute" : "Mute"}</button>
          ) : null}
          {status === "calling" || status === "connecting" || status === "connected" ? (
            <button type="button" onClick={endCall} className="btn-ghost">End call</button>
          ) : null}
        </div>

        {message ? <p role="status" className="text-sm text-[var(--danger)]">{message}</p> : null}
        <audio ref={remoteAudio} autoPlay />
        <p className="text-xs text-[var(--text-faint)]">
          Calls are not recorded. Both of you need to allow microphone access. Audio goes directly between your devices
          with no relay server, so strict networks (office, school or hotel Wi-Fi, some mobile data, VPNs) may not connect.
        </p>
      </section>

      {isCreator && !otherId ? (
        <section className="card space-y-3 p-5">
          <p className="eyebrow">Invite a friend</p>
          {invitable.length === 0 ? (
            <p className="text-sm text-[var(--text-faint)]">No accepted friends available to invite.</p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {invitable.map((f) => (
              <button key={f.id} type="button" disabled={pending} onClick={() => invite(f.id)} className="btn-ghost text-sm">
                Invite {f.name}
              </button>
            ))}
          </div>
        </section>
      ) : null}

      <section className="card p-5">
        <p className="text-xs text-[var(--text-faint)]">
          Practice tip: follow the IELTS speaking format. Part 2 gives one minute to prepare and up to two minutes to speak.
        </p>
        <button type="button" onClick={() => startTransition(async () => {
          if (otherId && pc.current) await sendSignal(roomId, otherId, "bye", {});
          teardown();
          await markLeft(roomId);
          router.push("/speaking-rooms");
        })} className="btn-ghost mt-4 text-sm">
          Leave room
        </button>
      </section>
    </div>
  );
}

function statusLabel(s: Status, name: string | null) {
  switch (s) {
    case "waiting": return "Waiting for a call";
    case "idle": return name ? `Ready to call ${name}` : "Invite a friend to start";
    case "calling": return "Calling… waiting for an answer";
    case "connecting": return "Connecting…";
    case "connected": return "Connected";
    case "failed": return "Could not connect";
    case "ended": return "Call ended";
  }
}
