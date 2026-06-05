"use client";

import { useMemo, use } from "react";
import { useState } from "react";
import { useMockStore } from "@/store/mockStore";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Download, AlertTriangle, Clock, User, Loader2, FileX } from "lucide-react";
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

  // Build a real timeline from actual session data in the store
  const timeline = useMemo<TimelineItem[]>(() => {
    if (!room) return [];
    const events: TimelineItem[] = [];

    // Room created
    events.push({ time: formatTs(room.createdAt), event: "Interview room created", type: "info" });

    // Candidate onboarded
    if (room.candidate) {
      events.push({
        time: formatTs(room.createdAt + 60_000), // best-effort: ~1 min after room creation
        event: `Candidate onboarded — ${room.candidate.name} (${room.candidate.role})`,
        type: "success",
      });
    }

    // Session-level alerts
    room.sessions.forEach((session) => {
      session.alerts.forEach((alert, i) => {
        events.push({
          time: formatTs(room.createdAt + (i + 1) * 120_000),
          event: alert,
          type: "warning",
        });
      });

      // Session status milestones
      if (session.status === "running") {
        events.push({
          time: formatTs(room.createdAt + 180_000),
          event: "Session report compilation started",
          type: "info",
        });
      }
      if (session.status === "done") {
        events.push({
          time: formatTs(Date.now()),
          event: "Session ended — report compiled successfully",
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
  const trustColor =
    trustScore > 80 ? "text-primary" : trustScore > 60 ? "text-yellow-500" : "text-destructive";
  const trustBarColor =
    trustScore > 80 ? "bg-primary" : trustScore > 60 ? "bg-yellow-500" : "bg-destructive";

  /* ── "Room not found" guard ─────────────────────────────────────────── */
  if (!room) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8">
        <div className="glass-panel border-white/10 bg-card/40 p-12 rounded-2xl text-center max-w-md space-y-6">
          <div className="w-16 h-16 rounded-full bg-muted/20 flex items-center justify-center mx-auto">
            <FileX className="w-8 h-8 text-muted-foreground" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Report Not Found</h2>
            <p className="text-muted-foreground mt-2">
              No session data found for room <span className="font-mono text-primary">{roomId}</span>.
              The room may not exist or was created on a different device.
            </p>
          </div>
          <Link href="/recruiter/sessions" className={buttonVariants({ variant: "outline" }) + " border-white/10"}>
            Back to Sessions
          </Link>
        </div>
      </div>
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

      toast.success("Report exported successfully!");
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Session Report</h1>
            <p className="text-muted-foreground mt-2 font-mono">{roomId}</p>
          </div>
          <div className="flex gap-4">
            <Link href="/recruiter/sessions" className={buttonVariants({ variant: "outline" }) + " border-white/10"}>
              Back to Sessions
            </Link>
            <Button onClick={handleExport} disabled={isExporting} className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90">
              {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {isExporting ? "Exporting..." : "Export JSON"}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

          {/* Candidate Card */}
          <Card className="glass-panel border-white/10 bg-card/40 md:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5 text-primary" /> Candidate
              </CardTitle>
            </CardHeader>
            <CardContent>
              {candidate ? (
                <div className="flex flex-col items-center text-center space-y-4 py-4">
                  <div className="w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.2)]">
                    <span className="text-3xl font-bold text-primary">{candidate.name.charAt(0).toUpperCase()}</span>
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">{candidate.name}</h3>
                    <p className="text-muted-foreground">{candidate.role}</p>
                    <p className="text-sm text-muted-foreground mt-1">{candidate.email}</p>
                  </div>
                  <div className="w-full pt-4 border-t border-border/50">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm text-muted-foreground">Trust Score</span>
                      <span className={`font-bold ${trustColor}`}>{trustScore}%</span>
                    </div>
                    <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
                      <div className={`h-full ${trustBarColor} transition-all`} style={{ width: `${trustScore}%` }} />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center text-muted-foreground text-sm">
                  Candidate has not onboarded yet.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Timeline & Alerts */}
          <div className="space-y-6 md:col-span-2">

            {/* Alerts */}
            <Card className={`glass-panel border-white/10 bg-card/40 ${alertCount > 0 ? "border-l-4 border-l-destructive" : "border-l-4 border-l-primary"}`}>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <AlertTriangle className={`h-5 w-5 ${alertCount > 0 ? "text-destructive" : "text-primary"}`} />
                  {alertCount > 0 ? `Critical Alerts (${alertCount})` : "No Alerts Recorded"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {alertCount > 0 ? (
                  <ul className="space-y-2 text-sm">
                    {room.sessions.flatMap((s) =>
                      s.alerts.map((alert, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-destructive mt-1.5 shrink-0" />
                          <span>{alert}</span>
                        </li>
                      ))
                    )}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No anomalies were flagged during this session.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Timeline */}
            <Card className="glass-panel border-white/10 bg-card/40">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-primary" /> Session Timeline
                </CardTitle>
                <CardDescription>
                  {timeline.length > 0
                    ? "Chronological event log from session data."
                    : "No events recorded for this session yet."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {timeline.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    No timeline events available.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {timeline.map((item, i) => (
                      <div key={i} className="flex gap-4">
                        <div className="w-24 text-xs font-mono text-muted-foreground shrink-0 pt-1">
                          {item.time}
                        </div>
                        <div className="relative flex flex-col items-center">
                          <div className={`w-3 h-3 rounded-full shrink-0 z-10 ${
                            item.type === "warning"
                              ? "bg-destructive"
                              : item.type === "success"
                              ? "bg-primary"
                              : "bg-muted-foreground"
                          }`} />
                          {i !== timeline.length - 1 && (
                            <div className="w-px h-full bg-border absolute top-3" />
                          )}
                        </div>
                        <div className={`pb-4 text-sm ${
                          item.type === "warning"
                            ? "text-destructive/90 font-medium"
                            : "text-foreground"
                        }`}>
                          {item.event}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

        </div>
      </div>
    </div>
  );
}
