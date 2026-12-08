# GetAWay

GetAWay is a technical interview platform for small teams and colleges. The [v1 specification](docs/v1.md) describes the planned release.

## Phase 1 accounts

Both roles register with email and password and verify their address with a Firebase email link. Each verified user selects a permanent role. A recruiter owns one private company profile with their name and company name. Company names are display labels and confer no membership rights. Candidates can edit their own profile and return to their dashboard. Sign out before switching accounts.

Room invitations, shared reports, AI monitoring and panel permissions are still in development. Account mode blocks the old room links. No credentials are included. Without configuration the site displays a setup notice.

## Run accounts locally

Use Node.js 24, Java 21 and Firebase CLI. Webpack avoids a Firebase Admin junction failure on Windows. Geist is bundled locally.

1. Run `npm ci`. Copy `.env.example` to `.env.local`.
2. In a separate terminal run `firebase emulators:start --only auth,firestore --project demo-getaway --config firebase.emulator.json`. This loads the repository rules against local databases.
3. Run `npm run dev` and open http://127.0.0.1:3000. Register and select **Send verification link**. Open the link printed by the Auth emulator, return and select **I verified my email**. Test **Forgot password?** using the emulator's reset link.
4. With the emulators running, run `npm run test:accounts`. Also run `npm run lint`, `npm run build` and `npx tsc --noEmit`.

## Access model and deployment prerequisites

The dashboard checks provide navigation. Firestore enforces verified owner access to profiles by UID. The emulator tests cover anonymous and unverified access, reading or replacing another profile, role escalation, invalid fields, listing, deletion and access to challenges, rooms and reports. Review the rules before deployment. Existing clients relying on public signaling or legacy APIs are incompatible.

For a cloud environment remove all emulator and preview variables. Enable Firebase email/password authentication and create Firestore. Review and publish `firestore.rules` in the intended project before creating profiles. Configure the four public web values shown in .env.example and add the deployed host under Authentication > Settings > Authorized domains. Rebuild after changes. Firebase handles verification and password resets without SMTP, Analytics, Cloud Storage or Admin credentials.

### Optional six-digit codes

Leave NEXT_PUBLIC_USE_EMAIL_OTP unset for Firebase links. To opt into codes set it to true at build time and runtime. Provide application default credentials or FIREBASE_SERVICE_ACCOUNT as single-line service-account JSON, a random OTP_SECRET of at least 32 characters, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and SMTP_FROM. Keep server secrets out of Git and browser variables.

The verification endpoint uses a Firebase ID token, verifies the current user and sends only to the account address. Challenges use a keyed digest, expire in ten minutes, allow five guesses and are consumed transactionally. Each UID can request one code per minute and five per hour. A failed delivery counts toward this limit. Expired records become unusable but persist until overwritten. Before a public launch add expired-record cleanup, abuse protection across accounts and provider spending limits.

## LiveKit connectivity test

Install Chrome and Node.js 24. Add NEXT_PUBLIC_LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET to the ignored .env.local file. Keep both credentials server-side. Run `npm run test:livekit -- --cloud` only when you intend to use a small amount of your LiveKit Cloud allowance.

The test creates a random two-person room, signs short-lived room-specific tokens and opens two isolated Chrome contexts with synthetic cameras and microphones. It checks incoming video frames, audio samples and reliable messages on both sides, then deletes the temporary room. It does not use your physical devices or require any Firebase accounts. For a local development server set the URL to ws://127.0.0.1:7880 and use its development credentials with `npm run test:livekit`.

This checks the media service independently of the interview UI. Before issuing any tokens from an application route, verify authenticated membership, admission, session scope and remaining capacity on the server.

## Isolated legacy preview

For UI testing only, use a separate development environment with NEXT_PUBLIC_LOCAL_PREVIEW=true and no account or cloud credentials. This mode stores unprotected sample rooms in browser storage. Use fake data. The original browser storage key remains available in preview mode. Create a room and open its candidate link in the same browser profile. Sessions can export JSON.

The optional one-to-one WebRTC experiment uses NEXT_PUBLIC_USE_FIRESTORE_EMULATOR=true and `firebase emulators:start --only firestore --project demo-getaway --config firebase.preview.json` on port 8080. Stop account emulators first. Never deploy the permissive preview rules. Both preview flags are disabled in production builds.
