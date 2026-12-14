"use client";

import { useEffect, useState } from "react";
import { Room, RoomEvent, Track, type RemoteParticipant } from "livekit-client";
import { Button } from "@/components/ui/button";
import type { Seat } from "@/lib/rooms";

import { mediaSignals, observeMedia } from "@/lib/mediaObservations";

const topic = "getaway.browser-observations.v1";
const signals = [
  "Tab hidden",
  "Window unfocused",
  "Copy",
  "Paste",
  "Context menu",
  "Fullscreen changed",
  ...mediaSignals,
  "Camera analysis unavailable",
  "Microphone analysis unavailable",
] as const;
type Phase = "off" | "requested" | "active";

export function BrowserMonitoring({ room, seat }: { room: Room; seat: Seat }) {
  const [phase, setPhase] = useState<Phase>("off");
  const [peer, setPeer] = useState("");
  const [events, setEvents] = useState<string[]>([]);
  const [error, setError] = useState("");

  function send(message: string, identity: string) {
    return room.localParticipant
      .publishData(new TextEncoder().encode(message), {
        topic,
        reliable: true,
        destinationIdentities: [identity],
      })
      .catch(() => {
        setError("Message delivery failed. Pause monitoring and request it again.");
      });
  }

  useEffect(() => {
    function reset() {
      setPhase("off");
      setPeer("");
    }
    function left(person: RemoteParticipant) {
      if (person.identity === peer) reset();
    }
    function receive(
      data: Uint8Array,
      person?: RemoteParticipant,
      _kind?: unknown,
      channel?: string,
    ) {
      if (channel !== topic || !person || data.length > 160) return;
      const message = new TextDecoder().decode(data);
      if (seat === "candidate" && person.metadata === "host") {
        if (message === "request") {
          setPeer(person.identity);
          setPhase("requested");
        }
        if (message === "stop") reset();
      }
      if (seat !== "host" || person.metadata !== "candidate" || person.identity !== peer) return;
      if (message === "accepted" && phase === "requested") setPhase("active");
      if (message === "stop") reset();
      if (phase !== "active") return;
      const [label, seconds] = message.split("|");
      if (
        !signals.some((s) => s === label) ||
        (seconds !== undefined && !/^\d{1,7}$/.test(seconds))
      )
        return;
      const entry =
        new Date().toLocaleTimeString() +
        " · " +
        label +
        (seconds === undefined ? "" : " · " + seconds + "s");
      setEvents((previous) => [entry, ...previous].slice(0, 100));
    }
    room
      .on(RoomEvent.DataReceived, receive)
      .on(RoomEvent.Reconnecting, reset)
      .on(RoomEvent.ParticipantDisconnected, left);
    return () => {
      room
        .off(RoomEvent.DataReceived, receive)
        .off(RoomEvent.Reconnecting, reset)
        .off(RoomEvent.ParticipantDisconnected, left);
    };
  }, [room, seat, peer, phase]);

  useEffect(() => {
    if (seat !== "candidate" || phase !== "active") return;
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    let away: { label: string; since: number } | undefined;
    function focusChanged() {
      const label = document.hidden ? "Tab hidden" : !document.hasFocus() ? "Window unfocused" : "";
      if (away?.label === label) return;
      if (away)
        void send(away.label + "|" + Math.round((performance.now() - away.since) / 1000), peer);
      away = label ? { label, since: performance.now() } : undefined;
      if (label) void send(label, peer);
    }
    focusChanged();
    document.addEventListener("visibilitychange", focusChanged, options);
    window.addEventListener("blur", focusChanged, options);
    window.addEventListener("focus", focusChanged, options);
    for (const [event, label] of Object.entries({
      copy: "Copy",
      paste: "Paste",
      contextmenu: "Context menu",
      fullscreenchange: "Fullscreen changed",
    })) {
      document.addEventListener(event, () => void send(label, peer), options);
    }
    return () => listeners.abort();
    // send uses only the current room and the stable error setter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room, seat, phase, peer]);

  const participant = room.localParticipant;
  const camera = participant.isCameraEnabled
    ? participant.getTrackPublication(Track.Source.Camera)?.track?.mediaStreamTrack
    : undefined;
  const mic = participant.isMicrophoneEnabled
    ? participant.getTrackPublication(Track.Source.Microphone)?.track?.mediaStreamTrack
    : undefined;
  useEffect(() => {
    if (seat !== "candidate" || phase !== "active") return;
    const stops: Array<() => void> = [];
    for (const [track, label, missing] of [
      [camera, mediaSignals[0], "Camera analysis unavailable"],
      [mic, mediaSignals[1], "Microphone analysis unavailable"],
    ] as const) {
      if (!track) continue;
      const unavailable = () => {
        void send(missing, peer);
      };
      try {
        stops.push(
          observeMedia(
            track,
            (seconds) => {
              void send(seconds === undefined ? label : label + "|" + seconds, peer);
            },
            unavailable,
          ),
        );
      } catch {
        unavailable();
      }
    }
    return () => stops.forEach((stop) => stop());
    // send uses only the current room and the stable error setter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, mic, room, peer, seat, phase]);

  if (seat === "panel" || (seat === "candidate" && phase === "off" && !error)) return null;
  const candidate = [...room.remoteParticipants.values()].find((p) => p.metadata === "candidate");
  return (
    <aside
      className="max-h-[40dvh] overflow-y-auto space-y-2 rounded-xl border bg-card p-3 text-sm"
      aria-label="Browser monitoring"
    >
      <h3 className="font-semibold">Browser monitoring</h3>
      <p role="status">
        {phase === "active"
          ? "Monitoring active"
          : phase === "requested"
            ? "Awaiting candidate consent"
            : "Monitoring off"}
      </p>
      {seat === "host" && phase === "off" && (
        <Button
          disabled={!candidate}
          onClick={() => {
            if (!candidate) return;
            setPeer(candidate.identity);
            setPhase("requested");
            setError("");
            void send("request", candidate.identity);
          }}
        >
          Request monitoring
        </Button>
      )}
      {seat === "candidate" && phase === "requested" && (
        <>
          <p>
            Your host will see when this tab loses focus, when fullscreen changes, and when you
            copy, paste or open the context menu here. Your device also checks enabled camera and
            microphone tracks for a sustained dark image or low sound level. Only event labels and
            durations are sent by these checks. Clipboard contents stay private. You can pause at
            any time.
          </p>
          <Button
            onClick={() => {
              setPhase("active");
              void send("accepted", peer);
            }}
          >
            Allow monitoring
          </Button>
        </>
      )}
      {phase !== "off" && (
        <Button
          variant="outline"
          onClick={() => {
            void send("stop", peer);
            setPhase("off");
            setPeer("");
          }}
        >
          {phase === "requested" ? "Cancel request" : "Pause monitoring"}
        </Button>
      )}
      {seat === "host" && events.length > 0 && (
        <ol aria-label="Recent browser events" className="max-h-48 overflow-auto text-sm">
          {events.map((entry, i) => (
            <li key={i}>{entry}</li>
          ))}
        </ol>
      )}
      {error && <p role="alert">{error}</p>}
    </aside>
  );
}
