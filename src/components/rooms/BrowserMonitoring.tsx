"use client";

import { useEffect, useState, useId } from "react";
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
  const detailsId = useId();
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
        setError("Could not update activity sharing. Please reconnect.");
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
        if (message === "request" && phase === "off") {
          setError("");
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
  function stop() {
    void send("stop", peer);
    setPhase("off");
    setPeer("");
  }
  if (seat === "candidate" && phase === "active")
    return (
      <>
        <button
          type="button"
          popoverTarget={detailsId}
          className="flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1.5 text-xs font-medium text-primary"
          aria-label="Activity sharing on"
          title="Manage activity sharing"
        >
          <span className="size-2 rounded-full bg-primary" />
          Sharing activity
        </button>
        <div
          id={detailsId}
          popover="auto"
          className="m-auto w-[min(90vw,22rem)] space-y-3 rounded-2xl border bg-card p-5 text-sm text-foreground shadow-xl backdrop:bg-black/40"
        >
          <h3 className="font-semibold">Activity sharing is on</h3>
          <p>
            Your interviewer receives activity alerts. Stopping these alerts keeps your call
            connected. Sharing again requires a new request.
          </p>
          <Button variant="outline" onClick={stop}>
            Stop sharing activity
          </Button>
        </div>
      </>
    );
  const candidate = [...room.remoteParticipants.values()].find((p) => p.metadata === "candidate");
  return (
    <aside
      className={
        seat === "candidate"
          ? "absolute left-1/2 top-1/2 z-40 max-h-[80dvh] w-[min(92vw,28rem)] -translate-x-1/2 -translate-y-1/2 space-y-4 overflow-y-auto rounded-3xl [&_button]:mr-2 border bg-card p-6 text-sm shadow-2xl"
          : "space-y-3 rounded-xl border bg-card p-4 text-sm"
      }
      aria-label="Browser monitoring"
    >
      <h3 className="font-semibold">
        {seat === "candidate"
          ? "Share activity with your interviewer?"
          : "Optional activity monitoring"}
      </h3>
      {seat === "host" && (
        <p role="status">
          {phase === "active"
            ? "Monitoring active"
            : phase === "requested"
              ? "Awaiting candidate consent"
              : "Monitoring off"}
        </p>
      )}
      {seat === "host" && (
        <p className="text-muted-foreground">
          With the candidate’s permission, see focus changes, copy, paste, right-click and
          fullscreen events, plus prolonged dark video or low sound. A quiet room or poor lighting
          can trigger these alerts. Clipboard contents stay private.
        </p>
      )}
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
            Your interviewer is asking for optional alerts when you leave this tab or window, change
            fullscreen, copy, paste or right-click here. Your device also checks for dark video or
            low sound lasting at least five seconds when your camera or mic is on.
          </p>
          <p>
            These checks send event names and durations only. Clipboard contents stay private.
            Declining keeps you in the call. To stop later, select <strong>Sharing activity</strong>
            .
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
        <Button variant="outline" onClick={stop}>
          {seat === "candidate"
            ? "Decline"
            : phase === "requested"
              ? "Cancel request"
              : "Stop monitoring"}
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
