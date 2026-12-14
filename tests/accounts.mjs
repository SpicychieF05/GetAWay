import assert from "node:assert/strict";
import { test } from "node:test";
import { initializeApp, deleteApp } from "firebase/app";
import { getAuth, connectAuthEmulator, signInWithEmailAndPassword } from "firebase/auth";
import {
  connectFirestoreEmulator,
  getFirestore,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  setLogLevel,
} from "firebase/firestore";
import { initializeApp as adminApp, deleteApp as closeAdmin } from "firebase-admin/app";
import { getAuth as adminAuth } from "firebase-admin/auth";

test("verified owners can manage only their own fixed-role profile", async (t) => {
  process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
  const projectId = "demo-getaway",
    admin = adminApp({ projectId });
  const users = [];
  t.after(async () => {
    await Promise.all(users.map((uid) => adminAuth(admin).deleteUser(uid)));
    await closeAdmin(admin);
  });
  setLogLevel("silent");
  async function client(verified, service = false) {
    const app = initializeApp({ projectId, apiKey: "demo-key" }, crypto.randomUUID());
    t.after(() => deleteApp(app));
    const db = getFirestore(app),
      auth = getAuth(app);
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    connectFirestoreEmulator(db, "127.0.0.1", 8181);
    if (verified === null) return { db };
    const email = crypto.randomUUID() + "@example.test",
      password = crypto.randomUUID();
    const { uid } = await adminAuth(admin).createUser({ email, password, emailVerified: verified });
    users.push(uid);
    if (service) await adminAuth(admin).setCustomUserClaims(uid, { roomService: true });
    await signInWithEmailAndPassword(auth, email, password);
    return { uid, db };
  }
  const owner = await client(true),
    other = await client(true),
    unverified = await client(false),
    guest = await client(null);
  const profile = doc(owner.db, "profiles", owner.uid);
  const recruiter = { role: "recruiter", name: "Alex", company: "Acme", companyType: "Software" };
  const candidate = { role: "candidate", name: "Sam", company: "", stage: "Student" };
  const denied = (promise) => assert.rejects(promise, { code: "permission-denied" });
  await denied(setDoc(doc(unverified.db, "profiles", unverified.uid), candidate));
  await denied(setDoc(profile, { ...recruiter, role: "admin" }));
  await denied(setDoc(profile, { ...recruiter, company: " " }));
  await denied(setDoc(profile, { ...recruiter, admin: true }));
  await denied(setDoc(profile, { ...candidate, company: "Acme" }));
  await denied(setDoc(profile, { ...recruiter, companyType: "" }));
  await denied(setDoc(profile, { ...recruiter, domain: "Web" }));
  await denied(setDoc(profile, { ...candidate, stage: "invalid" }));
  await denied(setDoc(profile, { ...candidate, companyType: "Software" }));
  await denied(setDoc(profile, { ...candidate, domain: " " }));
  const draft = doc(unverified.db, "signupDrafts", unverified.uid);
  await setDoc(draft, candidate);
  await denied(getDoc(draft));
  await denied(getDoc(doc(owner.db, "signupDrafts", unverified.uid)));
  await denied(setDoc(draft, recruiter));
  const service = await client(false, true);
  await denied(getDoc(doc(service.db, "profiles", owner.uid)));
  await denied(setDoc(doc(service.db, "profiles", owner.uid), candidate));
  const ledger = doc(service.db, "roomLimits", owner.uid);
  const usage = { updatedAt: Date.now(), usedMs: 0, running: {} };
  await denied(setDoc(doc(owner.db, "roomLimits", owner.uid), usage));
  await setDoc(ledger, usage);
  await denied(getDoc(doc(owner.db, "roomLimits", owner.uid)));
  await denied(updateDoc(ledger, { usedMs: 10800001 }));
  await denied(updateDoc(ledger, { usedMs: -1 }));
  await denied(updateDoc(ledger, { count: 1 }));
  await updateDoc(ledger, { usedMs: 10800000 });
  const room = doc(service.db, "rooms", owner.uid);
  await setDoc(room, { id: owner.uid, owner: owner.uid });
  await denied(updateDoc(room, { owner: other.uid }));
  await denied(deleteDoc(room));
  await setDoc(profile, recruiter);
  await updateDoc(profile, { company: "New name" });
  assert.equal((await getDoc(profile)).data().company, "New name");
  await setDoc(doc(other.db, "profiles", other.uid), candidate);
  await updateDoc(doc(other.db, "profiles", other.uid), { domain: "MERN stack" });
  for (const { db } of [other, guest, unverified]) {
    const target = doc(db, "profiles", owner.uid);
    await denied(getDoc(target));
    await denied(setDoc(target, recruiter));
  }
  await denied(setDoc(doc(other.db, "profiles", other.uid), recruiter));
  await denied(setDoc(profile, { role: "recruiter", name: "Alex" }));
  await denied(updateDoc(profile, { name: "x".repeat(101) }));
  await denied(deleteDoc(profile));
  await denied(getDocs(collection(owner.db, "profiles")));
  for (const path of ["verificationCodes", "rooms", "reports"]) {
    const ref = doc(owner.db, path, owner.uid);
    await denied(getDoc(ref));
    await denied(setDoc(ref, recruiter));
  }
});
