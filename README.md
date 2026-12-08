# GetAWay

GetAWay is a technical interview platform for small teams and colleges. The [v1 specification](docs/v1.md) describes the planned release.

## Phase 1 accounts

Both roles register with email and password and verify their address with a six-digit code. Each verified user selects a permanent role. A recruiter owns one private company profile with their name and company name. Company names are display labels and confer no membership rights. Candidates can edit their own profile and return to their dashboard. Sign out before switching accounts.

Room invitations, shared reports, AI monitoring and panel permissions are still in development. Account mode blocks the old room links. No credentials are included. Without configuration the site displays a setup notice.

## Run accounts locally

Use Node.js 24, Java 21, Firebase CLI and a local SMTP test inbox on 127.0.0.1 port 1025. Webpack avoids a Firebase Admin junction failure on Windows. Geist is bundled locally.

1. Run `npm ci`. Copy `.env.example` to `.env.local`. Set OTP_SECRET to a new secret generated with `node -p "require('crypto').randomBytes(32).toString('hex')"`. Adjust SMTP_PORT if needed.
2. Start the inbox. In a separate terminal run `firebase emulators:start --only auth,firestore --project demo-getaway --config firebase.emulator.json`. This loads the same rules as production against empty local databases.
3. Run `npm run dev` and open http://127.0.0.1:3000. Create an account, click **Send code**, and enter the code from the test inbox. Finish setup and try editing the profile. Use a different email for the second role.
4. With the emulators running, run `npm run test:accounts`. Also run `npm run lint`, `npm run build` and `npx tsc --noEmit`.

## Access model and deployment prerequisites

The dashboard checks provide navigation. Firestore enforces verified owner access to profiles by UID. The emulator tests cover anonymous and unverified access, reading or replacing another profile, role escalation, invalid fields, listing, deletion and access to challenges, rooms and reports. Review the rules before deployment. Existing clients relying on public signaling or legacy APIs are incompatible.

The verification endpoint uses a Firebase ID token, verifies the current user and sends only to the account address. Challenges use a keyed digest, expire in ten minutes, allow five guesses and are consumed transactionally. Each UID can request one code per minute and five per hour. A failed delivery counts toward this limit. Expired records become unusable but persist until overwritten. Before a public launch add expired-record cleanup, abuse protection across accounts and provider spending limits.

For a cloud environment remove all emulator and preview variables. Enable Firebase email/password authentication, configure password policy, create Firestore and review and deploy the rules to the intended project. Set NEXT_PUBLIC_FIREBASE_PROJECT_ID and NEXT_PUBLIC_FIREBASE_API_KEY from the Firebase web app. Use server-side application default credentials or FIREBASE_SERVICE_ACCOUNT as single-line service-account JSON. Set OTP_SECRET, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and SMTP_FROM for a TLS-enabled sender. Keep all server secrets out of Git and browser variables. Verify delivery and quotas before inviting users.

## Isolated legacy preview

For UI testing only, use a separate development environment with NEXT_PUBLIC_LOCAL_PREVIEW=true and no account or cloud credentials. This mode stores unprotected sample rooms in browser storage. Use fake data. The original browser storage key remains available in preview mode. Create a room and open its candidate link in the same browser profile. Sessions can export JSON.

The optional one-to-one WebRTC experiment uses NEXT_PUBLIC_USE_FIRESTORE_EMULATOR=true and `firebase emulators:start --only firestore --project demo-getaway --config firebase.preview.json` on port 8080. Stop account emulators first. Never deploy the permissive preview rules. Both preview flags are disabled in production builds.
