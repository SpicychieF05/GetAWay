"use server";

import { getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { demoCandidate } from "./accounts";

export async function prepareDemoCandidate() {
  if (
    process.env.NODE_ENV !== "development" ||
    !demoCandidate ||
    process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099" ||
    process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8181"
  )
    throw new Error("Local Firebase emulators required.");

  const app =
    getApps().find((item) => item.name === "candidate-demo") ??
    initializeApp({ projectId: "demo-getaway" }, "candidate-demo");
  const uid = "getaway-demo-candidate";
  try {
    await getAuth(app).createUser({ uid, ...demoCandidate, emailVerified: true });
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code !== "auth/uid-already-exists" && code !== "auth/email-already-exists") throw error;
    const user = await getAuth(app).getUser(uid);
    if (user.email !== demoCandidate.email) throw error;
  }
  const profile = getFirestore(app).doc("profiles/" + uid);
  await profile
    .create({
      name: "Alex Morgan",
      role: "candidate",
      company: "",
      stage: "Student",
      domain: "Web development",
    })
    .catch((error) => {
      if (error.code !== 6) throw error; // Preserve edits to an existing demo profile.
    });
}
