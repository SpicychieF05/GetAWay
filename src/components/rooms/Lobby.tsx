"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
const VideoCall = dynamic(() => import("./VideoCall"), { ssr: false });
import { doc, onSnapshot } from "firebase/firestore";
import { Brand } from "@/components/Brand";
import { useAccount, Logout } from "@/components/account/AccountGate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { accounts } from "@/lib/firebase/accounts";
import { deadline, hour, requirements, type RoomView, type Permissions } from "@/lib/rooms";
import { requestRoom, Requirements } from "./Rooms";

function calendar(r: RoomView) {
  const stamp = (ms: number) =>
    new Date(ms)
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  const title = r.title.replace(/[\\,;]/g, (c) => "\\" + c);
  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//GetAWay//Interview//EN",
    "BEGIN:VEVENT",
    "UID:" + r.id + "@getaway",
    "DTSTAMP:" + stamp(r.createdAt),
    "DTSTART:" + stamp(r.scheduledAt),
    "DTEND:" + stamp(r.scheduledAt + hour),
    "SUMMARY:" + title,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
  return "data:text/calendar;charset=utf-8," + encodeURIComponent(body);
}
function countdown(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
function EditRequirements({
  initial,
  save,
  busy,
}: {
  initial: Permissions;
  save: (p: Permissions) => void;
  busy: boolean;
}) {
  const [draft, setDraft] = useState(initial);
  return (
    <div className="space-y-4">
      <Requirements value={draft} change={setDraft} />
      <Button
        variant="outline"
        disabled={
          busy ||
          Object.keys(initial).every(
            (k) => initial[k as keyof Permissions] === draft[k as keyof Permissions],
          )
        }
        onClick={() => save(draft)}
      >
        Save requirements
      </Button>
    </div>
  );
}
export function Lobby({ id }: { id: string }) {
  const { user, profile } = useAccount()!;
  const [room, setRoom] = useState<RoomView>(),
    [invite, setInvite] = useState<string | null>(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [note, setNote] = useState(""),
    [now, setNow] = useState(0);
  const [linkType, setLinkType] = useState("");
  const [link, setLink] = useState(""),
    [copied, setCopied] = useState(false);
  useEffect(() => {
    const handle = setTimeout(() => {
      setInvite(location.hash.slice(1));
      setNow(Date.now());
    }, 0);
    const clock = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearTimeout(handle);
      clearInterval(clock);
    };
  }, []);
  useEffect(() => {
    if (invite !== "") return;
    return onSnapshot(
      doc(accounts()!.db, "profiles", user.uid, "interviews", id),
      (snap) => {
        if (snap.exists()) setRoom(snap.data() as RoomView);
        else setError("This room is unavailable. Open your invitation link.");
      },
      () => {
        setRoom(undefined);
        setError("Access unavailable. Check your invitation or return to your dashboard.");
      },
    );
  }, [id, user.uid, invite]);
  async function run(action: string, fields: Record<string, unknown> = {}) {
    setBusy(true);
    setError("");
    try {
      const res = await requestRoom(action, { id, ...fields });
      if (res.warning) setError(res.warning);
      if (action === "join") {
        history.replaceState(history.state, "", location.pathname);
        setInvite("");
      }
      if (action === "invite") {
        setCopied(false);
        setLinkType(fields.seat === "panel" ? "Interviewer" : "Candidate");
        setLink(location.origin + "/interview/" + id + "#" + res.token);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const host = room?.host;
  const ended = room && now >= deadline(room);
  const early = room && now < room.scheduledAt;
  const terminal = room && ["finished", "removed"].includes(room.status);
  const controls = !!host && !ended;
  const home = profile.role === "candidate" ? "/candidate" : "/recruiter/overview";
  return (
    <main className="mx-auto max-w-5xl space-y-7 px-4 py-7 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <Link href={home}>
          <Brand />
        </Link>
        <div className="flex items-center gap-5">
          <Link className="text-sm text-primary" href={home}>
            Dashboard
          </Link>
          <Logout />
        </div>
      </header>
      {error && (
        <p className="panel p-4" role="alert">
          {error}
        </p>
      )}
      {invite ? (
        <section className="panel mx-auto max-w-xl space-y-5 p-7 text-center">
          <svg
            aria-hidden="true"
            viewBox="0 0 260 135"
            className="mx-auto h-44 w-full rounded-2xl bg-[#cbbfff] p-4"
            stroke="#121e1c"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
            fill="none"
          >
            <path
              d="M8 91Q55 112 46 75T19 69Q15 93 72 65M190 86Q214 85 244 43"
              stroke="#83b8a9"
              strokeDasharray="4 6"
            />
            <g transform="rotate(-6 130 68)">
              <path d="M65 55L130 8 195 55V119H65Z" fill="#327864" />
              <rect x="79" y="23" width="102" height="82" rx="8" fill="#e0f8f0" />
              <path d="M100 42H159M100 55H140" stroke="#488679" strokeWidth="5" />
              <path d="M65 55L130 93 195 55V119H65Z" fill="#61e2c0" />
              <path d="M65 119L130 78 195 119Z" fill="#98f1d8" />
              <circle cx="130" cy="86" r="16" fill="#b5a2ff" />
              <path d="M123 86L128 91 138 80" />
            </g>
            <path d="M218 8L222 22 236 26 222 30 218 44 214 30 200 26 214 22Z" fill="#ffcf87" />
          </svg>
          <h1 className="page-title">Interview invitation</h1>
          <p className="description break-words">
            Join as {profile.name} ({user.email}). This single-use invitation will be linked to this
            account.
          </p>
          <Button disabled={busy} onClick={() => run("join", { token: invite })}>
            Accept invitation
          </Button>
          <Link
            className="block text-sm text-primary"
            href={"/interview/" + id}
            onClick={() => {
              setError("");
              setInvite("");
            }}
          >
            Already joined? Open room
          </Link>
        </section>
      ) : !room ? (
        !error && <p role="status">Opening room…</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-[#84e6c8] p-6 text-[#17221f] [&_.description]:text-[#24453b] sm:p-8">
            <div className="min-w-0">
              <p className="mb-2 break-words text-sm font-semibold">
                {room.company} · {room.seat}
              </p>
              <h1 className="page-title break-words">{room.title}</h1>
              <p className="description">
                {new Date(room.scheduledAt).toLocaleString()} ·{" "}
                {Intl.DateTimeFormat().resolvedOptions().timeZone}
              </p>
            </div>
            {!terminal && !ended && (
              <div className="rounded-2xl bg-[#17221f] px-5 py-3 text-white">
                <p className="text-sm text-[#84e6c8]">
                  {room.startedAt ? "Time remaining" : early ? "Starts in" : "Waiting for host"}
                </p>
                <p className="text-3xl tabular-nums">
                  {countdown((room.startedAt ? deadline(room) : room.scheduledAt) - now)}
                </p>
              </div>
            )}
          </div>
          {terminal || ended ? (
            <p className="panel p-6">
              {room.status === "removed"
                ? "You have left this room."
                : room.status === "finished"
                  ? "Your session has finished."
                  : "This interview room has ended."}
            </p>
          ) : (
            <>
              {room.sessionId && room.mediaId && <VideoCall key={room.mediaId} view={room} />}
              <div className="grid gap-6 md:grid-cols-[1.45fr_1fr]">
                <div className="space-y-5">
                  {controls ? (
                    <>
                      <section className="panel space-y-4 p-5">
                        <h2 className="section-title">
                          {room.startedAt ? "Room in progress" : "Ready to start"}
                        </h2>
                        {!room.startedAt && early && (
                          <label className="grid gap-2">
                            Reason for starting early (optional)
                            <Input
                              maxLength={240}
                              value={note}
                              onChange={(e) => setNote(e.target.value)}
                            />
                          </label>
                        )}
                        <div className="flex flex-wrap gap-2">
                          {!room.startedAt && (
                            <Button
                              disabled={busy}
                              onClick={() => run("start", { note, skip: !note.trim() })}
                            >
                              {early
                                ? note.trim()
                                  ? "Start early"
                                  : "Skip note and start early"
                                : "Start interview"}
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            disabled={busy}
                            onClick={() => run("lock", { locked: !room.locked })}
                          >
                            {room.locked ? "Unlock room" : "Lock room"}
                          </Button>
                          <Button
                            variant="destructive"
                            disabled={busy}
                            onClick={() => {
                              if (confirm("End this room for everyone?")) run("end");
                            }}
                          >
                            End room
                          </Button>
                        </div>
                        {host.earlyNote && (
                          <p className="description break-words">Early start · {host.earlyNote}</p>
                        )}
                        <p className="description">
                          {host.completed} completed ·{" "}
                          {room.locked ? "New joins blocked" : "Open to invitees"}
                        </p>
                      </section>
                      <section className="panel divide-y px-5">
                        <div className="py-5">
                          <h2 className="section-title">Active candidate</h2>
                          {host.active ? (
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                              <span className="break-all">{host.active.name}</span>
                              <Button
                                disabled={busy}
                                onClick={() => run("finish", { sessionId: room.sessionId })}
                              >
                                Finish session
                              </Button>
                            </div>
                          ) : (
                            <p className="description">
                              {room.startedAt
                                ? "Select a waiting candidate to admit."
                                : "Start the room and admit one candidate at a time."}
                            </p>
                          )}
                        </div>
                        {(
                          [
                            ["Waiting room", host.waiting, 10],
                            ["Additional interviewers", host.panel, 4],
                          ] as const
                        ).map(([label, people, limit]) => (
                          <div className="space-y-3 py-5" key={label}>
                            <h2 className="section-title">
                              {label} · {people.length}/{limit}
                            </h2>
                            {people.map((p) => (
                              <div
                                key={p.uid}
                                className="flex flex-wrap items-center justify-between gap-3"
                              >
                                <span className="break-all">{p.name}</span>
                                <div className="flex gap-2">
                                  {limit === 10 && (
                                    <Button
                                      size="sm"
                                      disabled={busy || !!host.active || !room.startedAt}
                                      onClick={() => run("admit", { target: p.uid })}
                                    >
                                      Admit
                                    </Button>
                                  )}
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    disabled={busy}
                                    onClick={() => run("remove", { target: p.uid })}
                                  >
                                    {limit === 10 ? "Reject" : "Remove"}
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        ))}
                      </section>
                    </>
                  ) : (
                    <section className="panel space-y-4 p-6">
                      <h2 className="section-title">
                        {room.status === "waiting"
                          ? "You’re in the waiting room"
                          : room.status === "active"
                            ? "You’ve been admitted"
                            : "You’ve joined the panel"}
                      </h2>
                      <p className="description">
                        {room.status === "waiting"
                          ? "Your status will update here when the host admits you."
                          : room.sessionId
                            ? "Use the video controls above to connect."
                            : "Video opens when the host admits a candidate."}
                      </p>
                      <Button
                        variant="outline"
                        disabled={busy}
                        onClick={() => {
                          if (confirm("Leave this room? You will need a new invitation to return."))
                            run("leave");
                        }}
                      >
                        Leave room
                      </Button>
                    </section>
                  )}
                </div>
                <aside className="space-y-5">
                  {controls && !room.locked && (
                    <section className="panel space-y-4 p-5">
                      <h2 className="section-title">Invite someone</h2>
                      <p className="description">
                        Create a separate link for each person. Copy it before leaving this page.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          disabled={busy}
                          onClick={() => run("invite", { seat: "candidate" })}
                        >
                          Invite candidate
                        </Button>
                        {room.panelEnabled && (
                          <Button
                            variant="outline"
                            disabled={busy}
                            onClick={() => run("invite", { seat: "panel" })}
                          >
                            Invite interviewer
                          </Button>
                        )}
                      </div>
                      {link && (
                        <>
                          <p className="text-sm text-primary">{linkType} invitation · Single use</p>
                          <Input
                            readOnly
                            aria-label="Single-use link"
                            value={link}
                            onFocus={(e) => e.target.select()}
                          />
                          <div className="flex items-center gap-4">
                            <Button
                              variant="secondary"
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(link);
                                  setCopied(true);
                                } catch {
                                  setError("Select the link and copy it manually.");
                                }
                              }}
                            >
                              {copied ? "Copied" : "Copy link"}
                            </Button>
                            <a
                              className="text-sm text-primary"
                              href={
                                "mailto:?subject=" +
                                encodeURIComponent(room.title) +
                                "&body=" +
                                encodeURIComponent(link)
                              }
                            >
                              Open email
                            </a>
                          </div>
                        </>
                      )}
                    </section>
                  )}
                  <section className="panel space-y-4 p-5">
                    {controls ? (
                      <EditRequirements
                        key={JSON.stringify(room.permissions)}
                        initial={room.permissions}
                        busy={busy}
                        save={(permissions) => run("settings", { permissions })}
                      />
                    ) : (
                      <>
                        <h2 className="section-title">Required devices and sharing</h2>
                        <p className="description">
                          {Object.entries(requirements)
                            .filter(([k]) => room.permissions[k as keyof Permissions])
                            .map(([, label]) => label)
                            .join(", ") || "None"}
                        </p>
                      </>
                    )}
                    {!room.startedAt && (
                      <a
                        className="block text-sm text-primary"
                        download="interview.ics"
                        href={calendar(room)}
                      >
                        Add to calendar
                      </a>
                    )}
                  </section>
                </aside>
              </div>
            </>
          )}
        </>
      )}
    </main>
  );
}
