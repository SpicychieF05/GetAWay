"use client";

import { preview } from "@/lib/firebase/accounts";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import { RoomId } from "@/components/Brand";
import { Metrics, PageHeader, RoomIntro, roomDate } from "@/components/recruiter/Workspace";
import { buttonVariants } from "@/components/ui/button";
import { useLocalWorkspace } from "@/store/localWorkspace";

export default function OverviewPage() {
  const rooms = useLocalWorkspace((state) => state.rooms);
  const list = Object.values(rooms).sort((a, b) => b.createdAt - a.createdAt);
  return (
    <>
      <PageHeader title="Interview overview" create={list.length > 0} />
      <Metrics rooms={list} />
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="section-title">Recent sessions</h2>
          <Link
            href="/recruiter/sessions"
            className="flex items-center gap-2 text-[13px] text-muted-foreground hover:text-foreground"
          >
            View all <ArrowRight size={16} />
          </Link>
        </div>
        {!preview ? (
          <RoomIntro>
            <h3 className="section-title">No interviews yet</h3>
            <p className="description">
              You can update your name and company while room invitations are in development.
            </p>
            <Link href="/recruiter/settings" className={buttonVariants({ className: "mt-6" })}>
              Edit company profile
            </Link>
          </RoomIntro>
        ) : list.length ? (
          <ul className="panel divide-y">
            {list.slice(0, 5).map((room) => {
              const ready = room.sessions.some((session) => session.status === "done");
              return (
                <li
                  key={room.roomId}
                  className="flex flex-wrap items-center gap-4 p-4 sm:px-6 sm:py-5"
                >
                  <div className="min-w-0 basis-full sm:flex-1">
                    <p className="mb-1 truncate font-medium">
                      {room.candidate?.name || "Waiting for candidate"}
                    </p>
                    <p className="text-xs text-muted-foreground">{roomDate(room.createdAt)}</p>
                  </div>
                  <RoomId id={room.roomId} />
                  <Link
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                      className: "ml-auto",
                    })}
                    href={
                      ready
                        ? `/report/${room.roomId}`
                        : `/interview/${room.roomId}?view=interviewer`
                    }
                    target={ready ? undefined : "_blank"}
                  >
                    {ready ? "View report" : "Open room"}
                    <ArrowUpRight />
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <RoomIntro>
            <h3 className="text-2xl font-medium tracking-tight sm:text-[28px] sm:leading-9">
              Your first interview
            </h3>
            <p className="description max-w-80">
              Create a room and share the candidate link. Your sessions and reports will appear
              here.
            </p>
            <Link href="/recruiter/initialize" className={buttonVariants({ className: "mt-6" })}>
              <Plus />
              New interview
            </Link>
          </RoomIntro>
        )}
      </section>
    </>
  );
}
