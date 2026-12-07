"use client";

import Link from "next/link";
import { ArrowUpRight, FileText, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { RoomId } from "@/components/Brand";
import { PageHeader, RoomIntro, roomDate } from "@/components/recruiter/Workspace";
import { Button, buttonVariants } from "@/components/ui/button";
import { useMockStore } from "@/store/mockStore";

export default function SessionsPage() {
  const rooms = useMockStore((state) => state.rooms);
  const update = useMockStore((state) => state.updateSessionStatus);
  const list = Object.values(rooms).sort((a, b) => b.createdAt - a.createdAt);

  function compile(roomId: string, sessionId: string) {
    update(roomId, sessionId, "running");
    setTimeout(() => {
      update(roomId, sessionId, "done");
      toast.success("Report ready");
    }, 2000);
  }

  return (
    <>
      <PageHeader title="Sessions" create={list.length > 0} />
      {!list.length && (
        <RoomIntro>
          <h2 className="text-2xl font-medium tracking-tight">No sessions yet</h2>
          <p className="description">
            Create your first room to start an interview. You can return here to open the room or
            compile a report.
          </p>
          <Link className={buttonVariants({ className: "mt-6" })} href="/recruiter/initialize">
            <Plus />
            New interview
          </Link>
        </RoomIntro>
      )}
      <div className="space-y-4">
        {list.map((room) => (
          <section key={room.roomId} className="panel divide-y">
            <div className="flex flex-wrap items-center gap-3 p-4 sm:px-6">
              <h2>
                <RoomId id={room.roomId} />
              </h2>
              <span className="order-last w-full text-xs text-muted-foreground sm:order-none sm:w-auto">
                {roomDate(room.createdAt)}
              </span>
              <Link
                className={buttonVariants({ variant: "outline", size: "sm", className: "ml-auto" })}
                href={`/interview/${room.roomId}?view=interviewer`}
                target="_blank"
              >
                Open room
                <ArrowUpRight />
              </Link>
            </div>
            {room.sessions.map((session) => (
              <div
                key={session.id}
                className="flex flex-wrap items-center gap-5 p-4 sm:px-6 sm:py-5 lg:gap-10"
              >
                <div className="min-w-0 basis-full lg:flex-1">
                  <h3 className="font-medium wrap-anywhere">
                    {room.candidate?.name ||
                      (session.candidateName === "Pending..."
                        ? "Waiting for candidate"
                        : session.candidateName)}
                  </h3>
                  {room.candidate && (
                    <p className="mt-1 text-sm text-muted-foreground wrap-anywhere">
                      {room.candidate.role}
                    </p>
                  )}
                </div>
                <div>
                  <p className="mb-1 text-xs text-muted-foreground">Trust score</p>
                  {room.candidate ? `${Math.max(0, 100 - session.alerts.length * 5)}%` : "—"}
                </div>
                <div>
                  <p className="mb-1 text-xs text-muted-foreground">Alerts</p>
                  {session.alerts.length}
                </div>
                {session.status === "done" ? (
                  <Link
                    className={buttonVariants({ variant: "secondary", className: "ml-auto" })}
                    href={`/report/${room.roomId}`}
                  >
                    <FileText />
                    View report
                  </Link>
                ) : (
                  <Button
                    className="ml-auto"
                    variant="secondary"
                    disabled={session.status === "running"}
                    onClick={() => compile(room.roomId, session.id)}
                  >
                    {session.status === "running" ? (
                      <>
                        <Loader2 className="animate-spin" />
                        Compiling…
                      </>
                    ) : (
                      <>
                        <FileText />
                        Compile report
                      </>
                    )}
                  </Button>
                )}
              </div>
            ))}
          </section>
        ))}
      </div>
    </>
  );
}
