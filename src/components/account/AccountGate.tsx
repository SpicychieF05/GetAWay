"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { FirebaseError } from "firebase/app";
import { usePathname, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { AccountArt } from "./AccountArt";
import { prepareDemoCandidate } from "@/lib/firebase/demoCandidate";
import { ArrowUpRight, Building2, GraduationCap, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  type User,
} from "firebase/auth";
import { doc, getDocFromServer, runTransaction, setDoc } from "firebase/firestore";
import { accounts, demoCandidate, type Profile } from "@/lib/firebase/accounts";
import { Brand } from "@/components/Brand";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const GuestEntry = dynamic(() => import("@/components/rooms/GuestEntry"));
type Account = { user: User; profile: Profile; save: (profile: Profile) => Promise<void> };
export const useAccount = () => useContext(Context);
const Context = createContext<Account | null>(null);

function Screen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col gap-7 px-5 py-7 sm:px-10">
      <header className="flex items-center justify-between">
        <Link href="/">
          <Brand />
        </Link>
        <Link className="text-muted-foreground hover:text-primary" href="/">
          Back to home
        </Link>
      </header>
      <div className="my-auto grid gap-7 lg:grid-cols-[.85fr_1fr] lg:items-center lg:gap-14">
        <aside className="flex items-center justify-center gap-4 rounded-[2rem] bg-[#cbbfff] p-4 text-[#201a32] lg:min-h-[60dvh] lg:flex-col lg:p-9 lg:text-center">
          <div className="w-24 shrink-0 lg:w-full">
            <AccountArt signup />
          </div>
          <p className="max-w-xs text-xl font-semibold leading-tight tracking-tight lg:text-4xl">
            One profile for every interview.
          </p>
        </aside>
        <section className="min-w-0 space-y-5 py-4 [&>button]:rounded-full">
          <p className="flex items-center gap-2 text-sm font-medium text-primary">
            <span className="size-2 rounded-full bg-primary" />
            GetAWay account
          </p>
          <h1 className="text-4xl font-semibold tracking-[-.05em] sm:text-5xl">{title}</h1>
          {children}
        </section>
      </div>
    </main>
  );
}
export function Logout() {
  return (
    <Button variant="outline" onClick={() => signOut(accounts()!.auth)}>
      Sign out
    </Button>
  );
}

function Recovery({ back }: { back: () => void }) {
  const [pending, setPending] = useState(false),
    [message, setMessage] = useState("");
  return (
    <Screen title="Reset your password">
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const email = String(new FormData(e.currentTarget).get("email")).trim();
          setPending(true);
          try {
            await sendPasswordResetEmail(accounts()!.auth, email);
            setMessage("If your account exists, check your inbox for a reset link.");
          } catch {
            setMessage("Unable to request a reset link. Please try again later.");
          } finally {
            setPending(false);
          }
        }}
      >
        <label className="grid gap-2">
          Email address
          <Input name="email" type="email" autoComplete="email" required />
        </label>
        <Button type="submit" disabled={pending}>
          Send reset link
        </Button>
        <p role="status">{message}</p>
      </form>
      <button className="text-primary" onClick={back}>
        Back to sign in
      </button>
    </Screen>
  );
}

function PasswordField({ register }: { register: boolean }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="grid gap-2">
      <label htmlFor="password">Password</label>
      <div className="relative">
        <Input
          id="password"
          name="password"
          placeholder={
            register ? "At least 8 characters" : (demoCandidate?.password ?? "Your password")
          }
          className="pr-12"
          type={visible ? "text" : "password"}
          minLength={register ? 8 : undefined}
          autoComplete={register ? "new-password" : "current-password"}
          required
        />
        <button
          type="button"
          aria-label="Reveal while held"
          title="Hover or hold to show password"
          className="absolute inset-y-0 right-0 grid w-11 touch-none place-items-center text-muted-foreground hover:text-primary"
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") setVisible(true);
          }}
          onPointerDown={() => setVisible(true)}
          onPointerUp={() => setVisible(false)}
          onPointerLeave={() => setVisible(false)}
          onPointerCancel={() => setVisible(false)}
          onBlur={() => setVisible(false)}
          onKeyDown={(e) => {
            if (e.key === " " || e.key === "Enter") setVisible(true);
          }}
          onKeyUp={() => setVisible(false)}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}

