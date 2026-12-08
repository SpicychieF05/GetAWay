"use client";

import { preview } from "@/lib/firebase/accounts";
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Copy, Mail, Plus } from "lucide-react";
import { toast } from "sonner";
import { RoomId } from "@/components/Brand";
import { PageHeader, RoomIntro } from "@/components/recruiter/Workspace";
import { Button, buttonVariants } from "@/components/ui/button";
import { useLocalWorkspace } from "@/store/localWorkspace";

export default function InitializePage() {
  const createRoom = useLocalWorkspace((state) => state.createRoom);
  const [roomId, setRoomId] = useState("");
  const candidate = roomId ? `${window.location.origin}/interview/${roomId}` : "";
  const interviewer = candidate + "?view=interviewer";

  async function copy(url: string, label: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(`${label} copied`);
    } catch {
      toast.error("Select the link and copy it manually");
    }
  }

  if (!preview)
    return (
      <RoomIntro>
        <h1 className="section-title">Interview invitations</h1>
        <p className="description">
          Secure room invitations are still in development. You can edit your company profile in
          Settings.
        </p>
      </RoomIntro>
    );
  return (
    <>
      <PageHeader title="New interview" />
      {!roomId ? (
        <RoomIntro>
          <h2 className="text-2xl font-medium tracking-tight">Create an interview room</h2>
          <p className="description">
            Create two links for a local test. Use sample data only. Video calls require the
            Firestore emulator.
          </p>
          <Button className="mt-6" onClick={() => setRoomId(createRoom())}>
            <Plus />
            Create room
          </Button>
        </RoomIntro>
      ) : (
        <section className="panel max-w-4xl divide-y">
          <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
            <h2 role="status" className="section-title flex items-center gap-4">
              Room ready <RoomId id={roomId} />
            </h2>
            <Button variant="outline" size="sm" onClick={() => setRoomId(createRoom())}>
              <Plus />
              Create another room
            </Button>
          </div>
          {[
            { label: "Candidate link", url: candidate },
            { label: "Interviewer link", url: interviewer },
          ].map(({ label, url }) => (
            <div className="space-y-3 p-5 sm:p-6" key={label}>
              <h3 className="font-medium">{label}</h3>
              <div className="flex flex-wrap gap-2">
                <input
                  aria-label={label}
                  readOnly
                  value={url}
                  onFocus={(event) => event.target.select()}
                  className="h-10 min-w-0 basis-full rounded-lg border bg-background px-3 font-mono text-[13px] text-muted-foreground sm:flex-1"
                />
                <Button
                  variant="secondary"
                  onClick={() => copy(url, label)}
                  aria-label={`Copy ${label.toLowerCase()}`}
                >
                  <Copy />
                  Copy
                </Button>
                {url === candidate ? (
                  <a
                    href={`mailto:?subject=Interview%20invitation&body=${encodeURIComponent("Join your interview here: " + url)}`}
                    className={buttonVariants({ variant: "outline" })}
                  >
                    <Mail />
                    Email invite
                  </a>
                ) : (
                  <Link href={url} target="_blank" className={buttonVariants()}>
                    Open room
                    <ArrowUpRight />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
