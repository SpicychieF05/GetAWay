import { Lobby } from "@/components/rooms/Lobby";

export default async function InterviewPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  return <Lobby key={roomId} id={roomId} />;
}
