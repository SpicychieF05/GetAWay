import type { ReactNode } from "react";
import { AlertCircle, Mic, MicOff, PhoneOff, Video, VideoOff } from "lucide-react";
import { Brand, RoomId } from "@/components/Brand";
import { Button } from "@/components/ui/button";
import type { useWebRTC } from "@/hooks/useWebRTC";
import { VideoElement } from "./VideoElement";

interface LiveRoomProps {
  roomId: string;
  call: ReturnType<typeof useWebRTC>;
  peer: string;
  onLeave: () => void;
  actions?: ReactNode;
  tools?: ReactNode;
  sharing?: boolean;
}

export function LiveRoom({ roomId, call, peer, onLeave, actions, tools, sharing }: LiveRoomProps) {
  const { localStream, remoteStream, connectionState, micOn, camOn, toggleMic, toggleCam } = call;
  const denied = connectionState === "denied";
  const pending = connectionState === "requesting-media" || connectionState === "idle";
  const connected = connectionState === "connected";
  const hasVideo = remoteStream && remoteStream.getTracks().length > 0;

  if (connectionState === "unconfigured") {
    return (
      <main className="grid min-h-dvh place-items-center p-4">
        <section className="panel max-w-md space-y-4 p-8">
          <RoomId id={roomId} />
          <h1 className="text-2xl font-medium">Local call setup required</h1>
          <p className="description">
            Start the Firestore emulator and enable local signaling in development to test this
            call. Setup instructions are in the project README.
          </p>
        </section>
      </main>
    );
  }

  if (denied || connectionState === "failed") {
    return (
      <main className="grid min-h-dvh place-items-center p-4">
        <section className="panel w-full max-w-md space-y-6 p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <AlertCircle className="text-destructive" />
            <RoomId id={roomId} />
          </div>
          <div>
            <h1 className="text-2xl font-medium tracking-tight">
              {denied ? "Camera or microphone blocked" : "Couldn’t connect to the room"}
            </h1>
            <p className="description">
              {denied
                ? "Allow camera and microphone access in your browser settings, then try again."
                : "Check your network and devices. If you’re using a VPN, try a different connection."}
            </p>
          </div>
          <Button onClick={() => window.location.reload()}>Try again</Button>
        </section>
      </main>
    );
  }

  return (
    <main className="flex h-dvh min-h-[420px] flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 flex-wrap items-center gap-4">
          <span className="hidden sm:flex">
            <Brand />
          </span>
          <RoomId id={roomId} />
          <h1 className="flex items-center gap-2 text-[13px]">
            <span
              className={`size-2 rounded-full ${connected ? "bg-primary" : "bg-muted-foreground"}`}
            />
            {connected ? "Connected" : pending ? "Device check" : "Connecting"}
          </h1>
        </div>
        {actions}
      </header>
      <section
        aria-label="Interview video"
        className="relative mx-2 flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-2xl border bg-[#0b0c0d] sm:mx-5"
      >
        {hasVideo ? (
          <VideoElement stream={remoteStream} className="size-full object-contain" />
        ) : (
          <div role="status" className="max-w-sm px-6 text-center [@media(max-height:540px)]:pr-28">
            <Video className="mx-auto mb-4 text-primary" size={28} />
            <h2 className="section-title wrap-anywhere">
              {pending ? "Check your devices" : `Waiting for ${peer}`}
            </h2>
            <p className="description">
              {pending
                ? "Allow access to your camera and microphone in the browser"
                : "The video will appear here when the connection is ready"}
            </p>
          </div>
        )}
        {hasVideo && (
          <p className="absolute bottom-4 left-4 max-w-[50%] truncate rounded-md bg-black/75 px-3 py-1 text-xs">
            {peer}
          </p>
        )}
        {sharing && (
          <p
            role="status"
            className="absolute top-4 left-4 rounded-md bg-primary px-3 py-2 text-primary-foreground"
          >
            Screen capture active
          </p>
        )}
        <div className="absolute right-3 bottom-3 aspect-video w-28 overflow-hidden rounded-xl border bg-card sm:right-5 sm:bottom-5 sm:w-48 lg:w-60 [@media(max-height:540px)]:w-24">
          {localStream && camOn ? (
            <VideoElement stream={localStream} muted className="size-full object-cover" />
          ) : (
            <div className="grid size-full place-items-center text-muted-foreground">
              <VideoOff size={18} />
            </div>
          )}
          <span className="absolute bottom-1 left-1 rounded bg-black/75 px-2 py-1 text-xs">
            You
          </span>
        </div>
      </section>
      <div
        role="group"
        aria-label="Call controls"
        className="flex flex-wrap items-center justify-center gap-2 p-4 sm:gap-3 sm:p-5"
      >
        <Button
          variant={micOn ? "secondary" : "destructive"}
          size="icon"
          className="size-11"
          aria-label={micOn ? "Mute microphone" : "Unmute microphone"}
          onClick={toggleMic}
        >
          {micOn ? <Mic /> : <MicOff />}
        </Button>
        <Button
          variant={camOn ? "secondary" : "destructive"}
          size="icon"
          className="size-11"
          aria-label={camOn ? "Turn camera off" : "Turn camera on"}
          onClick={toggleCam}
        >
          {camOn ? <Video /> : <VideoOff />}
        </Button>
        {tools}
        <Button className="h-11 bg-[#bd3a3a] px-4 text-white hover:bg-[#a63232]" onClick={onLeave}>
          <PhoneOff />
          {actions ? "Leave" : "End interview"}
        </Button>
      </div>
    </main>
  );
}
