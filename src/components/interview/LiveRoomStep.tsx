"use client";

import { useRouter } from "next/navigation";
import { useWebRTC } from "@/hooks/useWebRTC";
import { LiveRoom } from "./LiveRoom";

export function LiveRoomStep({ roomId }: { roomId: string }) {
  const router = useRouter();
  const call = useWebRTC(roomId, "candidate");

  return (
    <LiveRoom
      roomId={roomId}
      call={call}
      peer="the interviewer"
      onLeave={() => {
        call.hangup();
        router.push("/thankyou");
      }}
    />
  );
}
