import { createHmac, randomInt } from "node:crypto";
import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { createTransport } from "nodemailer";

function reply(message: string, status = 200) {
  return Response.json({ message }, { status, headers: { "Cache-Control": "no-store" } });
}
export async function POST(request: Request) {
  if (process.env.NEXT_PUBLIC_USE_EMAIL_OTP !== "true")
    return reply("Code verification is disabled.", 404);
  const env = process.env;
  const local =
    process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_ACCOUNT_EMULATORS === "true";
  const projectId = local ? "demo-getaway" : process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const secret = env.OTP_SECRET;
  const smtpHost = env.SMTP_HOST;
  const from = env.SMTP_FROM;
  if (!projectId || !secret || secret.length < 32 || !smtpHost || !from)
    return reply("Email verification is not configured.", 503);
  const authHost = env.FIREBASE_AUTH_EMULATOR_HOST,
    dbHost = env.FIRESTORE_EMULATOR_HOST;
  if (
    local
      ? authHost !== "127.0.0.1:9099" || dbHost !== "127.0.0.1:8181" || smtpHost !== "127.0.0.1"
      : authHost || dbHost || !env.SMTP_USER || !env.SMTP_PASS
  )
    return reply("Check server configuration.", 503);
  const bearer = request.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
  if (!bearer) return reply("Sign in again.", 401);
  const body = await request.json().catch(() => null);
  if (
    body?.action !== "send" &&
    !(body?.action === "verify" && typeof body.code === "string" && /^\d{6}$/.test(body.code))
  )
    return reply("Enter six digits.", 400);
  try {
    const app =
      getApps()[0] ??
      initializeApp({
        projectId,
        ...(!local && env.FIREBASE_SERVICE_ACCOUNT
          ? { credential: cert(JSON.parse(env.FIREBASE_SERVICE_ACCOUNT)) }
          : {}),
      });
    const auth = getAuth(app);
    const token = await auth.verifyIdToken(bearer, true).catch(() => null);
    if (!token?.email || token.firebase.sign_in_provider !== "password")
      return reply("Sign in again.", 401);
    const user = await auth.getUser(token.uid);
    if (user.email !== token.email || user.disabled) return reply("Sign in again.", 401);
    if (user.emailVerified) return reply("Email verified.");
    const db = getFirestore(app),
      ref = db.collection("verificationCodes").doc(user.uid);
    const digest = (code: string) =>
      createHmac("sha256", secret)
        .update(JSON.stringify([user.uid, user.email, code]))
        .digest("hex");
    if (body.action === "send") {
      const code = randomInt(100000, 1000000).toString();
      const allowed = await db.runTransaction(async (tx) => {
        const old = (await tx.get(ref)).data(),
          now = Date.now();
        if (old && now - old.sentAt < 60000) return false;
        const withinHour = old && now - old.start < 3600000;
        if (withinHour && old.count >= 5) return false;
        tx.set(ref, {
          sentAt: now,
          start: withinHour ? old.start : now,
          count: withinHour ? old.count + 1 : 1,
          hash: digest(code),
          attempts: 0,
        });
        return true;
      });
      if (!allowed)
        return reply("Wait a minute between requests. Limit of five codes per hour.", 429);
      const port = Number(env.SMTP_PORT || 587);
      const transport = createTransport({
        host: smtpHost,
        port,
        secure: port === 465,
        requireTLS: !local,
        auth: local ? undefined : { user: env.SMTP_USER, pass: env.SMTP_PASS },
        connectionTimeout: 10000,
        socketTimeout: 15000,
      });
      await transport.sendMail({
        from,
        to: user.email,
        subject: "Verify your GetAWay account",
        text: "Your GetAWay code is " + code + ". It expires in 10 minutes. Never share this code.",
      });
      return reply("Check your inbox for a six-digit code.");
    }
    const accepted = await db.runTransaction(async (tx) => {
      const old = (await tx.get(ref)).data();
      if (!old || old.attempts >= 5 || Date.now() - old.sentAt >= 600000 || !old.hash) return false;
      if (old.hash !== digest(body.code)) {
        tx.update(ref, { attempts: old.attempts + 1 });
        return false;
      }
      tx.delete(ref);
      return true;
    });
    if (!accepted) return reply("Invalid or expired code. Request a new code if needed.", 400);
    await auth.updateUser(user.uid, { email: token.email, emailVerified: true });
    return reply("Email verified.");
  } catch {
    return reply("Verification unavailable. Try again in a minute.", 503);
  }
}