function RolePicker({
  role,
  choose,
}: {
  role?: Profile["role"];
  choose: (role: Profile["role"]) => void;
}) {
  return (
    <fieldset className="grid grid-cols-2 gap-3">
      <legend className="mb-3 font-medium">Choose your account type</legend>
      {(["recruiter", "candidate"] as const).map((option) => (
        <label
          key={option}
          className="flex cursor-pointer flex-col gap-2 rounded-xl border p-4 has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:ring-2"
        >
          <span className="flex justify-between text-primary">
            {option === "recruiter" ? <Building2 /> : <GraduationCap />}
            <input
              required
              type="radio"
              name="role"
              className="accent-primary"
              checked={role === option}
              onChange={() => choose(option)}
            />
          </span>
          {option === "recruiter" ? "Business" : "Candidate"}
        </label>
      ))}
    </fieldset>
  );
}

function ProfileFields({ role, profile }: { role: Profile["role"]; profile?: Profile }) {
  return (
    <>
      <label className="grid gap-2">
        Full name
        <Input
          name="name"
          required
          maxLength={100}
          pattern=".*\S.*"
          defaultValue={profile?.name}
          autoComplete="name"
        />
      </label>
      {role === "recruiter" ? (
        <>
          <label className="grid gap-2">
            Company name
            <Input
              name="company"
              required
              maxLength={100}
              pattern=".*\S.*"
              defaultValue={profile?.company}
              autoComplete="organization"
            />
          </label>
          <label className="grid gap-2">
            Company type
            <Input
              name="companyType"
              required
              maxLength={100}
              pattern=".*\S.*"
              defaultValue={profile?.companyType}
              placeholder="Software and web services"
            />
          </label>
        </>
      ) : (
        <>
          <label className="grid gap-2">
            Career stage
            <select
              name="stage"
              required
              defaultValue={profile?.stage ?? ""}
              className="h-11 rounded-lg border border-input bg-background px-3"
            >
              <option value="" disabled>
                Select your stage
              </option>
              {[
                "Student",
                "Recent graduate",
                "Working professional",
                "Career changer",
                "Other",
              ].map((stage) => (
                <option key={stage}>{stage}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-2">
            Domain (optional)
            <Input
              name="domain"
              list="domains"
              maxLength={100}
              defaultValue={profile?.domain}
              placeholder="Choose or type a field"
            />
            <datalist id="domains">
              {[
                "Web development",
                "Data science",
                "MERN stack",
                "Data analytics",
                "Cybersecurity",
                "UX design",
                "Back-end development",
              ].map((field) => (
                <option key={field} value={field} />
              ))}
            </datalist>
          </label>
        </>
      )}
    </>
  );
}

function readProfile(data: FormData, role: Profile["role"]): Profile {
  const field = (key: string) => String(data.get(key) ?? "").trim();
  const name = field("name");
  if (role === "recruiter")
    return { role, name, company: field("company"), companyType: field("companyType") };
  const domain = field("domain");
  return { role, name, company: "", stage: field("stage"), ...(domain ? { domain } : {}) };
}

function accountError(error: unknown, signingUp: boolean) {
  const code = error instanceof FirebaseError ? error.code : "";
  switch (code) {
    case "auth/email-already-in-use":
      return "This email already has an account. Sign in with your existing password.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/weak-password":
    case "auth/password-does-not-meet-requirements":
      return "Choose a stronger password with at least 8 characters, a number and a symbol.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "The email or password didn’t match. Check both or reset your password.";
    case "auth/too-many-requests":
      return "Too many attempts. Wait a few minutes before trying again.";
    case "auth/network-request-failed":
      return demoCandidate
        ? "Check that the local Firebase emulators are running."
        : "Couldn’t reach the sign-in service. Check your connection and retry.";
    case "auth/user-disabled":
      return "This account is disabled. Contact the site administrator.";
    default:
      return (
        (signingUp ? "Couldn’t create your account." : "Couldn’t sign in.") +
        (code ? " Firebase reported " + code + "." : " Please retry in a moment.")
      );
  }
}

function Login({ signup }: { signup: boolean }) {
  const [recover, setRecover] = useState(false);
  const [role, setRole] = useState<Profile["role"]>();
  const path = usePathname();
  const router = useRouter();
  const [existingEmail, setExistingEmail] = useState("");
  const [register, setRegister] = useState(signup),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  if (recover) return <Recovery back={() => setRecover(false)} />;
  return (
    <main className="mx-auto flex min-h-dvh max-w-[1440px] flex-col px-5 py-6 sm:px-10 lg:px-14">
      <header className="flex items-center justify-between">
        <Link href="/">
          <Brand />
        </Link>
        <Link className="text-muted-foreground hover:text-primary" href="/">
          Back to home
        </Link>
      </header>
      <div className="my-auto grid items-stretch gap-4 py-4 lg:py-7 lg:grid-cols-[0.94fr_1.06fr] lg:gap-12 xl:gap-20">
        <aside
          className={
            "order-last flex items-center justify-center gap-3 rounded-[2rem] px-4 py-4 text-center text-[#17221f] lg:order-first lg:flex-col lg:gap-4 lg:min-h-[min(72dvh,680px)] lg:px-9 lg:py-10 " +
            (register ? "bg-[#cbbfff]" : "bg-[#84e6c8]")
          }
        >
          <p className="hidden max-w-md text-3xl font-semibold tracking-[-.045em] text-balance lg:block lg:text-[clamp(2rem,3.2vw,3.35rem)] lg:leading-[1.05]">
            {register
              ? "Which side of the table are you on?"
              : "Your interview room is one sign-in away."}
          </p>
          <div className="flex w-1/3 max-w-44 shrink-0 justify-center lg:w-full lg:max-w-md">
            <AccountArt signup={register} />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="text-sm font-medium lg:text-base">
              {register ? "Already have an account?" : "Don’t have an account?"}
            </span>
            <button
              type="button"
              disabled={pending}
              className="inline-flex items-center gap-3 rounded-full bg-[#17221f] px-6 py-3 font-semibold text-white hover:bg-[#30443e] focus-visible:outline-black"
              onClick={() => {
                if (path === "/login" || path === "/signup") {
                  router.push(register ? "/login" : "/signup");
                  return;
                }
                setExistingEmail("");
                setRegister(!register);
                setRole(undefined);
                setError("");
                window.scrollTo(0, 0);
              }}
            >
              {register ? "Sign in" : "Sign up"} <ArrowUpRight size={18} />
            </button>
          </div>
        </aside>
        <section
          className={
            "mx-auto w-full self-center space-y-6 py-4 " + (register ? "max-w-xl" : "max-w-md")
          }
        >
          <h1 className="text-4xl font-semibold tracking-[-.05em] sm:text-5xl">
            {register ? "Create your account" : "Sign in"}
          </h1>
          <p className="description">
            {register
              ? "Choose how you’ll use GetAWay. Your account type is permanent."
              : "Use your GetAWay email and password."}
          </p>
          {register && <RolePicker role={role} choose={setRole} />}
          {(!register || role) && (
            <form
              className={
                register
                  ? "grid gap-4 sm:grid-cols-2 [&>div]:sm:col-span-2 [&>button]:sm:col-span-2 [&>p]:sm:col-span-2 [&>label]:min-w-0"
                  : "space-y-5"
              }
              onSubmit={async (e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                setPending(true);
                setError("");
                const action = (e.nativeEvent as SubmitEvent).submitter?.id;
                const demo = action === "demo-login" ? demoCandidate : null;
                const email = (demo?.email ?? String(data.get("email"))).trim().toLowerCase();
                const password = demo?.password ?? String(data.get("password"));
                const signingUp = register && !demo && action !== "existing-login";
                const isDemo = demoCandidate && email === demoCandidate.email;
                try {
                  if (email.endsWith("@getaway.test") && !isDemo) {
                    setError(
                      "The demo account is available only on the local development site. Use your own email here.",
                    );
                    return;
                  }
                  if (isDemo && signingUp) {
                    setExistingEmail(email);
                    setError(
                      "This address belongs to the demo candidate. Use the demo button to sign in.",
                    );
                    return;
                  }
                  const { auth, db } = accounts()!;
                  if (signingUp && role) {
                    const draft = readProfile(data, role);
                    const { user } = await createUserWithEmailAndPassword(auth, email, password);
                    try {
                      sessionStorage.setItem("signup:" + user.uid, JSON.stringify(draft));
                    } catch {
                      // Storage may be blocked. The remote draft works on any device.
                    }
                    await setDoc(doc(db, "signupDrafts", user.uid), draft).catch(() => {
                      /* The same-tab copy can still be promoted. */
                    });
                  } else {
                    if (isDemo && password === demoCandidate?.password) {
                      await prepareDemoCandidate();
                    }
                    await signInWithEmailAndPassword(auth, email, password);
                  }
                } catch (err) {
                  if (err instanceof FirebaseError && err.code === "auth/email-already-in-use") {
                    setExistingEmail(email);
                  }
                  setError(accountError(err, signingUp));
                } finally {
                  setPending(false);
                }
              }}
            >
              <label className="grid gap-2">
                Email address
                <Input
                  name="email"
                  type="email"
                  onChange={(event) => {
                    const address = event.currentTarget.value.trim().toLowerCase();
                    setExistingEmail(register && address === demoCandidate?.email ? address : "");
                    setError("");
                  }}
                  placeholder={
                    register ? "you@example.com" : (demoCandidate?.email ?? "you@example.com")
                  }
                  autoComplete="email"
                  required
                />
              </label>
              {register && role && <ProfileFields role={role} />}
              <PasswordField key={String(register)} register={register} />
              {error && (
                <p role="alert" className="text-destructive">
                  {error}
                </p>
              )}
              {existingEmail && existingEmail !== demoCandidate?.email && (
                <Button
                  id="existing-login"
                  type="submit"
                  formNoValidate
                  disabled={pending}
                  className="h-12 w-full rounded-full"
                >
                  Sign in with these details
                </Button>
              )}
              {!existingEmail && (
                <Button
                  className="h-12 w-full rounded-full text-base"
                  disabled={pending}
                  type="submit"
                >
                  {pending ? "Please wait…" : register ? "Create account" : "Sign in"}
                </Button>
              )}
              {demoCandidate && (!register || existingEmail === demoCandidate.email) && (
                <button
                  className="text-sm text-primary hover:underline"
                  type="submit"
                  id="demo-login"
                  formNoValidate
                  disabled={pending}
                >
                  Sign in as demo candidate
                </button>
              )}
            </form>
          )}
          {!register && (
            <button
              className="block text-sm text-primary"
              disabled={pending}
              onClick={() => {
                setError("");
                setRecover(true);
              }}
            >
              Forgot password?
            </button>
          )}
        </section>
      </div>
    </main>
  );
}

function Verification({ user }: { user: User }) {
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  if (process.env.NEXT_PUBLIC_USE_EMAIL_OTP === "true") return <CodeVerification user={user} />;
  async function verify(send: boolean) {
    setBusy(true);
    try {
      await user.reload();
      if (user.emailVerified) {
        await user.getIdToken(true);
        location.reload();
        return;
      }
      if (send) {
        await sendEmailVerification(user);
        setMessage("Link sent. Check your inbox and spam folder.");
      } else setMessage("Your email is still unverified. Open the link first, then check again.");
    } catch {
      setMessage("Could not verify your email right now. Wait a minute and try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen title="Verify your email">
      <p className="description break-words">
        Send a verification link to {user.email}. Open it, select Complete verification if prompted,
        then return here.
      </p>
      <Button className="w-full" disabled={busy} onClick={() => verify(true)}>
        Send verification link
      </Button>
      <Button className="w-full" variant="outline" disabled={busy} onClick={() => verify(false)}>
        I verified my email
      </Button>
      <p role="status" className="text-sm">
        {message}
      </p>
      <Logout />
    </Screen>
  );
}

function CodeVerification({ user }: { user: User }) {
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(code?: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/verification", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + (await user.getIdToken()),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(code ? { action: "verify", code } : { action: "send" }),
      });
      const result = await res.json();
      setMessage(result.message);
      if (res.ok) {
        await user.reload();
        if (user.emailVerified) {
          await user.getIdToken(true);
          location.reload();
        }
      }
    } catch {
      setMessage("Unable to verify your email. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen title="Verify your email">
      <p className="description break-words">
        Send a code to {user.email}. It expires in 10 minutes.
      </p>
      <Button disabled={busy} variant="outline" onClick={() => submit()}>
        Send code
      </Button>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit(String(new FormData(e.currentTarget).get("code")));
        }}
      >
        <label className="grid gap-2">
          Six-digit code
          <Input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            pattern="[0-9]{6}"
            required
          />
        </label>
        <p role="status" className="text-sm">
          {message}
        </p>
        <Button type="submit" className="w-full" disabled={busy}>
          Verify email
        </Button>
      </form>
      <Logout />
    </Screen>
  );
}

export function ProfileSettings({ user, profile, save }: Account) {
  const business = profile.role === "recruiter";
  return (
    <section className="grid items-stretch gap-5 lg:grid-cols-[.8fr_1.2fr]">
      <div
        className={
          "flex min-w-0 items-center gap-4 rounded-3xl p-5 text-[#17221f] lg:flex-col lg:justify-center lg:p-7 lg:text-center " +
          (business ? "bg-[#84e6c8]" : "bg-[#cbbfff]")
        }
      >
        <div className="w-20 shrink-0 lg:w-full lg:max-w-60">
          <AccountArt signup={!business} />
        </div>
        <div className="min-w-0 space-y-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-black/25 px-3 py-1 text-xs font-semibold">
            {business ? <Building2 size={15} /> : <GraduationCap size={15} />}
            {business ? "Business" : "Candidate"}
          </span>
          <h3 className="break-words text-2xl font-semibold tracking-tight">{profile.name}</h3>
          <p className="break-all text-sm">{user.email}</p>
        </div>
      </div>
      <div className="min-w-0 space-y-5 rounded-3xl border bg-background/60 p-5 sm:p-7">
        <div>
          <h2 className="text-2xl font-medium tracking-tight">
            {business ? "Company profile" : "Personal details"}
          </h2>
          <p className="description">
            {business
              ? "Candidates see your company name on new interviews."
              : "Your name appears in the lobby. Choose a domain for relevant certificate suggestions."}
          </p>
        </div>
        <ProfileForm profile={profile} save={save} />
      </div>
    </section>
  );
}
function ProfileForm({ profile, save }: Pick<Account, "save"> & { profile?: Profile }) {
  const [role, setRole] = useState(profile?.role);
  const [status, setStatus] = useState(""),
    [pending, setPending] = useState(false);
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!role) return;
        setPending(true);
        try {
          await save(readProfile(new FormData(e.currentTarget), role));
          setStatus("Profile saved");
        } catch {
          setStatus("We could not save these changes. Check the fields and try again.");
        } finally {
          setPending(false);
        }
      }}
    >
      {!profile && (
        <>
          <p className="description">
            Choose a permanent account type. Your details will follow you across devices.
          </p>
          <RolePicker role={role} choose={setRole} />
        </>
      )}
      {role && (
        <div className="grid gap-4 sm:grid-cols-2 [&>label]:min-w-0 [&>label:first-child]:sm:col-span-2">
          <ProfileFields key={role} role={role} profile={profile} />
        </div>
      )}
      <Button
        className="h-12 w-full rounded-full text-base"
        disabled={pending || !role}
        type="submit"
      >
        {pending ? "Saving..." : profile ? "Save profile" : "Finish setup"}
      </Button>
      <p className={status === "Profile saved" ? "text-primary" : "text-orange-300"} role="status">
        {status}
      </p>
    </form>
  );
}

