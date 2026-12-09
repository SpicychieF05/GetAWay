"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, CalendarDays, Clock3 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader, roomDate } from "@/components/recruiter/Workspace";
import { accounts } from "@/lib/firebase/accounts";
import { deadline, requirements, type Permissions, type RoomView } from "@/lib/rooms";
import dynamic from "next/dynamic";
const SessionsChart = dynamic(
  () => import("@/components/recruiter/SessionsChart").then((m) => m.SessionsChart),
  { ssr: false },
);

export async function requestRoom(action: string, fields: Record<string, unknown> = {}) {
  const user = accounts()?.auth.currentUser;
  if (!user) throw new Error("Sign in to continue.");
  const response = await fetch("/api/rooms", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + (await user.getIdToken()),
    },
    body: JSON.stringify({ action, ...fields }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Unable to update room.");
  return data as { rooms: RoomView[]; id: string; token: string; url: string; warning?: string };
}
export function Requirements({
  value,
  change,
}: {
  value: Permissions;
  change: (v: Permissions) => void;
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="font-medium">Required for every candidate</legend>
      {Object.entries(requirements).map(([key, label]) => (
        <label key={key} className="flex items-center gap-3">
          <input
            className="size-4 accent-primary"
            type="checkbox"
            checked={value[key as keyof Permissions]}
            onChange={(e) => change({ ...value, [key]: e.target.checked })}
          />
          {label}
        </label>
      ))}
    </fieldset>
  );
}

export function NewRoom() {
  const router = useRouter();
  const [later, setLater] = useState(false),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const [permissions, setPermissions] = useState({ camera: true, microphone: true, screen: false });
  return (
    <>
      <PageHeader
        title="New interview"
        description="Invite candidates one at a time or build a waiting list."
      />
      <form
        className="panel max-w-2xl divide-y"
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          setPending(true);
          setError("");
          try {
            const { id } = await requestRoom("create", {
              title: data.get("title"),
              scheduledAt: later ? new Date(String(data.get("date"))).getTime() : null,
              permissions,
              panelEnabled: data.has("panel"),
            });
            router.push("/interview/" + id);
          } catch (err) {
            setPending(false);
            setError((err as Error).message);
          }
        }}
      >
        <div className="space-y-5 p-6">
          <label className="grid gap-2">
            Interview title
            <Input
              name="title"
              required
              maxLength={100}
              placeholder="Frontend engineer · Technical round"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {[false, true].map((option) => (
              <Button
                type="button"
                key={String(option)}
                variant={option === later ? "secondary" : "outline"}
                aria-pressed={later === option}
                onClick={() => setLater(option)}
              >
                {option ? <CalendarDays /> : <Clock3 />}
                {option ? "Schedule for later" : "Meet now"}
              </Button>
            ))}
          </div>
          {later && (
            <label className="grid gap-2">
              Start time ({Intl.DateTimeFormat().resolvedOptions().timeZone})
              <Input type="datetime-local" name="date" required />
            </label>
          )}
          <label className="flex items-center gap-3">
            <input className="size-4 accent-primary" name="panel" type="checkbox" />
            Allow up to four additional interviewers
          </label>
        </div>
        <div className="p-6">
          <Requirements value={permissions} change={setPermissions} />
        </div>
        <div className="space-y-3 p-6">
          <p className="description">
            Up to 10 waiting candidates. The 60-minute limit starts when you start the room.
          </p>
          {error && <p role="alert">{error}</p>}
          <Button type="submit" disabled={pending}>
            {pending ? "Creating…" : later ? "Schedule interview" : "Create room"}
          </Button>
        </div>
      </form>
    </>
  );
}
export function Rooms({ mode }: { mode: "candidate" | "overview" | "sessions" | "analytics" }) {
  const [list, setList] = useState<RoomView[]>(),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    requestRoom("list")
      .then(({ rooms }) => {
        if (active) setList(rooms.sort((a, b) => b.createdAt - a.createdAt));
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, []);
  const candidate = mode === "candidate";
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 30000);
    const first = setTimeout(tick, 0);
    return () => {
      clearInterval(timer);
      clearTimeout(first);
    };
  }, []);
  return (
    <section className="space-y-6">
      {candidate ? (
        <h2 className="section-title">Your interviews</h2>
      ) : (
        <PageHeader
          title={
            mode === "overview"
              ? "Interview overview"
              : mode === "sessions"
                ? "Sessions"
                : "Analytics"
          }
          create={mode !== "analytics"}
        />
      )}
      {error ? (
        <p role="alert">{error}</p>
      ) : !list ? (
        <p role="status">Loading interviews…</p>
      ) : mode === "analytics" ? (
        <div className="panel p-6">
          <h2 className="section-title">Rooms created</h2>
          <SessionsChart rooms={list.filter((r) => r.seat === "host")} />
        </div>
      ) : (
        <>
          {mode === "overview" && (
            <dl className="panel grid grid-cols-3 divide-x py-5">
              {[
                ["Rooms", list.length],
                [
                  "Waiting",
                  list.reduce(
                    (n, r) => n + (deadline(r) > now ? (r.host?.waiting.length ?? 0) : 0),
                    0,
                  ),
                ],
                ["Completed sessions", list.reduce((n, r) => n + (r.host?.completed ?? 0), 0)],
              ].map(([label, value]) => (
                <div className="px-3 sm:px-6" key={label}>
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="mt-1 text-2xl">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          {!list.length ? (
            <p className="panel p-6 text-muted-foreground">
              {candidate
                ? "Open the invitation from your recruiter to join a room."
                : "No interviews yet. Create a room to invite your first candidate."}
            </p>
          ) : (
            <ul className="panel divide-y">
              {list.slice(0, mode === "overview" ? 6 : undefined).map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div className="min-w-0">
                    <h3 className="font-medium break-words">{r.title}</h3>
                    <p className="description break-words">
                      {r.company} · {roomDate(r.scheduledAt)} · {r.seat}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-primary">
                      {["removed", "finished"].includes(r.status)
                        ? r.status
                        : deadline(r) <= now
                          ? "Ended"
                          : r.status === "waiting"
                            ? "Waiting"
                            : r.startedAt
                              ? "In progress"
                              : "Scheduled"}
                    </span>
                    <Link
                      href={"/interview/" + r.id}
                      className={buttonVariants({ variant: "outline" })}
                    >
                      Open room
                      <ArrowUpRight />
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
