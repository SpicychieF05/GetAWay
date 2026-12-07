"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useWebRTC } from "@/hooks/useWebRTC";
import { LiveRoom } from "./LiveRoom";
import { Button } from "@/components/ui/button";
import { MonitorUp, AlertCircle, Copy, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useMockStore } from "@/store/mockStore";

export function InterviewerView({ roomId }: { roomId: string }) {
  const router = useRouter();
  const room = useMockStore((state) => state.rooms[roomId]);
  const call = useWebRTC(roomId, "interviewer");
  const [verified, setVerified] = useState(false);
  const [screenShare, setScreenShare] = useState(false);
  const screenTrackRef = useRef<MediaStreamTrack | null>(null);
  const [trustScore, setTrustScore] = useState(95);

  // Simulate trust score shifting
  useEffect(() => {
    const interval = setInterval(() => {
      setTrustScore((prev) => Math.min(100, Math.max(0, prev + Math.floor(Math.random() * 5) - 2)));
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const getTrustColor = (s: number) =>
    s > 80 ? "text-primary" : s > 60 ? "text-yellow-500" : "text-destructive";

  const triggerWarning = () => {
    setTrustScore((p) => Math.max(0, p - 15));
    toast("Simulated warning added to the local score");
  };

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
    toast("Leaving room...");
    setTimeout(() => router.push("/recruiter/sessions"), 1000);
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
          <span className="mr-auto text-xs text-muted-foreground">
            Simulated trust score <span className={getTrustColor(trustScore)}>{trustScore}%</span>
          </span>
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
          <div className="order-first flex w-full justify-center gap-2 sm:order-none sm:w-auto sm:border-l sm:pl-3">
            <Button variant="outline" className="h-11" onClick={triggerWarning}>
              <AlertCircle />
              Issue warning
            </Button>
            <Button
              variant="secondary"
              className="h-11"
              aria-pressed={verified}
              onClick={() => setVerified(!verified)}
              title="Only visible to you in this call"
            >
              <CheckCircle2 />
              {verified ? "Verified locally" : "Mark verified"}
            </Button>
          </div>
        </>
      }
    />
  );
}
