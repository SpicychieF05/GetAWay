"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, CalendarDays, Clock3 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader, RoomIntro, roomDate } from "@/components/recruiter/Workspace";
import { accounts } from "@/lib/firebase/accounts";
import {
  durations,
  dailyLimit,
  minute,
  settle,
  durationMs,
  type Usage,
  deadline,
  requirements,
  type Permissions,
  type RoomView,
} from "@/lib/rooms";
import { AccountRequirement, useAccountDefault } from "./AccountRequirement";
import { InterviewGuide } from "./InterviewGuide";
import dynamic from "next/dynamic";
const SessionsChart = dynamic(
  () => import("@/components/recruiter/SessionsChart").then((m) => m.SessionsChart),
  { ssr: false },
);

export async function requestRoom(
  action: string,
  fields: Record<string, unknown> = {},
  guestKey?: string,
) {
  const user = accounts()?.auth.currentUser;
  const isPublic = action === "preview" || action === "guestJoin";
  if (!isPublic && !user && !guestKey) throw new Error("Sign in to continue.");
  const response = await fetch("/api/rooms", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(isPublic
        ? {}
        : {
            Authorization: guestKey ? "Guest " + guestKey : "Bearer " + (await user!.getIdToken()),
          }),
    },
    body: JSON.stringify({ action, ...fields }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Unable to update room.");
  return data as {
    title: string;
    company: string;
    pinRequired: boolean;
    guestAllowed: boolean;
    guestKey: string;
    view?: RoomView;
    terminal?: string;
    usage?: Usage;
    rooms: RoomView[];
    id: string;
    token: string;
    url: string;
    warning?: string;
  };
}
export function RoomPin({ onChange }: { onChange?: (pin: string) => void }) {
  return (
    <label className="grid gap-2 text-left">
      Room PIN
      <Input
        name="pin"
        required
        autoComplete="off"
        pattern="[A-Za-z0-9]{6}"
        maxLength={6}
        placeholder="6 letters and numbers"
        className="text-center font-mono uppercase tracking-widest placeholder:normal-case placeholder:tracking-normal"
        onChange={(e) => onChange?.(e.target.value)}
      />
      <small className="description">Ask your host for the six-character PIN.</small>
    </label>
  );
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
        <label
          key={key}
          className="flex items-center gap-3 rounded-xl border p-3 has-checked:border-primary/40 has-checked:bg-primary/10"
        >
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
  const { required, setRequired } = useAccountDefault();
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
        className="grid gap-5 xl:grid-cols-[1.15fr_1fr]"
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          setPending(true);
          setError("");
          try {
            const { id } = await requestRoom("create", {
              durationMinutes: Number(data.get("duration")),
              title: data.get("title"),
              scheduledAt: later ? new Date(String(data.get("date"))).getTime() : null,
              permissions,
              accountRequired: required,
              panelEnabled: data.has("panel"),
            });
            router.push("/interview/" + id);
          } catch (err) {
            setPending(false);
            setError((err as Error).message);
          }
        }}
      >
        <div className="panel space-y-5 p-6 xl:row-span-2">
          <svg
            aria-hidden="true"
            viewBox="0 0 320 110"
            className="calendar-art mx-auto h-32 w-full rounded-2xl bg-[#cbbfff] py-3"
            fill="none"
            stroke="#101917"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <ellipse
              cx="163"
              cy="65"
              rx="143"
              ry="25"
              stroke="#467b70"
              strokeDasharray="4 7"
              transform="rotate(-9 163 65)"
            />
            <g transform="rotate(-7 142 55)">
              <rect x="80" y="17" width="118" height="84" rx="11" fill="#56b89e" />
              <rect x="85" y="12" width="118" height="84" rx="11" fill="#d4f8ec" />
              <path d="M85 38V23Q85 12 96 12H192Q203 12 203 23V38Z" fill="#61e2c0" />
              <path d="M110 6V22M177 6V22" strokeWidth="7" />
              <path
                d="M105 55h74M105 75h74"
                stroke="#528b7f"
                strokeDasharray="8 13"
                strokeWidth="7"
              />
              <path d="M141 71l6 6 12-14" stroke="#123f36" strokeWidth="5" />
            </g>
            <circle cx="207" cy="68" r="35" fill="#b5a2ff" />
            <circle cx="207" cy="68" r="28" fill="#f1ecff" />
            <path d={later ? "M207 48V68L222 76" : "M207 48V68L193 61"} strokeWidth="4" />
            <path d="M255 10l4 13 13 4-13 4-4 13-4-13-13-4 13-4Z" fill="#ffcf87" />
          </svg>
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
          <fieldset>
            <legend className="mb-3 font-medium">Room duration in minutes</legend>
            <div className="grid grid-cols-5 gap-2">
              {durations.map((minutes) => (
                <label
                  key={minutes}
                  className="cursor-pointer rounded-xl border py-3 text-center font-semibold has-focus-visible:ring-2 has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground hover:border-primary"
                >
                  <input
                    type="radio"
                    name="duration"
                    className="sr-only"
                    value={minutes}
                    defaultChecked={minutes === 15}
                  />
                  {minutes}
                </label>
              ))}
            </div>
            <p className="description mt-3">
              Time starts when you start the room, even if you’re waiting for candidates. End early
              to save time. The room will close sooner if you reach your daily allowance.
            </p>
          </fieldset>
          <label className="flex items-center gap-3">
            <input className="size-4 accent-primary" name="panel" type="checkbox" />
            Allow up to four additional interviewers
          </label>
        </div>
        <div className="panel space-y-5 p-6">
          <AccountRequirement required={required} change={setRequired} />
          <Requirements value={permissions} change={setPermissions} />
        </div>
        <div className="panel space-y-3 p-6">
          <p className="description">Up to 10 waiting candidates.</p>
          {error && <p role="alert">{error}</p>}
          <Button type="submit" disabled={pending}>
            {pending ? "Creating…" : later ? "Schedule interview" : "Create room"}
          </Button>{" "}
          <Button
            type="button"
            disabled={pending}
            variant="outline"
            onClick={() => router.push("/recruiter/overview")}
          >
            Cancel room
          </Button>
        </div>
      </form>
    </>
  );
}
export function Rooms({ mode }: { mode: "candidate" | "overview" | "sessions" | "analytics" }) {
  const [budget, setBudget] = useState<{ usage: Usage; offset: number }>();
  const [ending, setEnding] = useState("");
  const [notice, setNotice] = useState("");
  async function endRoom(room: RoomView) {
    if (!confirm('End "' + room.title + '" for everyone? All invitation links will expire.'))
      return;
    setEnding(room.id);
    setNotice("");
    try {
      const result = await requestRoom("end", { id: room.id });
      setNotice(result.warning ?? "Room ended.");
      const updated = await requestRoom("list");
      setList(updated.rooms.sort((a, b) => b.createdAt - a.createdAt));
    } catch (err) {
      setNotice((err as Error).message);
    } finally {
      setEnding("");
    }
  }
  const [list, setList] = useState<RoomView[]>(),
    [error, setError] = useState("");
  useEffect(() => {
    let revision = 0;
    const refresh = async () => {
      const request = ++revision;
      try {
        const { rooms, usage } = await requestRoom("list");
        if (request !== revision) return;
        setError("");
        if (usage) setBudget({ usage, offset: usage.updatedAt - Date.now() });
        setList(rooms.sort((a, b) => b.createdAt - a.createdAt));
      } catch (error) {
        if (request === revision) setError((error as Error).message);
      }
    };
    void refresh();
    window.addEventListener("focus", refresh);
    return () => {
      revision++;
      window.removeEventListener("focus", refresh);
    };
  }, []);
  const candidate = mode === "candidate";
  const [history, setHistory] = useState(false);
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
  const used = budget ? settle(budget.usage, now + budget.offset).usedMs : 0;
  const visibleRooms = candidate
    ? list
        ?.filter((room) => {
          const past =
            !!room.endedAt ||
            ["finished", "removed", "ended"].includes(room.status) ||
            deadline(room) <= now;
          return past === history;
        })
        .sort((a, b) => (history ? b.scheduledAt - a.scheduledAt : a.scheduledAt - b.scheduledAt))
    : list;
  return (
    <section className="space-y-6">
      {candidate ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="section-title">Your interviews</h2>
          <div className="flex rounded-full border p-1">
            {[false, true].map((past) => (
              <button
                key={String(past)}
                aria-pressed={history === past}
                onClick={() => setHistory(past)}
                className="rounded-full px-4 py-2 text-muted-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground"
              >
                {past ? "History" : "Upcoming"}
              </button>
            ))}
          </div>
        </div>
      ) : mode === "overview" ? (
        <RoomIntro>
          <PageHeader
            title="Interview overview"
            description="Start a room now or schedule an interview for later."
          />
          <Link className={buttonVariants()} href="/recruiter/initialize">
            <CalendarDays />
            New interview
          </Link>
        </RoomIntro>
      ) : (
        <PageHeader
          title={mode === "sessions" ? "Sessions" : "Analytics"}
          create={mode === "sessions"}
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
          {mode === "overview" && budget && (
            <section className="panel space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-semibold">
                  <Clock3 className="size-5 text-primary" /> Daily interview time
                </h2>
                <strong className="text-primary tabular-nums">
                  {((dailyLimit - used) / minute).toFixed(1)} min left
                </strong>
              </div>
              <progress
                aria-label="Interview time used today"
                className="block h-2 w-full overflow-hidden rounded-full accent-primary [&::-webkit-progress-bar]:bg-white/10 [&::-webkit-progress-value]:bg-primary"
                max={dailyLimit}
                value={used}
              />
              <p className="description">
                {(used / minute).toFixed(1)} of 180 min used · Resets at 05:30 IST
              </p>
            </section>
          )}
          {mode === "overview" && (
            <dl className="panel grid grid-cols-3 divide-x py-5">
              {[
                ["Rooms", list.length],
                [
                  "Waiting",
                  list.reduce(
                    (n, r) =>
                      n + (!r.endedAt && deadline(r) > now ? (r.host?.waiting.length ?? 0) : 0),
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
          {history && (
            <p className="description">
              Interview records are available for 10 days after a session or room ends.
            </p>
          )}
          {notice && <p role="status">{notice}</p>}
          {mode === "overview" ? (
            <InterviewGuide />
          ) : !visibleRooms?.length ? (
            <p className="panel p-6 text-muted-foreground">
              {candidate
                ? history
                  ? "No recent interviews."
                  : "Open the invitation from your recruiter to join a room."
                : "No interviews yet. Create a room to invite your first candidate."}
            </p>
          ) : (
            <ul className="panel divide-y">
              {visibleRooms.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div className="min-w-0">
                    <h3 className="font-medium break-words">{r.title}</h3>
                    <p className="description break-words">
                      {r.company} · {roomDate(r.scheduledAt)} · {Math.ceil(durationMs(r) / minute)}{" "}
                      min · {r.seat}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-sm text-primary">
                      {r.endedAt && !r.startedAt
                        ? "Cancelled"
                        : r.endedAt || r.status === "ended"
                          ? "Ended"
                          : ["removed", "finished"].includes(r.status)
                            ? r.status
                            : deadline(r) <= now
                              ? "Ended"
                              : r.status === "waiting"
                                ? "Waiting"
                                : r.startedAt
                                  ? "In progress"
                                  : "Scheduled"}
                    </span>
                    {mode === "sessions" &&
                      r.seat === "host" &&
                      !r.endedAt &&
                      deadline(r) > now && (
                        <Button
                          variant="destructive"
                          disabled={!!ending}
                          onClick={() => endRoom(r)}
                        >
                          {ending === r.id ? "Ending…" : "End room"}
                        </Button>
                      )}
                    {(!history ||
                      r.status === "ended" ||
                      (!!r.startedAt && deadline(r) <= now && r.status !== "removed")) && (
                      <Link
                        href={"/interview/" + r.id}
                        className={buttonVariants({ variant: "outline" })}
                      >
                        {r.endedAt || deadline(r) <= now ? "View summary" : "Open room"}
                        <ArrowUpRight />
                      </Link>
                    )}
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
