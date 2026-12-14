import { test } from "node:test";
import assert from "node:assert/strict";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8181";
const base = "http://127.0.0.1:" + (process.env.GETAWAY_VIDEO_TEST_PORT || 3232) + "/api/rooms";
const permissions = { camera: true, microphone: true, screen: false };
const setup = {
  title: "Platform engineer",
  scheduledAt: Date.now() + 3600000,
  panelEnabled: true,
  permissions,
};
test("authenticated scheduling, private lobby, concurrent admission and expiring invites", async (t) => {
  const app = initializeApp({ projectId: "demo-getaway" }),
    db = getFirestore(app),
    auth = getAuth(app);
  t.after(async () => {
    await db.terminate();
    await deleteApp(app);
  });
  async function account(role, verified = true) {
    const email = crypto.randomUUID() + "@example.test",
      password = crypto.randomUUID();
    const { uid } = await auth.createUser({ email, emailVerified: verified, password });
    await db
      .doc("profiles/" + uid)
      .set({ name: uid.slice(0, 6), role, company: role === "recruiter" ? "GetAWay" : "" });
    const r = await fetch(
      "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
      },
    );
    const { idToken } = await r.json();
    assert(idToken);
    return { uid, idToken };
  }
  let id;
  const api = async (u, action, data = {}) => {
    const res = await fetch(base, {
      method: "POST",
      headers: { Authorization: "Bearer " + u.idToken, "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, ...data }),
    });
    return { status: res.status, ...(await res.json()) };
  };
  const ok = async (...args) => {
    const r = await api(...args);
    assert.equal(r.status, 200, r.error);
    return r;
  };
  const host = await account("recruiter"),
    a = await account("candidate"),
    b = await account("candidate"),
    panel = await account("recruiter");
  assert.equal(
    (await fetch(base, { method: "POST", body: JSON.stringify({ action: "list" }) })).status,
    401,
  );
  assert.equal((await api(await account("recruiter", false), "create", setup)).status, 401);
  assert.equal((await api(a, "create", setup)).status, 403);
  id = (await ok(host, "create", setup)).id;
  const invite = async (seat = "candidate") => (await ok(host, "invite", { seat })).token;
  const view = async (user) => (await ok(user, "list")).rooms.find((r) => r.id === id);
  assert.equal((await fetch(new URL("/admin", base))).status, 404);
  const first = await invite();
  assert.equal((await api(panel, "join", { token: first })).status, 403);
  await ok(host, "lock", { locked: true });
  assert.equal((await api(a, "join", { token: first })).status, 409);
  const pin = (await view(host)).host.pin;
  assert.match(pin, /^[A-Z0-9]{6}$/);
  await ok(a, "join", { token: first, seat: "host", pin: pin.toLowerCase() });
  assert.equal((await view(a)).pin, undefined);
  await ok(host, "lock", { locked: false });
  assert.equal((await view(a)).seat, "candidate");
  assert.equal((await api(a, "settings", { permissions })).status, 403);
  assert.equal((await api(b, "join", { token: first })).status, 410);
  await ok(b, "join", { token: await invite() });
  await ok(panel, "join", { token: await invite("panel") });
  assert.equal((await api(panel, "start")).status, 403);
  assert.equal((await api(host, "admit", { target: a.uid })).status, 409);
  assert.equal((await api(host, "start")).status, 400);
  await ok(host, "start", { note: "Everyone is ready" });
  assert.equal((await view(host)).host.earlyNote, "Everyone is ready");
  assert.equal((await view(a)).host, undefined);
  assert.equal((await view(panel)).host, undefined);
  const read = async (uid, method = "GET") =>
    fetch(
      "http://127.0.0.1:8181/v1/projects/demo-getaway/databases/(default)/documents/profiles/" +
        uid +
        "/interviews/" +
        id,
      { method, headers: { Authorization: "Bearer " + a.idToken } },
    );
  assert.equal((await read(a.uid)).status, 200);
  assert.equal((await read(host.uid)).status, 403);
  assert.equal((await read(a.uid, "DELETE")).status, 403);
  const results = await Promise.all([a, b].map((u) => api(host, "admit", { target: u.uid })));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  const [active, waiting] = results[0].status === 200 ? [a, b] : [b, a];
  const { sessionId, mediaId } = await view(active);
  assert(mediaId);
  assert.equal((await view(waiting)).mediaId, null);
  assert.equal(
    (await api(waiting, "video", { sessionId, mediaId, seat: "host", uid: host.uid })).status,
    403,
  );
  assert.equal((await api(active, "video", { sessionId, mediaId: "stale" })).status, 409);
  assert(sessionId);
  assert.equal((await view(waiting)).sessionId, null);
  assert.equal((await api(active, "mute", { target: host.uid, mediaId })).status, 403);
  assert.equal((await api(panel, "hold", { target: active.uid, mediaId, sessionId })).status, 403);
  await ok(host, "settings", { permissions: { ...permissions, screen: true } });
  assert.equal((await view(waiting)).permissions.screen, true);
  await ok(host, "remove", { target: active.uid });
  await ok(host, "admit", { target: waiting.uid });
  const second = await view(waiting);
  assert.notEqual(second.sessionId, sessionId);
  assert.notEqual(second.mediaId, mediaId);
  assert.equal((await api(active, "video", { sessionId, mediaId })).status, 403);
  assert.equal((await api(host, "finish", { sessionId })).status, 409);
  assert.equal((await view(active)).status, "removed");
  await ok(host, "remove", { target: panel.uid });
  assert.equal((await view(panel)).seat, "panel");
  const rotated = await view(waiting);
  assert.equal(rotated.sessionId, second.sessionId);
  assert.notEqual(rotated.mediaId, second.mediaId);
  assert.equal(
    (await api(panel, "video", { sessionId: rotated.sessionId, mediaId: rotated.mediaId })).status,
    403,
  );
  for (let i = 0; i < 4; i++)
    await ok(await account("recruiter"), "join", { token: await invite("panel") });
  assert.equal((await api(panel, "join", { token: await invite("panel") })).status, 409);
  for (let i = 0; i < 9; i++)
    await ok(await account("candidate"), "join", { token: await invite() });
  const last = await Promise.all([account("candidate"), account("candidate")]);
  const tokens = [await invite(), await invite()];
  const race = await Promise.all(last.map((u, i) => api(u, "join", { token: tokens[i] })));
  assert.deepEqual(race.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await view(host)).host.waiting.length, 10);
  const winner = race.findIndex((r) => r.status === 200);
  await ok(host, "remove", { target: last[winner].uid });
  await ok(last[1 - winner], "join", { token: tokens[1 - winner] });
  await ok(last[1 - winner], "leave");
  await ok(last[winner], "join", { token: await invite() });
  const late = await invite();
  await ok(host, "end");
  assert.equal((await api(active, "join", { token: late })).status, 410);
  assert.equal((await view(waiting)).status, "ended");
  await db.doc("profiles/" + a.uid + "/interviews/" + id).update({ expiresAt: new Date(0) });
  assert.equal((await read(a.uid)).status, 403);
  assert.equal(await view(a), undefined);
  id = (await ok(host, "create", { ...setup, panelEnabled: false })).id;
  assert.equal((await api(host, "invite", { seat: "panel" })).status, 400);
  await ok(host, "start", { skip: true });
  await db.doc("rooms/" + id).update({ startedAt: Date.now() - 3600001 });
  assert.equal((await api(host, "invite", { seat: "candidate" })).status, 410);
  await ok(host, "create", setup);
  await ok(host, "create", setup);
});
