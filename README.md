# GetAWay

GetAWay is a technical interview platform for small teams and colleges. The [v1 specification](docs/v1.md) describes the planned release.

## Accounts, interview rooms and video calls

Both roles register with email and password and verify their address with a Firebase email link. Each verified user selects a permanent role. A recruiter owns one private company profile with their name and company name. Company names are display labels and confer no membership rights. Candidates can edit their own profile and return to their dashboard. Sign out before switching accounts.

Recruiters can schedule or create a room, download a calendar file and issue one link per participant. Open the link in a different browser profile. Candidate invitations require verified accounts by default. The recruiter can set a browser preference under Settings, override it at creation, or change it in the room settings for unused invitations. Panelists always need verified recruiter accounts. Copy invitation includes the room title, company, scheduled time and link. Public link previews use generic artwork and never include the invitation secret.

Signed-in invitees press **Accept invitation**. When the host allows guests, a signed-out candidate can enter a name and optional email. Both are self-reported. The first eligible participant to accept claims the link. Guest access is held in the joining tab and survives reloads when session storage is available. Guests poll for their own status every four seconds and still need host admission for media. Guest email is visible to the host in the waiting room and during the session. No guest Firebase account or profile is created. Share it privately. Links are carried in the URL fragment and only their hashes are saved on the server. Opening a link alone never redeems it.

The host can start early, change room requirements, generate a six-character PIN for candidate invitations, admit one candidate at a time, remove participants and end the session for everyone. Ending a session closes the room permanently. The host summary shows unique room entries by first join time, including the host at creation and invitees on acceptance. Duration runs from host start to closure. Only the host can see the candidate roster. Each candidate sees only their own status. A removed participant needs a new link. The optional panel has four guest seats plus the host. The queue holds ten people independently of the active session. Each admission has a new session ID. Hosts can send a candidate or panelist back to waiting and mute a live microphone. Each viewer can pin a camera or shared screen locally. Interviewers can join before any candidate arrives and skip device checks to enter with camera and microphone off. During calls, only on the candidate side, GetAWay blocks the context menu and briefly covers the page when it receives common capture shortcuts. The browser cannot reliably prevent screenshots or recording.

Hosts get 180 minutes per UTC day (reset at 05:30 IST). Creating or scheduling rooms costs no time. Choose 10, 15 (default), 20, 25 or 30 minutes per room. Each started room counts separately until ended or expired, including time waiting for candidates. Simultaneous rooms reserve time, and new starts are shortened to fit the remaining allowance. Scheduling supports 90 days ahead and up to 100 invitation links per room. Unstarted rooms close 24 hours after their scheduled time. The server rejects expired room actions. Session expiry metadata is recorded at completion. Automated deletion, AI monitoring and shared reports remain future phases. Use fictional data during testing.

## Run accounts locally

Use Node.js 24, Java 21 and Firebase CLI. Webpack avoids a Firebase Admin junction failure on Windows. Geist is bundled locally.

1. Run `npm ci`. Copy `.env.example` to `.env.local`.
2. In a separate terminal run `firebase emulators:start --only auth,firestore --project demo-getaway --config firebase.emulator.json`. This loads the repository rules against local databases.
3. Run `npm run dev` and open http://127.0.0.1:3000. Register and select **Send verification link**. Open the link printed by the Auth emulator, return and select **I verified my email**. Test **Forgot password?** using the emulator's reset link.
4. With the emulators running, run `npm run test:accounts`. Also run `npm run lint`, `npm run build` and `npx tsc --noEmit`.

To test the room API, use the emulator settings above and run the app with `npm run dev -- -H 127.0.0.1 -p 3232`. Run `node --test --test-force-exit tests/rooms.mjs` in a separate terminal. This test creates local sample accounts and verifies access control, role-specific single-use invitations, concurrency, limits and session isolation.

## Access model and deployment prerequisites

The dashboard checks provide navigation. Firestore enforces verified owner access to profiles by UID. The emulator tests cover anonymous and unverified access, reading or replacing another profile, role escalation, invalid fields, listing, deletion and access to challenges, rooms and reports. Review the rules before deployment. Existing clients relying on public signaling or legacy APIs are incompatible.

