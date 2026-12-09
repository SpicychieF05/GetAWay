# GetAWay

GetAWay is a technical interview platform for small teams and colleges. The [v1 specification](docs/v1.md) describes the planned release.

## Accounts, interview rooms and video calls

Both roles register with email and password and verify their address with a Firebase email link. Each verified user selects a permanent role. A recruiter owns one private company profile with their name and company name. Company names are display labels and confer no membership rights. Candidates can edit their own profile and return to their dashboard. Sign out before switching accounts.

Recruiters can schedule or create a room, download a calendar file and issue one link per participant. Open the link in a different browser profile. Sign in to a verified candidate account for a candidate invitation, or a recruiter account for a panel invitation. Press **Accept invitation** to redeem it. The first eligible account to accept claims the link. Share it privately. Links are carried in the URL fragment and only their hashes are saved on the server. Opening a link alone never redeems it.

The host can start early, change room requirements, lock new joins, admit one candidate at a time, finish sessions, remove participants and close the room. Each candidate sees only their own status. A removed participant needs a new link. The optional panel has four guest seats plus the host. The queue holds ten people independently of the active session. Each admission has a new session ID.

The hosted-demo defaults are three rooms per recruiter per UTC day, scheduling up to 90 days ahead, up to 100 invitation links per room, and 60 minutes from host start. Unstarted rooms close 24 hours after their scheduled time. The server rejects expired room actions. Session expiry metadata is recorded at completion. Automated deletion, AI monitoring and shared reports remain future phases. Use fictional data during testing.

## Run accounts locally

Use Node.js 24, Java 21 and Firebase CLI. Webpack avoids a Firebase Admin junction failure on Windows. Geist is bundled locally.

1. Run `npm ci`. Copy `.env.example` to `.env.local`.
2. In a separate terminal run `firebase emulators:start --only auth,firestore --project demo-getaway --config firebase.emulator.json`. This loads the repository rules against local databases.
3. Run `npm run dev` and open http://127.0.0.1:3000. Register and select **Send verification link**. Open the link printed by the Auth emulator, return and select **I verified my email**. Test **Forgot password?** using the emulator's reset link.
4. With the emulators running, run `npm run test:accounts`. Also run `npm run lint`, `npm run build` and `npx tsc --noEmit`.

To test the room API, use the emulator settings above and run the app with `npm run dev -- -H 127.0.0.1 -p 3232`. Run `node --test --test-force-exit tests/rooms.mjs` in a separate terminal. This test creates local sample accounts and verifies access control, role-specific single-use invitations, concurrency, limits and session isolation.

## Access model and deployment prerequisites

The dashboard checks provide navigation. Firestore enforces verified owner access to profiles by UID. The emulator tests cover anonymous and unverified access, reading or replacing another profile, role escalation, invalid fields, listing, deletion and access to challenges, rooms and reports. Review the rules before deployment. Existing clients relying on public signaling or legacy APIs are incompatible.

For a cloud environment remove all emulator and preview variables. Enable Firebase email/password authentication and create Firestore. Review and publish `firestore.rules` in the intended project before creating profiles. Configure the four public web values shown in .env.example and add the deployed host under Authentication > Settings > Authorized domains. Rebuild after changes. Firebase handles verification and password resets without SMTP, Analytics, Cloud Storage or Admin credentials.

The room API requires server credentials in addition to the public web configuration. Use Firebase Admin application default credentials or a private FIREBASE_SERVICE_ACCOUNT environment variable containing single-line JSON for the same project. Never expose it through a NEXT_PUBLIC_ variable. Publish the current rules including the private interview view before testing in the cloud. No Admin keys are needed for emulator tests.

### Optional six-digit codes

Leave NEXT_PUBLIC_USE_EMAIL_OTP unset for Firebase links. To opt into codes set it to true at build time and runtime. Provide application default credentials or FIREBASE_SERVICE_ACCOUNT as single-line service-account JSON, a random OTP_SECRET of at least 32 characters, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and SMTP_FROM. Keep server secrets out of Git and browser variables.

The verification endpoint uses a Firebase ID token, verifies the current user and sends only to the account address. Challenges use a keyed digest, expire in ten minutes, allow five guesses and are consumed transactionally. Each UID can request one code per minute and five per hour. A failed delivery counts toward this limit. Expired records become unusable but persist until overwritten. Before a public launch add expired-record cleanup, abuse protection across accounts and provider spending limits.

## Interview video

After the host admits a candidate, the host, panel and candidate can preview their devices and join the call. The lobby uses a separate LiveKit room for each candidate session. Candidates must enable required devices to join. Requirement changes during a call surface as a prompt. Participants can mute, turn off their camera, share their screen and leave video without leaving the lobby. The app shows reconnecting status and offers a fresh join after disconnect. Removing a panelist resets the media room, so remaining participants rejoin from the lobby.

For local end-to-end testing, run Firebase emulators and a loopback-only LiveKit development server. Start Next.js on port 3232 with NEXT_PUBLIC_LIVEKIT_URL=ws://127.0.0.1:17880 and the local server's development credentials. Run `npm run test:video` with Chrome installed. This path uses synthetic camera, microphone and screen media. Account emulator mode rejects cloud LiveKit endpoints.

## LiveKit connectivity test

Install Chrome and Node.js 24. Add NEXT_PUBLIC_LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET to the ignored .env.local file. Keep both credentials server-side. Run `npm run test:livekit -- --cloud` only when you intend to use a small amount of your LiveKit Cloud allowance.

The test creates a random two-person room, signs short-lived room-specific tokens and opens two isolated Chrome contexts with synthetic cameras and microphones. It checks incoming video frames, audio samples and reliable messages on both sides, then deletes the temporary room. It does not use your physical devices or require any Firebase accounts. For a local development server set the URL to ws://127.0.0.1:7880 and use its development credentials with `npm run test:livekit`.

This checks the media service independently of the interview UI. Before issuing any tokens from an application route, verify authenticated membership, admission, session scope and remaining capacity on the server.

## Isolated legacy preview

For UI testing only, use a separate development environment with NEXT_PUBLIC_LOCAL_PREVIEW=true and no account or cloud credentials. This mode stores unprotected sample rooms in browser storage. Use fake data. The original browser storage key remains available in preview mode. Create a room and open its candidate link in the same browser profile. Sessions can export JSON.

The optional one-to-one WebRTC experiment uses NEXT_PUBLIC_USE_FIRESTORE_EMULATOR=true and `firebase emulators:start --only firestore --project demo-getaway --config firebase.preview.json` on port 8080. Stop account emulators first. Never deploy the permissive preview rules. Both preview flags are disabled in production builds.
