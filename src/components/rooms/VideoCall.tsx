"use client";

import { useEffect, useReducer, useRef, useState, type ReactNode } from "react";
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
import {
  Pin,
  PinOff,
  Mic,
  MicOff,
  Video,
  VideoOff,
  SwitchCamera,
  MonitorUp,
  PhoneOff,
  Signal,
  Users,
  X,
  Settings,
  Maximize,
  Minimize,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { type RoomView, requirements } from "@/lib/rooms";
import { Speaker } from "./Speaker";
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
        "absolute inset-0 size-full " + "object-contain" + (local && !share ? " -scale-x-100" : "")
      }
    />
  );
}

function Tile({
  person,
  share,
  pinned,
  onPin,
  onMute,
}: {
  person: Participant;
  share: boolean;
  pinned: boolean;
  onPin: () => void;
  onMute?: () => void;
}) {
  const publication = person.getTrackPublication(
    share ? Track.Source.ScreenShare : Track.Source.Camera,
  );
  const track = publication?.track;
  const name = person.name || "Participant";
  return (
    <div
      className={
        "relative grid min-h-0 min-w-0 place-items-center overflow-hidden rounded-2xl bg-[#191d23] " +
        (person.isSpeaking && !share ? "ring-2 ring-primary" : "")
      }
    >
      <div className="absolute top-2 right-2 z-10 flex gap-1">
        {onMute && !share && !person.isLocal && person.isMicrophoneEnabled && (
          <button
            className="rounded-full bg-black/75 p-2 hover:bg-red-700"
            aria-label={"Mute " + name}
            title={"Mute " + name}
            onClick={onMute}
          >
            <MicOff size={17} />
          </button>
        )}
        <button
          aria-label={
            (pinned ? "Unpin " : "Pin ") +
            (person.isLocal ? "your" : name) +
            (share ? " screen" : " camera")
          }
          title={pinned ? "Unpin" : "Pin for me"}
          aria-pressed={pinned}
          className="rounded-full bg-black/75 p-2 hover:bg-black aria-pressed:bg-primary aria-pressed:text-black"
          onClick={onPin}
        >
          {pinned ? <PinOff size={17} /> : <Pin size={17} />}
        </button>
      </div>
      {track && !publication.isMuted ? (
        <Media track={track} local={person.isLocal} share={share} />
      ) : (
        <span className="grid size-16 place-items-center rounded-full bg-[#cbbfff] text-3xl font-semibold text-[#241e32]">
          {name.slice(0, 1).toUpperCase()}
        </span>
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
const video = { resolution: VideoPresets.h720.resolution };
const screen = { audio: false, resolution: { width: 1280, height: 720, frameRate: 10 } };

export default function VideoCall({
  view,
  guestKey,
  children,
  onEnd,
  ending,
  warning,
  remaining,
  message,
}: {
  view: RoomView;
  guestKey?: string;
  children: ReactNode;
  onEnd: () => void;
  ending: boolean;
  warning: string;
  remaining: string;
  message: string;
}) {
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
  const [pin, setPin] = useState("");
  const tiles = [
    ...sharing.map((person) => ({ person, share: true, key: "screen-" + person.identity })),
    ...people.map((person) => ({ person, share: false, key: "camera-" + person.identity })),
  ];
  const focus = tiles.find((tile) => tile.key === pin) ?? (sharing.length ? tiles[0] : undefined);
  function renderTile(tile: (typeof tiles)[number]) {
    return (
      <Tile
        key={tile.key}
        person={tile.person}
        share={tile.share}
        pinned={tile.key === pin}
        onPin={() => setPin(pin === tile.key ? "" : tile.key)}
        onMute={
          view.host
            ? async () => {
                setError("");
                try {
                  await requestRoom("mute", {
                    id: view.id,
                    target: tile.person.identity,
                    mediaId: view.mediaId,
                  });
                } catch (err) {
                  setError((err as Error).message);
                }
              }
            : undefined
        }
      />
    );
  }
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
      setFullscreenHint(
        "This browser could not enter fullscreen. You can continue the call or use your browser's fullscreen control.",
      );
    }
  }
  useEffect(() => {
    const changed = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);
  function release() {
    if (ownsFullscreen.current && document.fullscreenElement)
      void document.exitFullscreen().catch(() => {});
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
  useEffect(() => {
    if (!room || !candidate) return;
    // OS capture tools can intercept these keys before a browser receives them.
    const cover = document.createElement("dialog");
    cover.style.cssText =
      "position:fixed;inset:0;margin:0;border:none;padding:0;max-width:none;max-height:none;width:100vw;height:100dvh;background:black";
    document.body.append(cover);
    let timer: ReturnType<typeof setTimeout>;
    const block = (event: MouseEvent) => event.preventDefault();
    function protect(event: KeyboardEvent) {
      if (
        event.key !== "PrintScreen" &&
        event.code !== "PrintScreen" &&
        !(
          event.shiftKey &&
          ((event.metaKey && event.code === "KeyS") || (event.ctrlKey && event.code === "KeyA"))
        )
      )
        return;
      event.preventDefault();
      if (!cover.open) cover.showModal();
      clearTimeout(timer);
      timer = setTimeout(() => cover.close(), 1800);
    }
    document.addEventListener("contextmenu", block, true);
    window.addEventListener("keydown", protect, true);
    window.addEventListener("keyup", protect, true);
    return () => {
      clearTimeout(timer);
      cover.remove();
      document.removeEventListener("contextmenu", block, true);
      window.removeEventListener("keydown", protect, true);
      window.removeEventListener("keyup", protect, true);
    };
  }, [room, candidate]);
  const waitingCount =
    (view.host?.waiting.length ?? 0) + (view.host?.panel.filter((p) => p.held).length ?? 0);
  const settings = useRef<HTMLDialogElement>(null);
  function showSettings(people = false) {
    const dialog = settings.current;
    if (!dialog) return;
    dialog.showModal();
    dialog.scrollTop = 0;
    if (people) {
      const section = waitingCount || view.locked ? "#room-people" : "#room-invites";
      dialog.querySelector(section)?.scrollIntoView({ block: "start" });
    }
  }
  const [available, setAvailable] = useState<MediaDeviceInfo[]>([]);
  const [selected, setSelected] = useState({ camera: "", microphone: "" });
  useEffect(() => {
    const media = navigator.mediaDevices;
    if (!media?.enumerateDevices) return;
    let active = true;
    const update = () =>
      void media
        .enumerateDevices()
        .then((list) => {
          if (!active) return;
          setAvailable(list);
          setSelected((last) => {
            const next = { ...last };
            for (const key of ["camera", "microphone"] as const) {
              if (!list.some((d) => d.deviceId === last[key])) next[key] = "";
            }
            return next;
          });
        })
        .catch(() => {});
    update();
    media.addEventListener?.("devicechange", update);
    return () => {
      active = false;
      media.removeEventListener?.("devicechange", update);
    };
  }, [preview, room, camera, microphone, me?.isCameraEnabled, me?.isMicrophoneEnabled]);
  useEffect(() => {
    if (!room) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = old;
    };
  }, [room]);
  const cameraOptions = (id: string) => ({ ...video, ...(id ? { deviceId: { exact: id } } : {}) });
  const audioOptions = (id: string) => (id ? { deviceId: { exact: id } } : {});
  async function switchInput(key: "camera" | "microphone", deviceId: string) {
    const next = { ...selected, [key]: deviceId };
    if (!room) {
      setSelected(next);
      if (preview.length) await testDevices(next);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const success = await room.switchActiveDevice(
        key === "camera" ? "videoinput" : "audioinput",
        deviceId,
      );
      if (!success) throw new Error();
      setSelected(next);
    } catch {
      setError("Could not switch devices. Check permissions or choose another input.");
    } finally {
      setBusy(false);
    }
  }
  const cameras = available.filter((device) => device.kind === "videoinput" && device.deviceId);
  const activeCamera =
    me?.getTrackPublication(Track.Source.Camera)?.track?.mediaStreamTrack.getSettings().deviceId ||
    selected.camera;
  const inputs = (
    <div className="grid min-w-0 gap-3">
      {(["camera", "microphone"] as const).map((key) => {
        const choices = available.filter(
          (d) => d.deviceId && d.kind === (key === "camera" ? "videoinput" : "audioinput"),
        );
        const track =
          me?.getTrackPublication(sources[key])?.track ?? (key === "camera" ? cam : mic);
        const current = selected[key] || track?.mediaStreamTrack.getSettings().deviceId;
        const value = choices.find((d) => d.deviceId === current)?.deviceId ?? "";
        return (
          <label key={key} className="grid min-w-0 gap-2 text-sm">
            <span className="flex items-center gap-2">
              {key === "camera" ? <Video size={16} /> : <Mic size={16} />}
              {requirements[key]} input
            </span>
            <select
              className="h-11 w-full min-w-0 truncate rounded-xl border bg-[#17191d] px-3 text-white"
              disabled={busy || !choices.length}
              value={value}
              onChange={(e) => switchInput(key, e.target.value)}
            >
              {!value && (
                <option value="" disabled>
                  Browser default
                </option>
              )}
              {choices.map((d, i) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || requirements[key] + " " + (i + 1)}
                </option>
              ))}
            </select>
          </label>
        );
      })}
      {!available.some((d) => d.label) && (
        <p className="text-xs text-muted-foreground">
          Allow access during the device check to see input names.
        </p>
      )}
    </div>
  );
  async function testDevices(choice = selected) {
    reset();
    setBusy(true);
    const attempt = generation.current;
    try {
      const result = await createLocalTracks({
        audio: microphone ? audioOptions(choice.microphone) : false,
        video: camera ? cameraOptions(choice.camera) : false,
      });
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
        candidate
          ? "Check camera and microphone access in your browser, then retry. You can turn off optional devices."
          : "Preview unavailable. You can still join with your camera and microphone off.",
      );
    } finally {
      if (attempt === generation.current) setBusy(false);
    }
  }
  async function join() {
    setBusy(true);
    setError("");
    const attempt = generation.current;
    const next = new Room({
      adaptiveStream: true,
      dynacast: true,
      videoCaptureDefaults: cameraOptions(selected.camera),
      audioCaptureDefaults: audioOptions(selected.microphone),
    });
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
      const { url, token } = await requestRoom(
        "video",
        {
          id: view.id,
          sessionId: view.sessionId,
          mediaId: view.mediaId,
        },
        guestKey,
      );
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
        .on(RoomEvent.MediaDevicesError, () =>
          setError("Input unavailable. Open Settings to choose another device."),
        )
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
      if (device === "camera")
        await me.setCameraEnabled(!has(device), cameraOptions(selected.camera));
      if (device === "microphone")
        await me.setMicrophoneEnabled(!has(device), audioOptions(selected.microphone));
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
    <>
      <section
        className={
          room
            ? "live-gallery fixed inset-0 z-50 flex h-dvh flex-col overflow-hidden bg-[#0c0e11] text-white"
            : "panel space-y-4 p-4 sm:p-6"
        }
        aria-label="Video interview"
      >
        {!room ? (
          <div className="grid items-center gap-6 md:grid-cols-2">
            <div className="relative grid aspect-video place-items-center overflow-hidden rounded-2xl bg-[#0c0e11]">
              {cam ? (
                <Media track={cam} local />
              ) : (
                <VideoOff size={32} className="text-muted-foreground" />
              )}
              <span className="absolute bottom-3 left-3 rounded bg-black/80 px-2 py-1 text-xs">
                Only you can see this preview
              </span>
            </div>
            <div className="min-w-0 space-y-4">
              <h2 className="text-2xl font-semibold tracking-tight">
                {candidate ? "Check your devices" : "Ready to join"}
              </h2>
              {!candidate && (
                <p className="description">
                  {preview.length
                    ? "Join with your preview devices, or cancel the preview to join with both off."
                    : "You can join before any candidate arrives. Your camera and microphone will stay off until you turn them on in the call or check them below."}
                </p>
              )}
              <p className="description">
                Your audio and video go through LiveKit when you join. This room does not record
                calls.
              </p>
              {!candidate && (
                <p className="text-sm font-medium text-primary">Optional device preview</p>
              )}
              <div className="flex flex-wrap gap-5">
                {(["camera", "microphone"] as const).map((d) => (
                  <label
                    key={d}
                    className="flex items-center gap-2 rounded-full border px-4 py-2 has-checked:border-primary/50 has-checked:bg-primary/10"
                  >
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
              {inputs}
              {mic && <MicLevel key={selected.microphone} track={mic} />}
              {needed.length > 0 && (
                <p className="text-sm">
                  Required · {needed.map((d) => requirements[d]).join(", ")}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {(camera || microphone) && (
                  <Button variant="outline" disabled={busy} onClick={() => testDevices()}>
                    {preview.length ? "Recheck devices" : "Check devices"}
                  </Button>
                )}
                <Button
                  disabled={
                    busy ||
                    missing.some((d) => d !== "screen") ||
                    (candidate && ((camera && !cam) || (microphone && !mic)))
                  }
                  onClick={join}
                >
                  {needed.includes("screen")
                    ? !fullscreen && !fullscreenHint
                      ? "Enter fullscreen to continue"
                      : "Share screen and join"
                    : "Join video"}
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
            <header className="flex flex-wrap items-center gap-2 border-b border-white/10 px-3 py-3 sm:px-6">
              <Signal size={18} className="text-primary" />
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-semibold">{view.title}</h2>
                <span role="status" className="text-xs text-muted-foreground">
                  {connected
                    ? "Connected · " + room.localParticipant.connectionQuality
                    : "Reconnecting…"}
                </span>
              </div>
              {connected && candidate && <BrowserMonitoring room={room} seat={view.seat} />}
              <span title="Time remaining" className="text-xs tabular-nums text-primary sm:text-sm">
                {remaining}
              </span>
              {view.host ? (
                <button
                  aria-label="People"
                  title="Invite and admit candidates"
                  className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-xs hover:bg-white/20"
                  onClick={() => showSettings(true)}
                >
                  <Users size={16} />
                  People <span>{people.length}/6</span>
                  {!!waitingCount && (
                    <span
                      className="rounded-full bg-primary px-2 py-1 text-primary-foreground"
                      role="status"
                    >
                      {waitingCount} waiting
                    </span>
                  )}
                </button>
              ) : (
                <span className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-xs">
                  <Users size={16} />
                  <span>
                    <span className="sr-only">Video interview · </span>
                    {people.length}/6
                  </span>
                </span>
              )}
              <button
                className="rounded-full p-2 hover:bg-white/10"
                aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                onClick={() => (fullscreen ? document.exitFullscreen() : enterFullscreen())}
              >
                {fullscreen ? <Minimize size={19} /> : <Maximize size={19} />}
              </button>
            </header>
            {warning && (
              <p
                role="status"
                className="absolute top-16 left-1/2 z-20 -translate-x-1/2 rounded-xl bg-amber-200 px-4 py-2 text-center text-sm font-medium text-black pointer-events-none"
              >
                {warning}
              </p>
            )}
            <div
              className={
                "grid min-h-0 flex-1 gap-2 p-2 sm:gap-3 sm:p-4 " +
                (focus && tiles.length > 1
                  ? "grid-rows-[minmax(0,1fr)_24%] lg:grid-cols-[minmax(0,1fr)_22%] lg:grid-rows-1"
                  : "")
              }
            >
              {focus ? (
                <>
                  {renderTile(focus)}
                  {tiles.length > 1 && (
                    <div className="grid min-h-0 min-w-0 grid-flow-col auto-cols-[minmax(150px,1fr)] gap-2 overflow-auto p-1 lg:grid-flow-row lg:auto-rows-[minmax(140px,1fr)] lg:grid-cols-1">
                      {tiles.filter((t) => t !== focus).map(renderTile)}
                    </div>
                  )}
                </>
              ) : (
                <div
                  className={
                    "grid min-h-0 min-w-0 auto-rows-fr gap-2 sm:gap-3 " +
                    (people.length > 4
                      ? "grid-cols-2 lg:grid-cols-3"
                      : people.length > 2
                        ? "grid-cols-2"
                        : people.length === 2
                          ? "landscape:grid-cols-2"
                          : "")
                  }
                >
                  {tiles.map(renderTile)}
                </div>
              )}
            </div>

            <dialog
              ref={settings}
              aria-label="Call settings"
              className="m-auto max-h-[88dvh] w-[94vw] max-w-2xl overflow-auto rounded-3xl border bg-[#191c20] text-white shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
              onClick={(e) => {
                if (e.target === e.currentTarget) settings.current?.close();
              }}
            >
              <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-[#191c20] px-6 py-4">
                <h2 className="flex items-center gap-3 text-xl font-semibold">
                  <Settings size={20} className="text-primary" />
                  Call settings
                </h2>
                <button
                  className="rounded-full bg-white/10 p-2"
                  aria-label="Close settings"
                  onClick={() => settings.current?.close()}
                >
                  <X size={18} />
                </button>
              </div>
              <div className="space-y-4 p-4 sm:p-6">
                {inputs}
                {!candidate && <Speaker room={room} devices={available} />}
                {(error || message) && (
                  <p role="alert" className="text-orange-200">
                    {error || message}
                  </p>
                )}
                {connected && view.seat === "host" && (
                  <BrowserMonitoring room={room} seat={view.seat} />
                )}
                {children}
                {view.host && (
                  <Button variant="outline" onClick={reset}>
                    Leave video
                  </Button>
                )}
              </div>
            </dialog>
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
              <p className="px-4 py-1 text-center text-sm text-amber-200" role="alert">
                The host requires {missing.map((d) => requirements[d].toLowerCase()).join(", ")}.
                Enable the missing devices or leave video.
              </p>
            )}
            <div className="flex flex-wrap items-center justify-center gap-1 border-t bg-[#16191e] px-1 py-2 pb-[max(.5rem,env(safe-area-inset-bottom))] sm:gap-4 sm:py-3">
              {cameras.length > 1 && (
                <label className="relative flex min-h-14 min-w-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] hover:bg-white/10 focus-within:ring-2 focus-within:ring-primary sm:min-w-24 sm:text-xs">
                  <SwitchCamera />
                  Switch camera
                  <select
                    aria-label="Switch camera"
                    disabled={!connected || busy}
                    className="absolute inset-0 size-full cursor-pointer opacity-0"
                    value={cameras.some((c) => c.deviceId === activeCamera) ? activeCamera : ""}
                    onChange={(e) => switchInput("camera", e.target.value)}
                  >
                    <option value="" disabled>
                      Choose camera
                    </option>
                    {cameras.map((device, i) => (
                      <option key={device.deviceId} value={device.deviceId}>
                        {device.label || "Camera " + (i + 1)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {devices.map((d) => (
                <button
                  className="flex min-h-14 min-w-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] hover:bg-white/10 disabled:opacity-50 sm:min-w-24 sm:text-xs"
                  key={d}
                  disabled={busy || !connected}
                  aria-pressed={has(d)}
                  onClick={() => toggle(d)}
                >
                  {d === "screen" ? (
                    <MonitorUp className={has(d) ? "text-primary" : ""} />
                  ) : d === "camera" ? (
                    has(d) ? (
                      <Video />
                    ) : (
                      <VideoOff className="text-red-400" />
                    )
                  ) : has(d) ? (
                    <Mic />
                  ) : (
                    <MicOff className="text-red-400" />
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
                </button>
              ))}
              <button
                className="flex min-h-14 min-w-14 flex-col items-center justify-center gap-1 rounded-xl text-[10px] hover:bg-white/10 sm:min-w-24 sm:text-xs"
                onClick={() => showSettings()}
              >
                <Settings />
                Settings
              </button>
              <button
                className="flex min-h-14 min-w-14 flex-col items-center justify-center gap-1 rounded-xl bg-red-600 px-2 text-[10px] font-semibold hover:bg-red-500 sm:min-w-24 sm:text-xs"
                disabled={ending}
                onClick={view.host ? onEnd : reset}
              >
                <PhoneOff />
                {view.host ? "End session" : "Leave video"}
              </button>
            </div>
          </>
        )}
        {fullscreenHint && <p role="status">{fullscreenHint}</p>}
        {(error || (room && message)) && (
          <p className="text-sm" role="alert">
            {error || message}
          </p>
        )}
      </section>
      {!room && children}
    </>
  );
}
