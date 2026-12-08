"use client";
import { Rooms } from "@/components/rooms/Rooms";
import { preview } from "@/lib/firebase/accounts";

import dynamic from "next/dynamic";
import { RoomId } from "@/components/Brand";
import { Metrics, PageHeader } from "@/components/recruiter/Workspace";
import { useLocalWorkspace } from "@/store/localWorkspace";

const SessionsChart = dynamic(
  () => import("@/components/recruiter/SessionsChart").then((m) => m.SessionsChart),
  {
    ssr: false,
    loading: () => (
      <p role="status" className="py-16 text-center text-muted-foreground">
        Loading session activity…
      </p>
    ),
  },
);

export default function AnalyticsPage() {
  const rooms = useLocalWorkspace((state) => state.rooms);
  if (!preview) return <Rooms mode="analytics" />;
  const list = Object.values(rooms).sort((a, b) => b.createdAt - a.createdAt);
  return (
    <>
      <PageHeader title="Analytics" />
      <Metrics rooms={list} last={list.length ? <RoomId id={list[0].roomId} /> : "—"} />
      <section className="panel space-y-4 p-4 sm:p-6">
        <h2 className="section-title">Session volume</h2>
        <SessionsChart rooms={list} />
      </section>
    </>
  );
}
