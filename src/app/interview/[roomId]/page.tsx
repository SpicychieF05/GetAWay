import { Lobby } from "@/components/rooms/Lobby";

import { CandidateFlow } from "@/components/interview/CandidateFlow";
import { InterviewerView } from "@/components/interview/InterviewerView";

export default async function InterviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ roomId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { roomId } = await params;
  if (process.env.NODE_ENV !== "development" || process.env.NEXT_PUBLIC_LOCAL_PREVIEW !== "true")
    return <Lobby key={roomId} id={roomId} />;
  const { view } = await searchParams;

  if (view === "interviewer") {
    return <InterviewerView roomId={roomId} />;
  }

  // Default to candidate view
  return <CandidateFlow roomId={roomId} />;
}
