import { liveKitServer } from "@/lib/livekit/server";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import {
  deadline,
  hour,
  type RoomInfo,
  type RoomView,
  type Permissions,
  type HostDetails,
  type Person,
} from "@/lib/rooms";
import type { Profile } from "@/lib/firebase/accounts";

type Room = RoomInfo &
  HostDetails & {
    owner: string;
    sessionId: string | null;
    mediaId?: string | null;
    issued: number;
  };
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
function services() {
  const local =
    process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_ACCOUNT_EMULATORS === "true";
  const projectId = local ? "demo-getaway" : process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const {
    FIRESTORE_EMULATOR_HOST: db,
    FIREBASE_AUTH_EMULATOR_HOST: auth,
    FIREBASE_SERVICE_ACCOUNT: credentials,
  } = process.env;
  check(
    projectId && (local ? db === "127.0.0.1:8181" && auth === "127.0.0.1:9099" : !db && !auth),
    "Check the Firebase server settings.",
    503,
  );
  const app =
    getApps().find((a) => a.name === "rooms") ??
    initializeApp(
      {
        projectId,
        ...(!local && credentials ? { credential: cert(JSON.parse(credentials)) } : {}),
      },
      "rooms",
    );
  return { auth: getAuth(app), db: getFirestore(app) };
}
function response(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}
export async function POST(request: Request) {
  try {
    const bearer = request.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
    check(bearer, "Sign in to continue.", 401);
    const { auth, db } = services();
    const user = await auth.verifyIdToken(bearer, true).catch(() => null);
    check(
      user?.email_verified && user.firebase.sign_in_provider === "password",
      "Sign in with a verified email.",
      401,
    );
    const uid = user.uid;
    const body = await request.json().catch(() => null);
    check(typeof body?.action === "string", "Invalid action.");
    const { action } = body;
    const views = (id: string) => db.collection("profiles").doc(id).collection("interviews");
    if (action === "list") {
      const docs = await views(uid)
        .where("expiresAt", ">", Timestamp.now())
        .orderBy("expiresAt", "desc")
        .limit(100)
        .get();
      return response({ rooms: docs.docs.map((d) => d.data()) });
    }
    const id = action === "create" ? randomUUID() : body.id;
    check(typeof id === "string" && /^[0-9a-f-]{36}$/.test(id), "Invalid room link.");
    const ref = db.collection("rooms").doc(id);
    if (action === "video") {
      const authorize = async () => {
        const room = (await ref.get()).data() as Room | undefined;
        check(
          room?.active &&
            room.startedAt &&
            deadline(room) > Date.now() + 1000 &&
            room.sessionId &&
            room.sessionId === body.sessionId,
          "This session is no longer active.",
          409,
        );
        const seat =
          room.owner === uid
            ? "host"
            : room.active.uid === uid
              ? "candidate"
              : room.panel.some((p) => p.uid === uid)
                ? "panel"
                : null;
        check(seat, "You must be admitted before joining.", 403);
        check(
          room.mediaId && room.mediaId === body.mediaId,
          "Refresh your room before joining.",
          409,
        );
        return { seat, mediaId: room.mediaId, until: deadline(room) };
      };
      const { seat, mediaId } = await authorize();
      const profile = (await db.collection("profiles").doc(uid).get()).data() as
        Profile | undefined;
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
        profile.name,
        seat,
        Math.max(1, Math.min(60, Math.floor((until - Date.now()) / 1000))),
      );
      return response({ url: video.url, token });
    }
    const result = await db.runTransaction(async (tx) => {
      const now = Date.now();
      const profile = (await tx.get(db.collection("profiles").doc(uid))).data() as
        Profile | undefined;
      check(profile, "Finish your profile first.", 403);
      let room: Room;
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
        const quota = db.collection("roomLimits").doc(uid);
        const bucket = Math.floor(now / day);
        const previous = (await tx.get(quota)).data();
        const count = previous?.bucket === bucket ? previous.count : 0;
        check(count < 3, "Daily limit reached. You can create three rooms per UTC day.", 429);
        tx.set(quota, { bucket, count: count + 1 });
        room = {
          id,
          title,
          owner: uid,
          company: profile.company,
          createdAt: now,
          scheduledAt,
          startedAt: null,
          endedAt: null,
          locked: false,
          panelEnabled: body.panelEnabled === true,
          permissions: permissions(body.permissions),
          waiting: [],
          panel: [],
          active: null,
          sessionId: null,
          earlyNote: "",
          completed: 0,
          issued: 0,
        };
      } else {
        const data = (await tx.get(ref)).data() as Room | undefined;
        check(data, "Interview unavailable.", 404);
        room = data;
        priorMedia = room.mediaId ?? null;
        const host = room.owner === uid;
        check(host || action === "join" || action === "leave", "Only the host can do that.", 403);
        check(now < deadline(room), "This room has ended or expired.", 410);
        if (action === "invite" || action === "join") {
          check(!room.locked, "The room is locked.", 409);
          if (action === "invite") {
            check(
              body.seat === "candidate" || (body.seat === "panel" && room.panelEnabled),
              "Panel invitations are disabled.",
            );
            check(room.issued < 100, "Invitation limit reached.", 429);
            const token = randomBytes(32).toString("hex");
            tx.create(ref.collection("invites").doc(digest(token)), {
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
          const invite = ref.collection("invites").doc(digest(body.token));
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
          const person = { uid, name: profile.name };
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
          tx.delete(invite);
        } else if (action === "start") {
          check(!room.startedAt, "Already started.", 409);
          if (now < room.scheduledAt) {
            room.earlyNote = text(body.note ?? "", 240);
            check(room.earlyNote || body.skip === true, "Enter a reason or skip the note.");
          }
          room.startedAt = now;
        } else if (action === "settings") {
          room.permissions = permissions(body.permissions);
        } else if (action === "lock") {
          check(typeof body.locked === "boolean", "Invalid lock setting.");
          room.locked = body.locked;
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
          room.mediaId = randomUUID();
          tx.create(ref.collection("sessions").doc(room.sessionId), {
            candidate: next.uid,
            startedAt: now,
            endedAt: null,
            expiresAt: Timestamp.fromMillis(deadline(room) + 10 * day),
          });
        } else if (["remove", "leave", "finish", "end"].includes(action)) {
          const target = action === "leave" ? uid : body.target;
          const end = action === "end";
          const active = room.active;
          if (action === "finish")
            check(
              active && body.sessionId === room.sessionId,
              "Session changed. Refresh the room.",
              409,
            );
          if (active && (end || action === "finish" || active.uid === target)) {
            tx.update(ref.collection("sessions").doc(room.sessionId!), {
              endedAt: now,
              expiresAt: Timestamp.fromMillis(now + 10 * day),
            });
            outgoing.push({
              person: active,
              seat: "candidate",
              status: action === "finish" || end ? "finished" : "removed",
            });
            room.active = null;
            room.sessionId = null;
            room.mediaId = null;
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
          if (end) room.endedAt = now;
        } else throw new Problem("Unknown room action.");
      }
      // Only server-side state contains the roster. Each member listens to their own projection.
      const { owner, waiting, panel, active, sessionId, earlyNote, completed } = room;
      const info: RoomInfo = {
        id,
        title: room.title,
        company: room.company,
        createdAt: room.createdAt,
        scheduledAt: room.scheduledAt,
        startedAt: room.startedAt,
        endedAt: room.endedAt,
        locked: room.locked,
        panelEnabled: room.panelEnabled,
        permissions: room.permissions,
      };
      const expiresAt = Timestamp.fromMillis(deadline(room) + 10 * day);
      const publish = (userId: string, seat: RoomView["seat"], status: RoomView["status"]) => {
        const view: RoomView = {
          ...info,
          seat,
          status: room.endedAt ? "ended" : status,
          sessionId: status === "active" || seat !== "candidate" ? sessionId : null,
          mediaId: status === "active" || seat !== "candidate" ? (room.mediaId ?? null) : null,
        };
        if (seat === "host") view.host = { waiting, panel, active, earlyNote, completed };
        tx.set(views(userId).doc(id), { ...view, expiresAt });
      };
      tx.set(ref, room);
      publish(owner, "host", "joined");
      // Joining and leaving must not trigger a write to every waiting account.
      const broadcast = ["start", "end", "settings", "lock"].includes(action);
      for (const p of panel)
        if (broadcast || priorMedia !== room.mediaId || p.uid === uid)
          publish(p.uid, "panel", "joined");
      for (const p of waiting)
        if (broadcast || p.uid === uid) publish(p.uid, "candidate", "waiting");
      if (active && (broadcast || priorMedia !== room.mediaId))
        publish(active.uid, "candidate", "active");
      for (const { person, status, seat } of outgoing)
        tx.set(views(person.uid).doc(id), {
          ...info,
          seat,
          status,
          sessionId: null,
          expiresAt: Timestamp.fromMillis(now + 10 * day),
        });
      return { id, close: priorMedia !== room.mediaId ? priorMedia : null };
    });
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
    return response("token" in result ? { token: result.token } : { id });
  } catch (e) {
    if (e instanceof Problem) return response({ error: e.message }, e.status);
    return response(
      { error: "Room service unavailable. Check the server configuration or retry." },
      503,
    );
  }
}
