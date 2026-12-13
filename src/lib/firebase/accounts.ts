import { initializeApp, getApps } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";

export type Profile = {
  name: string;
  role: "candidate" | "recruiter";
  company: string;
  companyType?: string;
  stage?: string;
  domain?: string;
};
const local =
  process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_ACCOUNT_EMULATORS === "true";

export const demoCandidate =
  process.env.NODE_ENV === "development" && local
    ? { email: "candidate@getaway.test", password: "GetAWayDemo26!" }
    : null;

function initialize() {
  const projectId = local ? "demo-getaway" : process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const apiKey = local ? "demo-key" : process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!projectId || !apiKey || (local && !["localhost", "127.0.0.1"].includes(location.hostname)))
    return null;
  const existing = getApps().find((app) => app.name === "accounts");
  const app =
    existing ??
    initializeApp(
      {
        projectId,
        apiKey,
        authDomain: local
          ? "demo-getaway.firebaseapp.com"
          : process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || projectId + ".firebaseapp.com",
        appId: local ? undefined : process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
      },
      "accounts",
    );
  const auth = getAuth(app),
    db = getFirestore(app);
  if (local && !existing) {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    connectFirestoreEmulator(db, "127.0.0.1", 8181);
  }
  return { auth, db };
}
let services: ReturnType<typeof initialize>;
export function accounts() {
  return (services ??= initialize());
}
