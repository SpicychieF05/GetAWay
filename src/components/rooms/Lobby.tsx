"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
const RoomSummary = dynamic(() => import("./RoomSummary"), { ssr: false });
const VideoCall = dynamic(() => import("./VideoCall"), { ssr: false });
import { doc, onSnapshot } from "firebase/firestore";
import { Brand } from "@/components/Brand";
import { useAccount, Logout } from "@/components/account/AccountGate";
import { RoomPin } from "./Rooms";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { accounts } from "@/lib/firebase/accounts";
import {
  deadline,
  durationMs,
  minute,
  requirements,
  type RoomView,
  type Permissions,
} from "@/lib/rooms";
import { InvitationBanner } from "./InvitationBanner";
import { AccountRequirement } from "./AccountRequirement";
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
    "DTEND:" + stamp(r.scheduledAt + durationMs(r)),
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
export function Lobby({ id, guestKey }: { id: string; guestKey?: string }) {
  const account = useAccount();
  const user = account?.user,
    profile = account?.profile;
  const [pin, setPin] = useState("");
  const [preview, setPreview] = useState<{
    pinRequired: boolean;
    title: string;
    company: string;
  }>();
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
    if (guestKey || !user || invite !== "") return;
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
  }, [id, user, invite, guestKey]);
  useEffect(() => {
    if (!guestKey) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const data = await requestRoom("guestStatus", { id }, guestKey);
        if (!active) return;
        if (data.terminal) {
          setRoom(data.view);
          setError(data.view ? "" : data.terminal);
          try {
            sessionStorage.removeItem("getaway:guest:" + id);
          } catch {}
          return;
        }
        setRoom(data.view);
        setError("");
      } catch (err) {
        if (!active) return;
        setError((err as Error).message);
      }
      if (active) timer = setTimeout(refresh, 4000);
    }
    void refresh();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [guestKey, id]);
  useEffect(() => {
    if (!invite) return;
    let active = true;
    requestRoom("preview", { id, token: invite })
      .then((data) => {
        if (active) setPreview(data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, [invite, id]);

  async function run(action: string, fields: Record<string, unknown> = {}) {
    setBusy(true);
    setError("");
    try {
      const res = await requestRoom(action, { id, ...fields }, guestKey);
      if (res.warning) setError(res.warning);
      if (action === "join") {
        history.replaceState(null, "", location.pathname);
        setInvite("");
      }
      if (action === "invite") {
        setCopied(false);
        setLinkType(fields.seat === "panel" ? "Interviewer" : "Candidate");
        setLink(location.origin + "/interview/" + id + "#" + res.token);
      }
    } catch (e) {
      if (preview && (e as Error).message.includes("PIN"))
        setPreview({ ...preview, pinRequired: true });
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const host = room?.host;
  const ended = room && (room.status === "ended" || !!room.endedAt || now >= deadline(room));
  const left = room?.startedAt ? deadline(room) - now : Infinity;
  const warning =
    left > 0 && left <= minute
      ? "Final minute. The room will close automatically."
      : left > 4 * minute + 45000 && left <= 5 * minute
        ? "5 minutes left in this room."
        : "";
  const early = room && now < room.scheduledAt;
  const terminal = room && ["finished", "removed"].includes(room.status);
  const controls = !!host && !ended;
  const invitation = room
    ? [
        "You’re invited to " + room.title + " on GetAWay.",
        room.company +
          " · " +
          new Date(room.scheduledAt).toLocaleString(undefined, {
            dateStyle: "medium",
            timeStyle: "short",
          }) +
          " (" +
          Intl.DateTimeFormat().resolvedOptions().timeZone +
          ")",
        "",
        "Room duration: " + Math.ceil(durationMs(room) / minute) + " min",
        "Join with this private, single-use link:",
        link,
      ].join("\n")
    : "";
  const home = guestKey
    ? "/"
    : profile?.role === "candidate"
      ? "/candidate"
      : "/recruiter/overview";
  function endSession() {
    if (!room || !confirm("End this session and close the room for everyone?")) return;
    if (room.sessionId) void run("finish", { sessionId: room.sessionId });
    else void run("end");
  }
  const options =
    room && !terminal && !ended ? (
      <div className="@container">
        <div className="grid gap-6 @3xl:grid-cols-[1.45fr_1fr]">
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
                    {!room.sessionId && (
                      <Button
                        variant="destructive"
                        disabled={busy}
                        onClick={() => {
                          if (
                            confirm(
                              room.startedAt
                                ? "End this room for everyone?"
                                : "Cancel this room and expire its invitations?",
                            )
                          )
                            run(room.startedAt ? "end" : "cancel");
                        }}
                      >
                        {room.startedAt ? "End room" : "Cancel room"}
                      </Button>
                    )}
                  </div>
                  {host.earlyNote && (
                    <p className="description break-words">Early start · {host.earlyNote}</p>
                  )}
                  <p className="description">
                    {host.completed} completed ·{" "}
                    {room.locked ? "PIN required for candidates" : "Open to invitees"}
                  </p>
                  {room.locked && (
                    <div className="mt-4 rounded-2xl bg-primary/10 p-4">
                      <p className="text-sm">Candidate PIN</p>
                      <strong className="font-mono text-2xl tracking-[.25em] text-primary">
                        {host.pin ?? "Unlock and lock again"}
                      </strong>
                      <p className="description">
                        Send separately from the invitation. Lock again to generate a new PIN.
                      </p>
                    </div>
                  )}
                </section>
                <section id="room-people" className="panel scroll-mt-20 divide-y px-5">
                  <div className="py-5">
                    <h2 className="section-title">Active candidate</h2>
                    {host.active ? (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <span className="break-all">
                          {host.active.name}
                          {host.active.guest && (
                            <small className="block text-primary">
                              Guest · Unverified {host.active.email}
                            </small>
                          )}
                        </span>
                        <Button
                          variant="outline"
                          disabled={busy}
                          onClick={() =>
                            run("hold", {
                              target: host.active?.uid,
                              mediaId: room.mediaId,
                              sessionId: room.sessionId,
                            })
                          }
                        >
                          Move to waiting room
                        </Button>
                        <Button variant="destructive" disabled={busy} onClick={endSession}>
                          End session
                        </Button>
                      </div>
                    ) : (
                      <p className="description">
                        {room.startedAt
                          ? "Join video now or admit a waiting candidate. During a call, use People to invite and admit candidates."
                          : "Start the room and join alone. You can invite and admit candidates during the call."}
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
                        {label} · {people.length}
                        {people.length <= limit && "/" + limit}
                      </h2>
                      {people.map((p) => (
                        <div
                          key={p.uid}
                          className="flex flex-wrap items-center justify-between gap-3"
                        >
                          <span className="break-all">
                            {p.name}
                            {p.held && (
                              <small className="block text-primary">In waiting room</small>
                            )}
                            {p.guest && (
                              <small className="block text-primary">
                                Guest · Unverified {p.email}
                              </small>
                            )}
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {limit === 4 && room.startedAt && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={() =>
                                  run(p.held ? "resumePanel" : "hold", {
                                    target: p.uid,
                                    mediaId: room.mediaId,
                                  })
                                }
                              >
                                {p.held ? "Readmit interviewer" : "Move to waiting room"}
                              </Button>
                            )}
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
                    : room.mediaId
                      ? "Use the video controls above to connect."
                      : "Video opens when the host starts the interview."}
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
            {controls && (
              <section id="room-invites" className="panel scroll-mt-20 space-y-4 p-5">
                <h2 className="section-title">Invite someone</h2>
                <p className="description">
                  Create a separate link for each person. Copy it before leaving this page.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button disabled={busy} onClick={() => run("invite", { seat: "candidate" })}>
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
                    <InvitationBanner title={room.title} company={room.company} />
                    <p className="text-sm text-primary">{linkType} invitation · Single use</p>
                    <Input
                      readOnly
                      aria-label="Single-use link"
                      value={link}
                      onCopy={(event) => {
                        event.preventDefault();
                        event.clipboardData.setData("text/plain", invitation);
                        setCopied(true);
                      }}
                      onFocus={(e) => e.target.select()}
                    />
                    <div className="flex items-center gap-4">
                      <Button
                        variant="secondary"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(invitation);
                            setCopied(true);
                          } catch {
                            setError("Select the link and copy it manually.");
                          }
                        }}
                      >
                        {copied ? "Copied" : "Copy invitation"}
                      </Button>
                      <a
                        className="text-sm text-primary"
                        href={
                          "mailto:?subject=" +
                          encodeURIComponent(room.title) +
                          "&body=" +
                          encodeURIComponent(invitation)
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
                <>
                  <AccountRequirement
                    required={room.accountRequired !== false}
                    busy={busy}
                    change={(accountRequired) => run("access", { accountRequired })}
                  />
                  <p className="description">
                    Applies to new joins, including unused links. Panel members always sign in.
                  </p>
                  <EditRequirements
                    key={JSON.stringify(room.permissions)}
                    initial={room.permissions}
                    busy={busy}
                    save={(permissions) => run("settings", { permissions })}
                  />
                </>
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
      </div>
    ) : null;
  return (
    <main className="workspace mx-auto max-w-5xl space-y-7 px-4 py-7 sm:px-8 [&:has(.live-gallery)>:not(.live-gallery)]:hidden">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <Link href={home}>
          <Brand />
        </Link>
        <div className="flex items-center gap-5">
          <Link className="text-sm text-primary" href={home}>
            {guestKey ? "Home" : "Dashboard"}
          </Link>
          {!guestKey && <Logout />}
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
          {preview ? (
            <InvitationBanner {...preview} />
          ) : (
            <h1 className="page-title">Interview invitation</h1>
          )}
          <p className="description break-words">
            Join as {profile?.name} ({user?.email}). This single-use invitation will be linked to
            this account.
          </p>
          {preview?.pinRequired && <RoomPin onChange={setPin} />}
          <Button
            disabled={busy || !preview || (preview.pinRequired && pin.length !== 6)}
            onClick={() => run("join", { token: invite, pin })}
          >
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
                {room.company} · {room.seat} · {Math.ceil(durationMs(room) / minute)} min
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
                  {room.startedAt
                    ? "Time remaining"
                    : early
                      ? "Starts in"
                      : host
                        ? "Ready to start"
                        : "Waiting for host"}
                </p>
                <p className="text-3xl tabular-nums">
                  {host && !room.startedAt && !early
                    ? countdown(durationMs(room))
                    : countdown((room.startedAt ? deadline(room) : room.scheduledAt) - now)}
                </p>
              </div>
            )}
          </div>
          {ended && room.status !== "removed" ? (
            <>
              {room.seat === "candidate" && room.startedAt && (
                <section role="status" className="panel flex flex-wrap items-center gap-4 p-5">
                  <svg aria-hidden="true" viewBox="0 0 54 54" className="size-12">
                    <circle cx="27" cy="27" r="24" fill="#61e2c0" />
                    <path
                      d="m15 27 8 8 16-17"
                      fill="none"
                      stroke="#142824"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <div className="min-w-0 flex-1 basis-52">
                    <h2 className="section-title">Thank you for joining!</h2>
                    <p className="description">
                      {guestKey
                        ? "This room has ended. You can close this tab."
                        : "Your interview has ended. You can find it in your history."}
                    </p>
                  </div>
                  {!guestKey && (
                    <Link href="/candidate" className={buttonVariants()}>
                      Go to dashboard
                    </Link>
                  )}
                </section>
              )}
              <RoomSummary room={room} />
            </>
          ) : terminal ? (
            <p className="panel p-6">
              {room.status === "removed"
                ? "You have left this room."
                : room.status === "finished"
                  ? "Your session has finished."
                  : "This interview room has ended."}
            </p>
          ) : (
            <>
              {warning && (
                <p
                  role="status"
                  className="rounded-xl bg-amber-300/10 p-3 text-center text-amber-300"
                >
                  {warning}
                </p>
              )}
              {room.mediaId ? (
                <VideoCall
                  key={room.mediaId}
                  view={room}
                  guestKey={guestKey}
                  onEnd={endSession}
                  ending={busy}
                  warning={warning}
                  remaining={countdown(deadline(room) - now)}
                  message={error}
                >
                  {options}
                </VideoCall>
              ) : (
                options
              )}
            </>
          )}
        </>
      )}
    </main>
  );
}
