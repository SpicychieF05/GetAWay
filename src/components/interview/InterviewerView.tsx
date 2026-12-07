"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useWebRTC } from "@/hooks/useWebRTC";
import { LiveRoom } from "./LiveRoom";
import { Button } from "@/components/ui/button";
import { MonitorUp, Copy } from "lucide-react";
import { toast } from "sonner";
import { useLocalWorkspace } from "@/store/localWorkspace";

export function InterviewerView({ roomId }: { roomId: string }) {
  const router = useRouter();
  const room = useLocalWorkspace((state) => state.rooms[roomId]);
  const call = useWebRTC(roomId, "interviewer");
  const [screenShare, setScreenShare] = useState(false);
  const screenTrackRef = useRef<MediaStreamTrack | null>(null);
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Interviewer link copied");
    } catch {
      toast.error("Copy the interviewer link from your address bar");
    }
  };

  useEffect(
    () => () => {
      screenTrackRef.current?.stop();
    },
    [],
  );

  const handleLeave = async () => {
    // Stop screen share if active
    screenTrackRef.current?.stop();
    call.hangup();
    await call.cleanupSignal();
    router.push("/recruiter/sessions");
  };

  const toggleScreenShare = async () => {
    if (screenShare) {
      // Stop sharing
      screenTrackRef.current?.stop();
      screenTrackRef.current = null;
      setScreenShare(false);
      return;
    }
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const track = displayStream.getVideoTracks()[0];
      screenTrackRef.current = track;
      setScreenShare(true);
      // Auto-reset when user clicks "Stop sharing" in the browser
      track.onended = () => {
        screenTrackRef.current = null;
        setScreenShare(false);
      };
    } catch {
      // User cancelled or permission denied — silently ignore
    }
  };

  return (
    <LiveRoom
      roomId={roomId}
      call={call}
      onLeave={handleLeave}
      peer={room?.candidate?.name || "the candidate"}
      sharing={screenShare}
      actions={
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-4">
          <Button variant="outline" size="sm" onClick={copyLink}>
            <Copy />
            Copy interviewer link
          </Button>
        </div>
      }
      tools={
        <>
          <Button
            variant={screenShare ? "default" : "secondary"}
            size="icon"
            className="size-11"
            aria-label={screenShare ? "Stop screen capture" : "Share screen"}
            onClick={toggleScreenShare}
          >
            <MonitorUp />
          </Button>
        </>
      }
    />
  );
}
