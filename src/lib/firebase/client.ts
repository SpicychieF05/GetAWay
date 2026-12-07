import { getApps, initializeApp } from "firebase/app";
import { connectFirestoreEmulator, getFirestore, type Firestore } from "firebase/firestore";

export function localSignalingEnabled() {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.NEXT_PUBLIC_USE_FIRESTORE_EMULATOR === "true" &&
    ["localhost", "127.0.0.1"].includes(window.location.hostname)
  );
}

let database: Firestore | undefined;

export function getClientDb(): Firestore {
  if (!localSignalingEnabled()) throw new Error("Local signaling is disabled");
  if (!database) {
    const name = "getaway-preview";
    const app =
      getApps().find((item) => item.name === name) ??
      initializeApp({ projectId: "demo-getaway" }, name);
    database = getFirestore(app);
    connectFirestoreEmulator(database, "127.0.0.1", 8080);
  }
  return database;
}
