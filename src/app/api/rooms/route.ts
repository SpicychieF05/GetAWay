import { liveKitServer } from "@/lib/livekit/server";
import { TrackSource } from "livekit-server-sdk";
import { randomInt, createHash, randomBytes, randomUUID } from "node:crypto";
import { caller, roomStore } from "./store";
import {
  Timestamp,
  doc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  getDoc,
  runTransaction,
} from "firebase/firestore/lite";
import {
  deadline,
  durations,
  durationMs,
  minute,
  settle,
  available,
  hour,
  type RoomInfo,
  type RoomView,
  type Permissions,
  type HostDetails,
  type Person,
} from "@/lib/rooms";

type Room = RoomInfo &
  HostDetails & {
    owner: string;
    sessionId: string | null;
    mediaId?: string | null;
    pinFailures?: Record<string, { count: number; retryAt: number }>;
    issued: number;
  };
function roomPin() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ",
    digits = "23456789";
  const pick = (alphabet: string) => alphabet[randomInt(alphabet.length)];
  const chars = [
    pick(letters),
    pick(digits),
    ...Array.from({ length: 4 }, () => pick(letters + digits)),
  ];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}
const day = 24 * hour;
const digest = (token: string) => createHash("sha256").update(token).digest("hex");
class Problem extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
function check(condition: unknown, message: string, status = 400): asserts condition {
  if (!condition) throw new Problem(message, status);
}
function text(value: unknown, max: number) {
  check(
    typeof value === "string" &&
      value.trim().length <= max &&
      !Array.from(value).some((c) => c.charCodeAt(0) < 32),
    "Invalid text",
  );
  return value.trim();
}
function permissions(value: Partial<Permissions> | null): Permissions {
  check(
    typeof value?.camera === "boolean" &&
      typeof value.microphone === "boolean" &&
      typeof value.screen === "boolean",
    "Invalid requirements",
  );
  return { camera: value.camera, microphone: value.microphone, screen: value.screen };
}
function roomInfo(room: Room): RoomInfo {
  return {
    id: room.id,
    accountRequired: room.accountRequired !== false,
    title: room.title,
    company: room.company,
    createdAt: room.createdAt,
    scheduledAt: room.scheduledAt,
    durationMinutes: durationMs(room) / minute,
    startedAt: room.startedAt,
    endedAt: room.endedAt,
    locked: room.locked,
    panelEnabled: room.panelEnabled,
    permissions: room.permissions,
  };
}
function response(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    check(typeof body?.action === "string", "Invalid action.");
    const { action } = body;
    const id = action === "create" ? randomUUID() : body.id;
    if (action !== "list")
      check(typeof id === "string" && /^[0-9a-f-]{36}$/.test(id), "Invalid room link.");
    const auth = request.headers.get("authorization");
    const bearer = auth?.match(/^Bearer (\S+)$/)?.[1];
    const guestKey = auth?.match(/^Guest ([a-f0-9]{64})$/)?.[1];
    const joining = action === "guestJoin";
    if (joining || action === "preview") {
      check(
        typeof body.token === "string" && /^[a-f0-9]{64}$/.test(body.token),
        "Invalid invitation.",
      );
    } else if (guestKey) {
      check(["guestStatus", "video", "leave"].includes(action), "Guests cannot manage rooms.", 403);
    } else check(bearer && action !== "guestStatus", "Sign in to continue.", 401);

    const user = bearer ? await caller(bearer) : null;
    if (bearer) check(user, "Sign in with a verified email.", 401);
    const db = user?.db ?? (await roomStore());
    if (action === "preview") {
      const ref = doc(db, "rooms", id);
      const ticket = (await getDoc(doc(ref, "invites", digest(body.token)))).data();
      check(ticket && ticket.expiresAt > Date.now(), "Invitation already used or expired.", 410);
      const room = (await getDoc(ref)).data() as Room | undefined;
      check(room && deadline(room) > Date.now(), "This room has ended or expired.", 410);
      return response({
        title: room.title,
        company: room.company,
        scheduledAt: room.scheduledAt,
        pinRequired: ticket.seat === "candidate" && room.locked,
        guestAllowed: ticket.seat === "candidate" && room.accountRequired === false,
      });
    }
    // Only the tab that redeemed the invitation receives this random key.
    // The room stores its scoped hash, never the key itself.
    const secret = joining ? randomBytes(32).toString("hex") : guestKey;
    const guestId = secret ? "guest-" + digest(id + ":" + secret) : null;
    const uid = guestId ?? user!.uid;
    const guestName = joining ? text(body.name, 100) : "";
    const email = joining ? text(body.email ?? "", 254) : "";
    if (joining) {
      check(guestName, "Enter your name.");
      check(
        !email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
        "Enter a valid email or leave it blank.",
      );
    }
    const profile = guestId ? { role: "candidate", name: guestName, company: "" } : user!.profile;
    const views = (id: string) => collection(db, "profiles", id, "interviews");
    if (action === "list") {
      const docs = await getDocs(
        query(
          views(uid),
          where("expiresAt", ">", Timestamp.now()),
          orderBy("expiresAt", "desc"),
          limit(100),
        ),
      );
      const usage =
        profile?.role === "recruiter"
          ? settle((await getDoc(doc(db, "roomLimits", uid))).data(), Date.now())
          : undefined;
      return response({ usage, rooms: docs.docs.map((d) => d.data()) });
    }
    const ref = doc(db, "rooms", id);
    if (action === "guestStatus") {
      const room = (await getDoc(ref)).data() as Room | undefined;
      check(room, "Interview unavailable.", 404);
      const active = room.active?.uid === uid;
      const waiting = room.waiting.find((person) => person.uid === uid);
      check(
        active || waiting || room.attendance?.some((person) => person.uid === uid),
        "Guest session unavailable.",
        403,
      );
      if (deadline(room) <= Date.now())
        return response({
          terminal: "This room has ended.",
          view: {
            ...roomInfo(room),
            seat: "candidate",
            status: "ended",
            sessionId: null,
            mediaId: null,
          },
        });
      if (!active && !waiting) return response({ terminal: "You are no longer in this room." });
      const view: RoomView = {
        ...roomInfo(room),
        seat: "candidate",
        status: active ? "active" : "waiting",
        sessionId: active ? room.sessionId : null,
        mediaId: active ? (room.mediaId ?? null) : null,
      };
      return response({ view });
    }
    if (action === "mute") {
      const room = (await getDoc(ref)).data() as Room | undefined;
      check(room && room.owner === uid, "Only the host can mute others.", 403);
      check(
        room.mediaId && room.mediaId === body.mediaId && deadline(room) > Date.now(),
        "Refresh the call.",
        409,
      );
      const target = body.target;
      check(
        typeof target === "string" &&
          (room.active?.uid === target || room.panel.some((p) => p.uid === target && !p.held)),
        "Participant unavailable.",
        409,
      );
      const video = liveKitServer();
      check(
        process.env.NEXT_PUBLIC_ACCOUNT_EMULATORS !== "true" ||
          video.url.startsWith("ws://127.0.0.1:"),
        "Local server required.",
        503,
      );
      try {
        const person = await video.rooms.getParticipant(room.mediaId, target);
        const mic = person.tracks.find((t) => t.source === TrackSource.MICROPHONE);
        if (mic && !mic.muted)
          await video.rooms.mutePublishedTrack(room.mediaId, target, mic.sid, true);
      } catch {
        throw new Problem("Could not mute this participant. Check that they are connected.", 409);
      }
      return response({ id });
    }
    if (action === "video") {
      const authorize = async () => {
        const room = (await getDoc(ref)).data() as Room | undefined;
        check(
          room?.startedAt && deadline(room) > Date.now() + 1000,
          "This session is no longer active.",
          409,
        );
        const seat =
          room.owner === uid
            ? "host"
            : room.active?.uid === uid && room.sessionId && room.sessionId === body.sessionId
              ? "candidate"
              : room.panel.some((p) => p.uid === uid && !p.held)
                ? "panel"
                : null;
        check(seat, "You must be admitted before joining.", 403);
        check(
          room.mediaId && room.mediaId === body.mediaId,
          "Refresh your room before joining.",
          409,
        );
        return {
          seat,
          mediaId: room.mediaId,
          until: deadline(room),
          name: guestId ? room.active!.name : profile.name,
        };
      };
      const { seat, mediaId, name } = await authorize();
      check(
        profile?.role === (seat === "candidate" ? "candidate" : "recruiter"),
        "Check your account role.",
        403,
      );
      const video = liveKitServer();
      check(
        process.env.NEXT_PUBLIC_ACCOUNT_EMULATORS !== "true" ||
          video.url.startsWith("ws://127.0.0.1:"),
        "Use a local LiveKit server for emulator tests.",
        503,
      );
      await video.rooms.createRoom({
        name: mediaId,
        maxParticipants: 6,
        emptyTimeout: 60,
        departureTimeout: 15,
      });
      const { until } = await authorize();
      const token = await video.joinToken(
        mediaId,
        uid,
        name,
        seat,
        Math.max(1, Math.min(60, Math.floor((until - Date.now()) / 1000))),
      );
      return response({ url: video.url, token });
    }
    const result = await runTransaction(db, async (tx) => {
      const now = Date.now();
      check(profile, "Finish your profile first.", 403);
      let room: Room;
      let disconnect: string | null = null;
      let priorMedia: string | null = null;
      const outgoing: {
        person: Person;
        seat: "candidate" | "panel";
        status: "finished" | "removed";
      }[] = [];
      if (action === "create") {
        check(profile.role === "recruiter", "Only recruiters can create interviews.", 403);
        const title = text(body.title, 100);
        check(title, "Enter an interview title.");
        const scheduledAt = body.scheduledAt ?? now;
        check(
          Number.isSafeInteger(scheduledAt) &&
            scheduledAt >= now - 60000 &&
            scheduledAt <= now + 90 * day,
          "Choose a time within the next 90 days.",
        );
        const durationMinutes = body.durationMinutes ?? 15;
        check(
          durations.includes(durationMinutes),
          "Choose a duration from 10 to 30 minutes in five-minute steps.",
        );
        room = {
          id,
          title,
          owner: uid,
          company: profile.company,
          createdAt: now,
          scheduledAt,
          durationMinutes,
          startedAt: null,
          endedAt: null,
          locked: false,
          accountRequired: body.accountRequired !== false,
          panelEnabled: body.panelEnabled === true,
          permissions: permissions(body.permissions),
          waiting: [],
          panel: [],
          active: null,
          sessionId: null,
          earlyNote: "",
          completed: 0,
          attendance: [{ uid, name: profile.name, seat: "host", joinedAt: now }],
          issued: 0,
        };
      } else {
        const data = (await tx.get(ref)).data() as Room | undefined;
        check(data, "Interview unavailable.", 404);
        room = data;
        priorMedia = room.mediaId ?? null;
        const host = room.owner === uid;
        check(
          host || joining || action === "join" || action === "leave",
          "Only the host can do that.",
          403,
        );
        check(now < deadline(room), "This room has ended or expired.", 410);
        if (action === "invite" || joining || action === "join") {
          if (action === "invite") {
            check(
              body.seat === "candidate" || (body.seat === "panel" && room.panelEnabled),
              "Panel invitations are disabled.",
            );
            check(room.issued < 100, "Invitation limit reached.", 429);
            const token = randomBytes(32).toString("hex");
            tx.set(doc(ref, "invites", digest(token)), {
              seat: body.seat,
              expiresAt: deadline(room),
            });
            tx.update(ref, { issued: room.issued + 1 });
            return { token };
          }
          check(
            typeof body.token === "string" && /^[a-f0-9]{64}$/.test(body.token),
            "Invalid invitation.",
          );
          const invite = doc(ref, "invites", digest(body.token));
          const ticket = (await tx.get(invite)).data();
          check(ticket && ticket.expiresAt > now, "Invitation already used or expired.", 410);
          check(
            !host &&
              room.active?.uid !== uid &&
              ![...room.panel, ...room.waiting].some((p) => p.uid === uid),
            "You have already joined.",
            409,
          );
          check(ticket.seat === "candidate" || ticket.seat === "panel", "Invalid invitation.", 403);
          if (joining)
            check(
              ticket.seat === "candidate" && room.accountRequired === false,
              "Sign in with a verified account for this invitation.",
              403,
            );
          if (ticket.seat === "candidate" && room.locked) {
            const failure = room.pinFailures?.[invite.id];
            check(
              !failure || now >= failure.retryAt,
              "Too many PIN attempts. Wait a minute and try again.",
              429,
            );
            if (
              !room.pin ||
              typeof body.pin !== "string" ||
              body.pin.trim().toUpperCase() !== room.pin
            ) {
              const count = (failure?.count ?? 0) + 1;
              tx.update(ref, {
                ["pinFailures." + invite.id]: {
                  count: count % 5,
                  retryAt: count % 5 === 0 ? now + 60000 : 0,
                },
              });
              return { invalidPin: true };
            }
          }
          const person: Person = {
            uid,
            name: profile.name,
            ...(joining ? { guest: true, ...(email ? { email } : {}) } : {}),
          };
          if (ticket.seat === "panel") {
            check(
              room.panelEnabled && profile.role === "recruiter",
              "Use an interviewer account.",
              403,
            );
            check(room.panel.length < 4, "Panel full.", 409);
            room.panel.push(person);
          } else {
            check(profile.role === "candidate", "Use a candidate account.", 403);
            check(room.waiting.length < 10, "Waiting room full. Try again later.", 409);
            room.waiting.push(person);
          }
          // Count the first accepted invitation once, even after leaving and rejoining.
          if (room.attendance && !room.attendance.some((entry) => entry.uid === uid)) {
            room.attendance.push({ uid, name: person.name, seat: ticket.seat, joinedAt: now });
          }
          tx.update(invite, { expiresAt: 0 });
        } else if (action === "start") {
          check(!room.startedAt, "Already started.", 409);
          if (now < room.scheduledAt) {
            room.earlyNote = text(body.note ?? "", 240);
            check(room.earlyNote || body.skip === true, "Enter a reason or skip the note.");
          }
          const refUsage = doc(db, "roomLimits", uid);
          const usage = settle((await tx.get(refUsage)).data(), now);
          const length = Math.min(durationMs(room), available(usage));
          check(
            length >= 1000,
            "No interview time available. End another active room or wait until 05:30 IST.",
            429,
          );
          room.durationMinutes = length / minute;
          room.startedAt = usage.updatedAt;
          usage.running[id] = deadline(room);
          tx.set(refUsage, usage);
          // Keep the host connected when the first candidate is admitted.
          room.mediaId = randomUUID();
        } else if (action === "access") {
          check(typeof body.accountRequired === "boolean", "Choose an account requirement.");
          room.accountRequired = body.accountRequired;
        } else if (action === "settings") {
          room.permissions = permissions(body.permissions);
        } else if (action === "lock") {
          check(typeof body.locked === "boolean", "Invalid lock setting.");
          room.locked = body.locked;
          room.pinFailures = {};
          if (room.locked) room.pin = roomPin();
          else delete room.pin;
        } else if (action === "hold" || action === "resumePanel") {
          check(
            room.startedAt && room.mediaId && body.mediaId === room.mediaId,
            "Refresh the room.",
            409,
          );
          const member = room.panel.find((p) => p.uid === body.target);
          if (action === "resumePanel") {
            check(member?.held, "Interviewer unavailable.", 409);
            delete member.held;
          } else {
            if (member) {
              check(!member.held, "Already waiting.", 409);
              member.held = true;
            } else {
              check(
                room.active &&
                  room.active.uid === body.target &&
                  room.sessionId &&
                  body.sessionId === room.sessionId,
                "Candidate unavailable.",
                409,
              );
              tx.update(doc(ref, "sessions", room.sessionId), {
                endedAt: now,
                expiresAt: Timestamp.fromMillis(now + 10 * day),
              });
              room.waiting.unshift(room.active);
              room.active = null;
              room.sessionId = null;
            }
            disconnect = body.target;
          }
        } else if (action === "admit") {
          check(
            room.startedAt && !room.active,
            "Start the room and finish any active session first.",
            409,
          );
          const next = room.waiting.find((p) => p.uid === body.target);
          check(next, "Candidate is no longer waiting.", 409);
          room.waiting = room.waiting.filter((p) => p.uid !== next.uid);
          room.active = next;
          room.sessionId = randomUUID();
          room.mediaId ??= randomUUID();
          tx.set(doc(ref, "sessions", room.sessionId), {
            candidate: next.uid,
            startedAt: now,
            endedAt: null,
            expiresAt: Timestamp.fromMillis(deadline(room) + 10 * day),
          });
        } else if (["remove", "leave", "finish", "end", "cancel"].includes(action)) {
          const target = action === "leave" ? uid : body.target;
          if (action === "cancel") check(!room.startedAt, "This room has already started.", 409);
          const end = action === "cancel" || action === "end" || action === "finish";
          const active = room.active;
          if (action === "finish")
            check(
              active && body.sessionId === room.sessionId,
              "Session changed. Refresh the room.",
              409,
            );
          if (end && room.startedAt) {
            const refUsage = doc(db, "roomLimits", uid);
            const usage = settle((await tx.get(refUsage)).data(), now);
            delete usage.running[id];
            tx.set(refUsage, usage);
          }
          if (active && (end || active.uid === target)) {
            tx.update(doc(ref, "sessions", room.sessionId!), {
              endedAt: now,
              expiresAt: Timestamp.fromMillis(now + 10 * day),
            });
            outgoing.push({
              person: active,
              seat: "candidate",
              status: end ? "finished" : "removed",
            });
            room.active = null;
            room.sessionId = null;
            room.mediaId = end ? null : randomUUID();
            room.completed++;
          } else if (!end) {
            const person = [...room.waiting, ...room.panel].find((p) => p.uid === target);
            check(person, "Participant unavailable.", 409);
            outgoing.push({
              person,
              seat: room.panel.some((p) => p.uid === target) ? "panel" : "candidate",
              status: "removed",
            });
            room.waiting = room.waiting.filter((p) => p.uid !== target);
            // A removed panelist may still have a valid token. Rotate the media room
            // so it cannot reconnect to the remaining participants.
            if (room.mediaId && room.panel.some((p) => p.uid === target))
              room.mediaId = randomUUID();
            room.panel = room.panel.filter((p) => p.uid !== target);
          }
          if (end) {
            room.endedAt = now;
            room.mediaId = null;
          }
        } else throw new Problem("Unknown room action.");
      }
      // Only server-side state contains the roster. Each member listens to their own projection.
      const { owner, waiting, panel, active, sessionId, earlyNote, completed } = room;
      const info = roomInfo(room);
      const expiresAt = Timestamp.fromMillis(deadline(room) + 10 * day);
      const publish = (userId: string, seat: RoomView["seat"], status: RoomView["status"]) => {
        if (userId.startsWith("guest-")) return;
        const view: RoomView = {
          ...info,
          seat,
          status: room.endedAt ? "ended" : status,
          sessionId: status !== "waiting" ? sessionId : null,
          mediaId: status !== "waiting" ? (room.mediaId ?? null) : null,
        };
        if (seat === "host")
          view.host = {
            ...(room.pin && !room.endedAt ? { pin: room.pin } : {}),
            waiting,
            panel,
            active,
            earlyNote,
            completed,
            ...(room.attendance ? { attendance: room.attendance } : {}),
          };
        tx.set(doc(views(userId), id), { ...view, expiresAt });
      };
      tx.set(ref, room);
      publish(owner, "host", "joined");
      // Joining and leaving must not trigger a write to every waiting account.
      const broadcast = [
        "hold",
        "resumePanel",
        "cancel",
        "start",
        "admit",
        "end",
        "finish",
        "settings",
        "lock",
      ].includes(action);
      for (const p of panel)
        if (broadcast || priorMedia !== room.mediaId || p.uid === uid)
          publish(p.uid, "panel", p.held ? "waiting" : "joined");
      for (const p of waiting)
        if (broadcast || p.uid === uid) publish(p.uid, "candidate", "waiting");
      if (active && (broadcast || priorMedia !== room.mediaId))
        publish(active.uid, "candidate", "active");
      for (const { person, status, seat } of outgoing)
        if (!person.guest)
          tx.set(doc(views(person.uid), id), {
            ...info,
            seat,
            status: room.endedAt ? "ended" : status,
            sessionId: null,
            expiresAt: Timestamp.fromMillis(now + 10 * day),
          });
      return {
        id,
        disconnect,
        media: room.mediaId,
        close: priorMedia !== room.mediaId ? priorMedia : null,
      };
    });
    if ("invalidPin" in result)
      return response({ error: "Enter the six-character room PIN from your host." }, 409);
    if (result.disconnect && result.media) {
      try {
        const video = liveKitServer();
        if (
          process.env.NEXT_PUBLIC_ACCOUNT_EMULATORS !== "true" ||
          video.url.startsWith("ws://127.0.0.1:")
        )
          await video.rooms.removeParticipant(result.media, result.disconnect);
      } catch (err) {
        if ((err as { status?: number }).status !== 404)
          return response({
            id,
            warning:
              "Moved to waiting, but media disconnect is unconfirmed. Pause the interview until they disconnect.",
          });
      }
    }
    if ("close" in result && result.close) {
      try {
        const video = liveKitServer();
        if (
          process.env.NEXT_PUBLIC_ACCOUNT_EMULATORS !== "true" ||
          video.url.startsWith("ws://127.0.0.1:")
        )
          await video.rooms.deleteRoom(result.close);
      } catch (err) {
        if ((err as { status?: number }).status !== 404)
          return response({
            id,
            warning: "Room updated. Provider disconnect could not be confirmed.",
          });
      }
    }
    if (joining) return response({ guestKey: secret });
    return response("token" in result ? { token: result.token } : { id });
  } catch (e) {
    if (e instanceof Problem) return response({ error: e.message }, e.status);
    console.error("Room service error", (e as { code?: string }).code ?? "unavailable");
    return response(
      { error: "Room service unavailable. Check the server configuration or retry." },
      503,
    );
  }
}
