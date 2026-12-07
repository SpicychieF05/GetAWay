# GetAWay

GetAWay is a browser-based technical interview project for small teams and colleges. The [v1 specification](docs/v1.md) describes the planned product.

## Phase 0 preview

Use sample data only. This build has no accounts, access control between users, cross-device room sync, AI monitoring or automatic data expiry. Anyone using the same browser profile can see its saved reports. Clearing site data removes them.

With Node.js 24, run `npm ci` and `npm run dev`. Open http://localhost:3000. The first build needs network access for the Geist fonts.

1. Create a room under **New interview**.
2. Open the candidate link in the same browser profile and origin. Enter sample details and review the notice.
3. Open **Sessions** and choose **View report** to inspect the local timeline or export JSON. Older browser records retain their original storage key. Missing timestamps appear as a dash.

The preview stores a single candidate per room. Create another room for a different candidate. A URL or interviewer query parameter is only a navigation shortcut. It grants no cloud permissions.

## Optional local call experiment

The legacy one-to-one WebRTC prototype uses local Firestore signaling. Production builds disable calls. To experiment locally with the Firebase CLI and a compatible Java runtime installed, run this in a separate terminal from the project directory.

```sh
firebase emulators:start --only firestore --project demo-getaway --config firebase.emulator.json
```

Add `NEXT_PUBLIC_USE_FIRESTORE_EMULATOR=true` to your local `.env.local`, restart `npm run dev`, and open both links on localhost in separate tabs. Allow camera and microphone access for testing. The emulator binds to 127.0.0.1 port 8080. Its rules allow unauthenticated local signaling. Never deploy those rules. No public relay is configured. Screen capture controls do not guarantee transmission to the other peer.

## Verification and migration

Run `npm run lint`, `npm run build` and `npx tsc --noEmit`. Use `npm start` to inspect a production build.

Phase 0 removed the legacy room, session, OTP, analytics, settings, trust and report API handlers. External clients relying on them will receive 404 responses. Simulated scoring and report compilation were removed. The checked-in production Firestore rules deny all client access pending authenticated, role-scoped rules. Deploying them now would block existing clients. Changes in this checkout do not affect deployed rules.

The baseline commit is `26f88e0daff625bb420fc071144f8801025c0287`. The separate recovery bundle contains Git history, excluding local browser data, cloud data and untracked credentials.
