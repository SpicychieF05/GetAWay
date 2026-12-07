"use client";

import { useMemo, use, useState } from "react";
import { Brand, RoomId } from "@/components/Brand";
import { useMockStore } from "@/store/mockStore";
import { Button, buttonVariants } from "@/components/ui/button";
import { Download, ArrowLeft, Loader2, FileX } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

/* ─── helpers ──────────────────────────────────────────────────────────── */

function formatTs(ts: number): string {
  return new Date(ts).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

type TimelineItem = { time: string; event: string; type: "info" | "success" | "warning" };

/* ─── page ──────────────────────────────────────────────────────────────── */

export default function ReportPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = use(params);
  const rooms = useMockStore((state) => state.rooms);
  const [isExporting, setIsExporting] = useState(false);

  const room = rooms[roomId];

  // Only room creation has a timestamp in the local session store.
  const timeline = useMemo<TimelineItem[]>(() => {
    if (!room) return [];
    const events: TimelineItem[] = [];

    // Room created
    events.push({ time: formatTs(room.createdAt), event: "Interview room created", type: "info" });

    // Candidate onboarded
    if (room.candidate) {
      events.push({
        time: "—",
        event: `Candidate onboarded — ${room.candidate.name} (${room.candidate.role})`,
        type: "success",
      });
    }

    // Session-level alerts
    room.sessions.forEach((session) => {
      session.alerts.forEach((alert) => {
        events.push({
          time: "—",
          event: alert,
          type: "warning",
        });
      });

      // Session status milestones
      if (session.status === "running") {
        events.push({
          time: "—",
          event: "Session report compilation started",
          type: "info",
        });
      }
      if (session.status === "done") {
        events.push({
          time: "—",
          event: "Report compiled",
          type: "success",
        });
      }
    });

    return events;
  }, [room]);

  // Derive alert count from real session alerts
  const alertCount = room?.sessions.reduce((sum, s) => sum + s.alerts.length, 0) ?? 0;

  // Trust score: starts at 100, drops 5pts per alert
  const trustScore = Math.max(0, 100 - alertCount * 5);
  if (!room) {
    return (
      <main className="grid min-h-dvh place-items-center p-4">
        <div className="panel max-w-md space-y-5 p-6 sm:p-8">
          <FileX className="text-muted-foreground" />
          <h1 className="text-2xl font-medium">Report unavailable</h1>
          <RoomId id={roomId} />
          <p className="leading-6 text-muted-foreground">
            This room isn’t saved in this browser. Open the report where you created the interview.
          </p>
          <Link href="/recruiter/sessions" className={buttonVariants({ variant: "outline" })}>
            <ArrowLeft />
            Back to sessions
          </Link>
        </div>
      </main>
    );
  }

  const candidate = room.candidate;

  const handleExport = () => {
    setIsExporting(true);
    setTimeout(() => {
      setIsExporting(false);
      const reportData = {
        roomId,
        candidate: candidate ?? null,
        timeline,
        alertCount,
        trustScore,
        generatedAt: new Date().toISOString(),
      };

      const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `getaway-report-${roomId}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success("Report exported");
    }, 1500);
  };

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 pb-12 sm:px-8">
      <header className="flex min-h-16 items-center justify-between gap-4 border-b">
        <Brand />
        <Link
          href="/recruiter/sessions"
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={16} />
          Back to sessions
        </Link>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <h1 className="page-title">Session report</h1>
          <RoomId id={roomId} />
        </div>
        <Button onClick={handleExport} disabled={isExporting}>
          {isExporting ? <Loader2 className="animate-spin" /> : <Download />}
          {isExporting ? "Exporting…" : "Export JSON"}
        </Button>
      </div>
      <div className="grid items-start gap-6 md:grid-cols-[1fr_2fr]">
        <section className="panel space-y-5 p-6 wrap-anywhere">
          <h2 className="section-title">Candidate</h2>
          {candidate ? (
            <>
              <div>
                <h3 className="font-medium">{candidate.name}</h3>
                <p className="mt-1 text-muted-foreground">{candidate.role}</p>
                <p className="mt-1 text-muted-foreground">{candidate.email}</p>
              </div>
              <div className="space-y-3 border-t pt-5">
                <p className="flex items-center justify-between gap-2">
                  Trust score <span className="text-xl font-medium">{trustScore}%</span>
                </p>
                <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full bg-primary" style={{ width: `${trustScore}%` }} />
                </div>
                <p className="text-xs leading-5 text-muted-foreground">
                  Calculated from saved alerts, with 5 points deducted per alert
                </p>
              </div>
            </>
          ) : (
            <p className="text-muted-foreground">No candidate details saved</p>
          )}
        </section>
        <div className="min-w-0 space-y-6">
          <section className="panel p-6">
            <h2 className="section-title">
              Alerts <span className="ml-2 text-muted-foreground">{alertCount}</span>
            </h2>
            {alertCount ? (
              <ul className="mt-4 list-disc space-y-2 pl-4 marker:text-destructive">
                {room.sessions.flatMap((session) =>
                  session.alerts.map((alert, i) => <li key={session.id + i}>{alert}</li>),
                )}
              </ul>
            ) : (
              <p className="description">No alerts recorded in this session</p>
            )}
          </section>
          <section className="panel p-6">
            <h2 className="section-title">Session timeline</h2>
            <p className="description">Times appear only for events with a saved timestamp</p>
            <ol className="mt-6">
              {timeline.map((item, i) => (
                <li key={i} className="group relative flex gap-4 pb-6 last:pb-0">
                  <span className="absolute top-3 bottom-[-12px] left-1 border-l group-last:hidden" />
                  <span
                    className={`relative mt-1.5 size-2 shrink-0 rounded-full ${item.type === "warning" ? "bg-destructive" : item.type === "success" ? "bg-primary" : "bg-muted-foreground"}`}
                  />
                  <div className="flex min-w-0 flex-1 flex-wrap justify-between gap-2">
                    <span className="wrap-anywhere">{item.event}</span>
                    {item.time !== "—" && (
                      <span className="font-mono text-xs leading-5 text-muted-foreground">
                        {item.time}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </main>
  );
}
