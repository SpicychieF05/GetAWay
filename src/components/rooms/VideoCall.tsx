"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import {
  Room,
  RoomEvent,
  Track,
  ConnectionState,
  type Participant,
  type LocalTrack,
  createLocalTracks,
  createLocalScreenTracks,
  VideoPresets,
} from "livekit-client";
import { Mic, MicOff, Video, VideoOff, MonitorUp, PhoneOff, Signal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type RoomView, requirements } from "@/lib/rooms";
import { BrowserMonitoring } from "./BrowserMonitoring";
import { requestRoom } from "./Rooms";

function Media({
  track,
  local = false,
  share = false,
}: {
  track: Track;
  local?: boolean;
  share?: boolean;
}) {
  const element = useRef<HTMLMediaElement>(null);
  useEffect(() => {
    const el = element.current;
    if (!el) return;
    track.attach(el);
    return () => {
      track.detach(el);
    };
  }, [track]);
  if (track.kind === Track.Kind.Audio)
    return (
      <audio
        autoPlay
        ref={(el) => {
          element.current = el;
        }}
      />
    );
  return (
    <video
      autoPlay
      muted
      playsInline
      ref={(el) => {
        element.current = el;
      }}
      className={
        "absolute inset-0 size-full " +
        (share ? "object-contain" : "object-cover") +
        (local && !share ? " -scale-x-100" : "")
      }
    />
  );
}

function Tile({ person, share = false }: { person: Participant; share?: boolean }) {
  const publication = person.getTrackPublication(
    share ? Track.Source.ScreenShare : Track.Source.Camera,
  );
  const track = publication?.track;
  const name = person.name || "Participant";
  return (
    <div
      className={
        "relative grid aspect-video min-w-0 place-items-center overflow-hidden rounded-xl bg-black/50 " +
        (person.isSpeaking && !share ? "ring-2 ring-primary" : "")
      }
    >
      {track && !publication.isMuted ? (
        <Media track={track} local={person.isLocal} share={share} />
      ) : (
        <span className="text-3xl text-muted-foreground">{name.slice(0, 1).toUpperCase()}</span>
      )}
      <div className="absolute bottom-2 left-2 flex max-w-[95%] items-center gap-2 rounded-md bg-black/75 px-2 py-1 text-xs text-white">
        {!share && !person.isMicrophoneEnabled && <MicOff size={13} aria-label="Muted" />}
        <span className="truncate">
          {name}
          {person.isLocal ? " (you)" : ""}
        </span>
        <span className="text-primary">{share ? "Screen" : person.metadata}</span>
      </div>
    </div>
  );
}

function MicLevel({ track }: { track: LocalTrack }) {
  const meter = useRef<HTMLMeterElement>(null);
  useEffect(() => {
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    const input = context.createMediaStreamSource(new MediaStream([track.mediaStreamTrack]));
    input.connect(analyser);
    const data = new Float32Array(analyser.fftSize);
    const timer = setInterval(() => {
      analyser.getFloatTimeDomainData(data);
      if (meter.current)
        meter.current.value = Math.sqrt(data.reduce((n, x) => n + x * x, 0) / data.length) * 5;
    }, 100);
    return () => {
      clearInterval(timer);
      input.disconnect();
      void context.close();
    };
  }, [track]);
  return (
    <label className="flex items-center gap-3 text-sm">
      Mic level
      <meter className="flex-1" ref={meter} max={1} />
    </label>
  );
}

const sources = {
  camera: Track.Source.Camera,
  microphone: Track.Source.Microphone,
  screen: Track.Source.ScreenShare,
};
type Device = keyof typeof sources;
const devices = Object.keys(sources) as Device[];
const video = { resolution: VideoPresets.h360.resolution };
const screen = { audio: false, resolution: { width: 1280, height: 720, frameRate: 10 } };

