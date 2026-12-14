import { initializeApp as clientApp } from "firebase/app";
import {
  getAuth as clientAuth,
  signInWithEmailAndPassword,
  connectAuthEmulator,
} from "firebase/auth";
import { getFirestore, connectFirestoreEmulator, type Firestore } from "firebase/firestore/lite";

import { randomUUID } from "node:crypto";

const local =
  process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_ACCOUNT_EMULATORS === "true";
const projectId = local ? "demo-getaway" : process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const apiKey = local ? "demo-key" : process.env.NEXT_PUBLIC_FIREBASE_API_KEY;

async function openStore() {
  const app = clientApp({ projectId, apiKey }, "interviews");
  const auth = clientAuth(app);
  const db = getFirestore(app);
  let login;
  if (local) {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    connectFirestoreEmulator(db, "127.0.0.1", 8181);
    login = { email: randomUUID() + "@example.test", password: randomUUID() };
    const { getAuth } = await import("firebase-admin/auth");
    const { getApps, initializeApp } = await import("firebase-admin/app");
    const admin = getAuth(
      getApps().find((a) => a.name === "rooms") ?? initializeApp({ projectId }, "rooms"),
    );
    const { uid } = await admin.createUser(login);
    await admin.setCustomUserClaims(uid, { roomService: true });
  } else {
    login = JSON.parse(process.env.ROOM_SERVICE_LOGIN || "{}");
  }
  const { user } = await signInWithEmailAndPassword(auth, login.email, login.password);
  if (!(await user.getIdTokenResult()).claims.roomService)
    throw new Error("Missing room service claim");
  return db;
}
let store: Promise<Firestore> | undefined;
export async function caller(token: string) {
  const { db, auth } = configuration();
  // Firebase validates the ID token against this project's API key. A second
  // check in Firestore enforces the verified email and password provider.
  const origin = local
    ? "http://" + auth + "/identitytoolkit.googleapis.com"
    : "https://identitytoolkit.googleapis.com";
  const result = await fetch(origin + "/v1/accounts:lookup?key=" + apiKey, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken: token }),
    cache: "no-store",
  });
  if (result.status === 400) return null;
  if (!result.ok) throw new Error("Account lookup failed");
  const account = (await result.json()).users?.[0];
  if (!account?.localId) return null;
  // Only use claims after accounts:lookup has authenticated this exact token.
  const claims = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
  const uid = account.localId as string;
  if (
    claims.sub !== uid ||
    claims.aud !== projectId ||
    claims.iss !== "https://securetoken.google.com/" + projectId ||
    claims.firebase?.sign_in_provider !== "password" ||
    claims.email_verified !== true ||
    !Number.isFinite(claims.auth_time) ||
    account.disabled ||
    !account.emailVerified ||
    Number(account.validSince) > claims.auth_time
  )
    return null;
  // Read with the caller's own token. The room service cannot read profiles.
  const base = local ? "http://" + db : "https://firestore.googleapis.com";
  const res = await fetch(
    base +
      "/v1/projects/" +
      projectId +
      "/databases/(default)/documents/profiles/" +
      encodeURIComponent(uid),
    { headers: { Authorization: "Bearer " + token }, cache: "no-store" },
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Profile lookup failed");
  const { fields } = await res.json();
  const profile = {
    role: fields.role.stringValue as string,
    name: fields.name.stringValue as string,
    company: fields.company.stringValue as string,
  };
  return { uid, profile, db: await roomStore() };
}

function configuration() {
  const { FIRESTORE_EMULATOR_HOST: db, FIREBASE_AUTH_EMULATOR_HOST: auth } = process.env;
  if (
    !projectId ||
    !apiKey ||
    !(local ? db === "127.0.0.1:8181" && auth === "127.0.0.1:9099" : !db && !auth)
  )
    throw new Error("Invalid Firebase configuration");
  return { db, auth };
}
export function roomStore() {
  configuration();
  return (store ??= openStore().catch((error) => {
    store = undefined;
    throw error;
  }));
}
