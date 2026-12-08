"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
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
import { doc, getDocFromServer, setDoc } from "firebase/firestore";
import { accounts, preview, type Profile } from "@/lib/firebase/accounts";
import { Brand } from "@/components/Brand";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLocalWorkspace } from "@/store/localWorkspace";

type Account = { user: User; profile: Profile; save: (profile: Profile) => Promise<void> };
export const useAccount = () => useContext(Context);
const Context = createContext<Account | null>(null);

function Screen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-7 px-5 py-10">
      <Brand />
      <section className="panel space-y-5 p-6 sm:p-8">
        <h1 className="page-title">{title}</h1>
        {children}
      </section>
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

function Login() {
  const [recover, setRecover] = useState(false);
  const [register, setRegister] = useState(false),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  if (recover) return <Recovery back={() => setRecover(false)} />;
  return (
    <Screen title={register ? "Create your account" : "Sign in"}>
      <p className="description">
        {register
          ? "Verify your email, then set up your candidate or recruiter profile."
          : "Use your GetAWay email and password."}
      </p>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          setPending(true);
          setError("");
          try {
            await (register ? createUserWithEmailAndPassword : signInWithEmailAndPassword)(
              accounts()!.auth,
              String(data.get("email")).trim(),
              String(data.get("password")),
            );
          } catch {
            setError(
              register
                ? "Could not create your account. Check your email and password or try signing in."
                : "Sign-in failed. Check your email and password.",
            );
          } finally {
            setPending(false);
          }
        }}
      >
        <label className="grid gap-2">
          Email address
          <Input name="email" type="email" autoComplete="email" required />
        </label>
        <label className="grid gap-2">
          Password
          <Input
            name="password"
            type="password"
            minLength={register ? 8 : undefined}
            autoComplete={register ? "new-password" : "current-password"}
            required
          />
        </label>
        {register && <p className="description">Use at least 8 characters.</p>}
        {error && <p role="alert">{error}</p>}
        <Button className="w-full" disabled={pending} type="submit">
          {pending ? "Please wait…" : register ? "Create account" : "Sign in"}
        </Button>
      </form>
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
      <button
        className="text-sm text-primary"
        disabled={pending}
        onClick={() => {
          setRegister(!register);
          setError("");
        }}
      >
        {register ? "Already registered? Sign in" : "Create an account"}
      </button>
    </Screen>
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
        Send a verification link to {user.email}. Open it, then return here to continue.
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

export function ProfileForm({ profile, save }: Pick<Account, "save"> & { profile?: Profile }) {
  const [role, setRole] = useState<Profile["role"]>(profile?.role ?? "candidate");
  const [status, setStatus] = useState(""),
    [pending, setPending] = useState(false);
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const name = String(data.get("name")).trim(),
          company = role === "candidate" ? "" : String(data.get("company")).trim();
        if (!name || (!company && role === "recruiter"))
          return setStatus("Complete the required fields.");
        setPending(true);
        try {
          await save({ role, name, company });
          setStatus("Profile saved");
        } catch {
          setStatus("Could not save your profile. Check your connection and try again.");
        } finally {
          setPending(false);
        }
      }}
    >
      {!profile && (
        <fieldset>
          <legend className="mb-2">Choose your permanent role</legend>
          <div className="flex flex-wrap gap-4">
            {(["candidate", "recruiter"] as const).map((option) => (
              <label className="flex items-center gap-2 capitalize" key={option}>
                <input
                  type="radio"
                  className="accent-primary"
                  name="role"
                  checked={role === option}
                  onChange={() => setRole(option)}
                />
                {option}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <label className="grid gap-2">
        Full name
        <Input
          required
          maxLength={100}
          name="name"
          key={profile?.name}
          defaultValue={profile?.name}
          autoComplete="name"
        />
      </label>
      {role === "recruiter" && (
        <label className="grid gap-2">
          Company name
          <Input
            required
            maxLength={100}
            name="company"
            key={profile?.company}
            defaultValue={profile?.company}
            autoComplete="organization"
          />
        </label>
      )}
      <Button disabled={pending} type="submit">
        {profile ? "Save profile" : "Finish setup"}
      </Button>
      <p role="status">{status}</p>
    </form>
  );
}

type Session = { user: User; profile?: Profile } | null | "loading" | "missing" | "error";
export function AccountGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>("loading");
  const path = usePathname();
  useEffect(() => {
    if (preview) return;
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
      if (!user.emailVerified) {
        setSession({ user });
        return;
      }
      setSession("loading");
      try {
        const profile = (await getDocFromServer(doc(db, "profiles", user.uid))).data() as
          Profile | undefined;
        if (current !== version) return;
        const store = useLocalWorkspace;
        store.persist.setOptions({ name: "getaway-preview-" + user.uid });
        await store.persist.rehydrate();
        if (current !== version) return;
        setSession({ user, profile });
      } catch {
        if (current === version) setSession("error");
      }
    });
    return () => {
      version++;
      unsubscribe();
    };
  }, []);
  if (preview) return children;
  if (session === "loading")
    return (
      <Screen title="GetAWay">
        <p role="status">Opening your account…</p>
      </Screen>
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
        <p>Check your connection and Firebase settings.</p>
        <Button onClick={() => location.reload()}>Retry</Button> <Logout />
      </Screen>
    );
  if (!session) return <Login />;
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
  if (path !== "/" && (path.startsWith("/interview/") || candidate !== candidatePage))
    return (
      <Screen title={path.startsWith("/interview/") ? "Interview unavailable" : "Account access"}>
        <p className="description">
          {path.startsWith("/interview/")
            ? "This preview link cannot admit participants to an authenticated room."
            : "This page is unavailable for your account role."}
        </p>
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