export default function VideoCall({ view }: { view: RoomView }) {
  const [room, setRoom] = useState<Room | null>(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [camera, setCamera] = useState(true),
    [microphone, setMicrophone] = useState(true);
  const [preview, setPreview] = useState<LocalTrack[]>([]);
  const current = useRef<Room | null>(null),
    tracks = useRef<LocalTrack[]>([]),
    generation = useRef(0);
  const [, refresh] = useReducer((n) => n + 1, 0);
  const candidate = view.seat === "candidate";
  const me = room?.localParticipant;
  const needed = devices.filter((d) => candidate && view.permissions[d]);
  const has = (d: Device) => {
    if (!me)
      return preview.some(
        (t) => t.source === sources[d] && t.mediaStreamTrack.readyState === "live",
      );
    const pub = me.getTrackPublication(sources[d]);
    return !!pub?.track && !pub.isMuted;
  };
  const missing = needed.filter((d) => !has(d));
  const cam = preview.find((t) => t.source === sources.camera),
    mic = preview.find((t) => t.source === sources.microphone);
  const people: Participant[] = room
    ? [room.localParticipant, ...room.remoteParticipants.values()]
    : [];
  const sharing = people.filter((p) => p.isScreenShareEnabled);
  const connected = room?.state === ConnectionState.Connected;
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenHint, setFullscreenHint] = useState("");
  const ownsFullscreen = useRef(false);
  async function enterFullscreen() {
    if (document.fullscreenElement) return;
    try {
      await document.documentElement.requestFullscreen();
      ownsFullscreen.current = true;
      setFullscreenHint("");
    } catch {
      setFullscreenHint("This browser could not enter fullscreen. You can continue the call or use your browser's fullscreen control.");
    }
  }
  useEffect(() => {
    const changed = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);
  function release() {
    if (ownsFullscreen.current && document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    ownsFullscreen.current = false;
    generation.current++;
    tracks.current.forEach((t) => t.stop());
    tracks.current = [];
    const old = current.current;
    current.current = null;
    if (old) {
      void old.disconnect().finally(() => old.removeAllListeners());
    }
  }
  useEffect(() => () => release(), []);
  function reset() {
    release();
    setRoom(null);
    setPreview([]);
    setBusy(false);
    setError("");
  }
  async function testDevices() {
    reset();
    setBusy(true);
    const attempt = generation.current;
    try {
      const result = await createLocalTracks({ audio: microphone, video: camera ? video : false });
      if (attempt !== generation.current) {
        result.forEach((t) => t.stop());
        return;
      }
      tracks.current = result;
      setPreview(result);
      for (const track of result)
        track.mediaStreamTrack.addEventListener(
          "ended",
          () => {
            // LiveKit may replace capture tracks after connecting. Only reset a disconnected preview.
            if (attempt === generation.current && !current.current) {
              reset();
              setError("Device disconnected. Check your devices again.");
            }
          },
          { once: true },
        );
    } catch {
      setError(
        "Check camera and microphone access in your browser, then retry. You can turn off optional devices.",
      );
    } finally {
      if (attempt === generation.current) setBusy(false);
    }
  }
  async function join() {
    setBusy(true);
    setError("");
    const attempt = generation.current;
    const next = new Room({ adaptiveStream: true, dynacast: true, videoCaptureDefaults: video });
    current.current = next;
    try {
      // The screen picker and fullscreen each require their own user gesture.
      if (!needed.includes("screen")) await enterFullscreen();
      else if (!document.fullscreenElement && !fullscreenHint) {
        await enterFullscreen();
        current.current = null;
        setBusy(false);
        return;
      }
      if (needed.includes("screen")) {
        const shared = await createLocalScreenTracks(screen);
        if (attempt !== generation.current) {
          shared.forEach((t) => t.stop());
          return;
        }
        tracks.current = [...tracks.current, ...shared];
      }
      const { url, token } = await requestRoom("video", {
        id: view.id,
        sessionId: view.sessionId,
        mediaId: view.mediaId,
      });
      if (attempt !== generation.current) return;
      await next.connect(url, token);
      if (attempt !== generation.current) {
        await next.disconnect();
        return;
      }
      await Promise.all(
        tracks.current.map((track) =>
          next.localParticipant.publishTrack(track, { source: track.source }),
        ),
      );
      if (attempt !== generation.current || next.state === ConnectionState.Disconnected)
        throw new Error();
      next
        .on(RoomEvent.ParticipantConnected, refresh)
        .on(RoomEvent.ParticipantDisconnected, refresh)
        .on(RoomEvent.TrackSubscribed, refresh)
        .on(RoomEvent.TrackUnsubscribed, refresh)
        .on(RoomEvent.LocalTrackPublished, refresh)
        .on(RoomEvent.LocalTrackUnpublished, refresh)
        .on(RoomEvent.TrackMuted, refresh)
        .on(RoomEvent.TrackUnmuted, refresh)
        .on(RoomEvent.ActiveSpeakersChanged, refresh)
        .on(RoomEvent.ConnectionQualityChanged, refresh)
        .on(RoomEvent.ConnectionStateChanged, refresh)
        .on(RoomEvent.AudioPlaybackStatusChanged, refresh)
        .on(RoomEvent.Disconnected, () => {
          if (current.current === next) {
            reset();
            setError("Call disconnected. Check your devices and join again.");
          }
        });
      setPreview([]);
      setRoom(next);
      setBusy(false);
    } catch {
      if (attempt !== generation.current) {
        await next.disconnect();
        return;
      }
      reset();
      setError(
        "Could not join. Check your connection, sharing permissions and admission, then retry.",
      );
    }
  }
  async function toggle(device: Device) {
    if (!me) return;
    setBusy(true);
    setError("");
    try {
      if (device === "screen") await me.setScreenShareEnabled(!has(device), screen);
      if (device === "camera") await me.setCameraEnabled(!has(device), video);
      if (device === "microphone") await me.setMicrophoneEnabled(!has(device));
      if (current.current !== room) {
        for (const pub of me.trackPublications.values()) pub.track?.stop();
        return;
      }
      refresh();
    } catch {
      setError(
        "Could not change " + requirements[device].toLowerCase() + ". Check browser permissions.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel space-y-4 p-4 sm:p-6" aria-label="Video interview">
      {!room ? (
        <div className="grid items-center gap-6 md:grid-cols-2">
          <div className="relative grid aspect-video place-items-center overflow-hidden rounded-xl bg-black/50">
            {cam ? (
              <Media track={cam} local />
            ) : (
              <VideoOff size={32} className="text-muted-foreground" />
            )}
            <span className="absolute bottom-3 left-3 rounded bg-black/80 px-2 py-1 text-xs">
              Only you can see this preview
            </span>
          </div>
          <div className="space-y-4">
            <h2 className="section-title">Check your devices</h2>
            <p className="description">
              Your audio and video go through LiveKit when you join. This room does not record
              calls.
            </p>
            <div className="flex flex-wrap gap-5">
              {(["camera", "microphone"] as const).map((d) => (
                <label key={d} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    className="accent-primary"
                    checked={d === "camera" ? camera : microphone}
                    disabled={busy}
                    onChange={(e) => {
                      reset();
                      (d === "camera" ? setCamera : setMicrophone)(e.target.checked);
                    }}
                  />
                  {requirements[d]}
                </label>
              ))}
            </div>
            {mic && <MicLevel track={mic} />}
            {needed.length > 0 && (
              <p className="text-sm">Required · {needed.map((d) => requirements[d]).join(", ")}</p>
            )}
            <div className="flex flex-wrap gap-2">
              {(camera || microphone) && (
                <Button variant="outline" disabled={busy} onClick={testDevices}>
                  {preview.length ? "Recheck devices" : "Check devices"}
                </Button>
              )}
              <Button
                disabled={
                  busy ||
                  missing.some((d) => d !== "screen") ||
                  (camera && !cam) ||
                  (microphone && !mic)
                }
                onClick={join}
              >
                {needed.includes("screen") ? (!fullscreen && !fullscreenHint ? "Enter fullscreen to continue" : "Share screen and join") : "Join video"}
              </Button>
              {(preview.length > 0 || busy) && (
                <Button variant="ghost" onClick={reset}>
                  Cancel
                </Button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <h2 className="section-title">Video interview · {people.length}/6</h2>
            <span role="status" className="flex items-center gap-2">
              <Signal size={16} className="text-primary" />
              {connected
                ? "Connected · " + room.localParticipant.connectionQuality
                : "Reconnecting…"}
            </span>
          </div>
          {!fullscreen && <Button variant="outline" onClick={enterFullscreen}>Enter fullscreen</Button>}
          {connected && <BrowserMonitoring room={room} seat={view.seat} />}
          {sharing.map((p) => (
            <Tile key={p.identity} person={p} share />
          ))}
          <div
            className={
              "grid gap-3 " +
              (people.length > 2 ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2")
            }
          >
            {people.map((p) => (
              <Tile key={p.identity} person={p} />
            ))}
          </div>
          {people
            .filter((p) => !p.isLocal)
            .flatMap((p) =>
              Array.from(p.audioTrackPublications.values()).map((pub) =>
                pub.track ? <Media key={pub.trackSid} track={pub.track} /> : null,
              ),
            )}
          {!room.canPlaybackAudio && (
            <Button
              onClick={() =>
                room.startAudio().catch(() => setError("Allow audio playback in your browser."))
              }
            >
              Enable sound
            </Button>
          )}
          {missing.length > 0 && (
            <p role="alert">
              The host requires {missing.map((d) => requirements[d].toLowerCase()).join(", ")}.
              Enable the missing devices or leave video.
            </p>
          )}
          <div className="flex flex-wrap justify-center gap-2">
            {devices.map((d) => (
              <Button
                key={d}
                disabled={busy || !connected}
                aria-pressed={has(d)}
                variant={has(d) ? "secondary" : "outline"}
                onClick={() => toggle(d)}
              >
                {d === "screen" ? (
                  <MonitorUp />
                ) : d === "camera" ? (
                  has(d) ? (
                    <Video />
                  ) : (
                    <VideoOff />
                  )
                ) : has(d) ? (
                  <Mic />
                ) : (
                  <MicOff />
                )}
                {d === "camera"
                  ? has(d)
                    ? "Camera off"
                    : "Camera on"
                  : d === "microphone"
                    ? has(d)
                      ? "Mute"
                      : "Unmute"
                    : has(d)
                      ? "Stop sharing"
                      : "Share screen"}
              </Button>
            ))}
            <Button variant="destructive" onClick={reset}>
              <PhoneOff />
              Leave video
            </Button>
          </div>
        </>
      )}
      {fullscreenHint && <p role="status">{fullscreenHint}</p>}
      {error && (
        <p className="text-sm" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
