import { initializeApp as clientApp } from "firebase/app";
import {
  getAuth as clientAuth,
  signInWithEmailAndPassword,
  connectAuthEmulator,
} from "firebase/auth";
import { getFirestore, connectFirestoreEmulator, type Firestore } from "firebase/firestore/lite";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getApps, initializeApp } from "firebase-admin/app";
import { randomUUID } from "node:crypto";

const local =
  process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_ACCOUNT_EMULATORS === "true";
const projectId = local ? "demo-getaway" : process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const apiKey = local ? "demo-key" : process.env.NEXT_PUBLIC_FIREBASE_API_KEY;

async function openStore(admin: Auth) {
  const app = clientApp({ projectId, apiKey }, "interviews");
  const auth = clientAuth(app);
  const db = getFirestore(app);
  let login;
  if (local) {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    connectFirestoreEmulator(db, "127.0.0.1", 8181);
    login = { email: randomUUID() + "@example.test", password: randomUUID() };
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
  const { FIRESTORE_EMULATOR_HOST: db, FIREBASE_AUTH_EMULATOR_HOST: auth } = process.env;
  if (
    !projectId ||
    !apiKey ||
    !(local ? db === "127.0.0.1:8181" && auth === "127.0.0.1:9099" : !db && !auth)
  )
    throw new Error("Invalid Firebase configuration");
  const admin = getAuth(
    getApps().find((a) => a.name === "rooms") ?? initializeApp({ projectId }, "rooms"),
  );
  const user = await admin.verifyIdToken(token).catch(() => null);
  if (!user?.email_verified || user.firebase.sign_in_provider !== "password") return null;
  // Check revocation and deletion without granting the interview service access to Auth.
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
  if (
    account?.localId !== user.uid ||
    account.disabled ||
    !account.emailVerified ||
    Number(account.validSince) > user.auth_time
  )
    return null;
  // Read with the caller's own token. The room service cannot read profiles.
  const base = local ? "http://" + db : "https://firestore.googleapis.com";
  const res = await fetch(
    base +
      "/v1/projects/" +
      projectId +
      "/databases/(default)/documents/profiles/" +
      encodeURIComponent(user.uid),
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
  store ??= openStore(admin).catch((error) => {
    store = undefined;
    throw error;
  });
  return { uid: user.uid, profile, db: await store };
}