For a cloud environment remove all emulator variables. Enable Firebase email/password authentication and create Firestore. Review and publish `firestore.rules` in the intended project before creating profiles. Configure the four public web values shown in .env.example and add the deployed host under Authentication > Settings > Authorized domains. Rebuild after changes. Firebase handles verification and password resets without SMTP, Analytics, Cloud Storage or Admin credentials.

The room API uses a dedicated Firebase Authentication email/password user. Create it with a random password and an unverified, non-deliverable email address. From a trusted Admin environment assign only the custom claim `{roomService:true}` using setCustomUserClaims. Store its JSON object with email and password keys in the sensitive server variable ROOM_SERVICE_LOGIN. Never commit that value or use a NEXT_PUBLIC_ prefix. Keep this account when clearing test users. No IAM role or service-account key is needed. The server reads profiles using the caller token and uses the dedicated identity only for interview records. The emulator creates its own temporary identity.

Signup stores a private draft under signupDrafts/{uid}. A verified owner can promote it into a permanent profile from any device. Deleting and recreating an Auth account creates a different UID and does not restore the previous profile.

### Optional six-digit codes

Leave NEXT_PUBLIC_USE_EMAIL_OTP unset for Firebase links. To opt into codes set it to true at build time and runtime. Provide application default credentials or FIREBASE_SERVICE_ACCOUNT as single-line service-account JSON, a random OTP_SECRET of at least 32 characters, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and SMTP_FROM. Keep server secrets out of Git and browser variables.

The verification endpoint uses a Firebase ID token, verifies the current user and sends only to the account address. Challenges use a keyed digest, expire in ten minutes, allow five guesses and are consumed transactionally. Each UID can request one code per minute and five per hour. A failed delivery counts toward this limit. Expired records become unusable but persist until overwritten. Before a public launch add expired-record cleanup, abuse protection across accounts and provider spending limits.

## Interview video

The host can start and join video before anyone arrives. Use People in the call to invite candidates and admit one at a time. Waiting candidates cannot connect until admitted. Interviewers can test speaker playback in Settings and choose an output where the browser supports it. Participants can select named inputs and preview devices. Open Settings to change cameras or microphones during a call or manage host controls. The lobby uses a separate LiveKit room for each candidate session. Candidates must enable required devices to join. Requirement changes during a call surface as a prompt. Participants can mute, turn off their camera, share their screen and leave video without leaving the lobby. The app shows reconnecting status and offers a fresh join after disconnect. Removing a panelist resets the media room, so remaining participants rejoin from the lobby.

For local end-to-end testing, run Firebase emulators and a loopback-only LiveKit development server. Start Next.js on port 3232 with NEXT_PUBLIC_LIVEKIT_URL=ws://127.0.0.1:17880 and the local server's development credentials. Run `npm run test:video` with Chrome installed. This path uses synthetic camera, microphone and screen media. Account emulator mode rejects cloud LiveKit endpoints.

Joining video requests fullscreen. When screen sharing is required, enter fullscreen first, then open the screen picker. Browsers control fullscreen availability and allow participants to exit. The in-call fullscreen button restores it.

The host can request live browser monitoring. After the candidate accepts, the host sees focus, visibility, clipboard-action, context-menu and fullscreen events. The latest 100 observations stay in the host’s call view. Leaving the call clears them. Clipboard contents are never included. Candidates can decline or use Sharing activity to stop alerts without leaving the call. When multiple cameras are available, Switch camera in the call toolbar lists the detected inputs.

## LiveKit connectivity test

Install Chrome and Node.js 24. Add NEXT_PUBLIC_LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET to the ignored .env.local file. Keep both credentials server-side. Run `npm run test:livekit -- --cloud` only when you intend to use a small amount of your LiveKit Cloud allowance.

The test creates a random two-person room, signs short-lived room-specific tokens and opens two isolated Chrome contexts with synthetic cameras and microphones. It checks incoming video frames, audio samples and reliable messages on both sides, then deletes the temporary room. It does not use your physical devices or require any Firebase accounts. For a local development server set the URL to ws://127.0.0.1:7880 and use its development credentials with `npm run test:livekit`.

This checks the media service independently of the interview UI. Before issuing any tokens from an application route, verify authenticated membership, admission, session scope and remaining capacity on the server.

"# getaway-og"