type Session = { user: User; profile?: Profile } | null | "loading" | "missing" | "error";
export function AccountGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>("loading");
  const path = usePathname();
  useEffect(() => {
    const services = accounts();
    if (!services) {
      return queueMicrotask(() => setSession("missing"));
    }
    const { auth, db } = services;
    let version = 0;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const current = ++version;
      if (!user) {
        setSession(null);
        return;
      }
      setSession("loading");
      try {
        await user.reload();
        if (current !== version) return;
        if (!user.emailVerified) {
          setSession({ user });
          return;
        }
        const claims = await user.getIdTokenResult();
        if (!claims.claims.email_verified) await user.getIdToken(true);
        const ref = doc(db, "profiles", user.uid);
        const key = "signup:" + user.uid;
        let draft: Profile | undefined;
        try {
          draft = JSON.parse(sessionStorage.getItem(key) ?? "null");
        } catch {
          // Fall back to manual setup if no usable draft is available.
        }
        let profile = (await getDocFromServer(ref)).data() as Profile | undefined;
        if (!profile && current === version) {
          const pending = doc(db, "signupDrafts", user.uid);
          profile = await runTransaction(db, async (tx) => {
            const existing = await tx.get(ref);
            if (existing.exists()) return existing.data() as Profile;
            const saved = await tx.get(pending);
            const next = (saved.data() as Profile | undefined) ?? draft;
            if (!next) return undefined;
            tx.set(ref, next);
            if (saved.exists()) tx.delete(pending);
            return next;
          });
        }
        if (draft && profile) {
          try {
            sessionStorage.removeItem(key);
          } catch {
            /* Optional cache only. */
          }
        }
        if (current !== version) return;
        setSession({ user, profile });
      } catch (error) {
        if (current !== version) return;
        if (
          error instanceof FirebaseError &&
          [
            "auth/user-not-found",
            "auth/user-token-expired",
            "auth/user-disabled",
            "auth/invalid-user-token",
          ].includes(error.code)
        ) {
          await signOut(auth);
          return;
        }
        setSession("error");
      }
    });
    return () => {
      version++;
      unsubscribe();
    };
  }, []);
  if (path === "/") return children;
  if (session === "loading")
    return (
      <main className="grid min-h-dvh place-content-center gap-4">
        <Brand />
        <p role="status" className="text-muted-foreground">
          Opening your account...
        </p>
      </main>
    );
  if (session === "missing")
    return (
      <Screen title="Account setup required">
        <p>Configure Firebase for this site. Local setup instructions are in the project README.</p>
      </Screen>
    );
  if (session === "error")
    return (
      <Screen title="Profile unavailable">
        <p>
          You’re signed in, but GetAWay couldn’t load or save your profile. Retry here with the same
          account.
        </p>
        <Button onClick={() => location.reload()}>Retry</Button> <Logout />
      </Screen>
    );
  if (!session) {
    const login = <Login key={path} signup={path === "/signup"} />;
    const room = path.match(/^\/interview\/([a-f0-9-]{36})$/);
    return room ? (
      <GuestEntry key={path} id={room[1]}>
        {login}
      </GuestEntry>
    ) : (
      login
    );
  }
  const { user, profile } = session;
  if (!user.emailVerified) return <Verification user={user} />;
  async function save(next: Profile) {
    const { auth, db } = accounts()!;
    await setDoc(doc(db, "profiles", user.uid), next);
    if (auth.currentUser === user) setSession({ user, profile: next });
  }
  if (!profile)
    return (
      <Screen title="Your profile">
        <ProfileForm save={save} />
        <Logout />
      </Screen>
    );
  const candidate = profile.role === "candidate";
  const home = candidate ? "/candidate" : "/recruiter/overview";
  const candidatePage = path === "/candidate";
  if (
    path !== "/login" &&
    path !== "/signup" &&
    !path.startsWith("/interview/") &&
    candidate !== candidatePage
  )
    return (
      <Screen title="Account access">
        <p className="description">This page is unavailable for your account role.</p>
        <Link className={buttonVariants()} href={home}>
          Open my dashboard
        </Link>{" "}
        <Logout />
      </Screen>
    );
  return (
    <Context.Provider key={user.uid} value={{ user, profile, save }}>
      {children}
    </Context.Provider>
  );
}
