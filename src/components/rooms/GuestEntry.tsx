"use client";
import { useState, useEffect, type ReactNode } from "react";
import Link from "next/link";
import { InvitationBanner } from "./InvitationBanner";
import { ShieldCheck, UserRound } from "lucide-react";
import { Brand } from "@/components/Brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RoomPin, requestRoom } from "./Rooms";
import { Lobby } from "./Lobby";

export default function GuestEntry({ id, children }: { id: string; children: ReactNode }) {
  const storage = "getaway:guest:" + id;
  const [key, setKey] = useState("");
  const [token, setToken] = useState("");
  const [login, setLogin] = useState(false);
  const [preview, setPreview] = useState<{
    title: string;
    company: string;
    pinRequired: boolean;
    guestAllowed: boolean;
  }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    async function open() {
      const invite = location.hash.slice(1);
      if (!invite) {
        let saved = "";
        try {
          saved = sessionStorage.getItem(storage) || "";
        } catch {}
        if (saved) setKey(saved);
        else setLogin(true);
        return;
      }
      setToken(invite);
      try {
        const info = await requestRoom("preview", { id, token: invite });
        if (active) setPreview(info);
      } catch (err) {
        if (active) setError((err as Error).message);
      }
    }
    void open();
    return () => {
      active = false;
    };
  }, [id, storage]);
  if (login) return children;
  if (key) return <Lobby id={id} guestKey={key} />;
  return (
    <main className="workspace mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-6 px-5 py-10">
      <Link href="/">
        <Brand />
      </Link>
      <section className="panel space-y-5 p-5 sm:p-8">
        {preview ? (
          <InvitationBanner {...preview} />
        ) : (
          !error && <p role="status">Checking your invitation…</p>
        )}
        {preview?.guestAllowed ? (
          <form
            className="grid gap-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              setBusy(true);
              setError("");
              try {
                const { guestKey } = await requestRoom("guestJoin", {
                  id,
                  token,
                  pin: data.get("pin"),
                  name: data.get("name"),
                  email: data.get("email"),
                });
                try {
                  sessionStorage.setItem(storage, guestKey);
                } catch {
                  /* The in-memory session still works. */
                }
                history.replaceState(null, "", location.pathname);
                setKey(guestKey);
              } catch (err) {
                if ((err as Error).message.includes("PIN"))
                  setPreview({ ...preview, pinRequired: true });
                setError((err as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <h1 className="page-title">Join as a guest</h1>
            {preview.pinRequired && <RoomPin />}
            <label className="grid gap-2">
              Your name
              <Input required name="name" autoComplete="name" maxLength={100} pattern=".*\S.*" />
            </label>
            <label className="grid gap-2">
              Email (optional)
              <Input type="email" name="email" autoComplete="email" maxLength={254} />
            </label>
            <p className="description">
              Your host can see the details you enter. Keep this tab open. This invitation works
              once.
            </p>
            <Button disabled={busy} type="submit" className="h-12 rounded-full">
              <UserRound />
              {busy ? "Joining…" : "Join as guest"}
            </Button>
          </form>
        ) : (
          preview && (
            <p className="flex gap-2">
              <ShieldCheck className="text-primary" />
              This invitation requires a verified GetAWay account.
            </p>
          )
        )}
        {error && <p role="alert">{error}</p>}
        {(preview || error) && (
          <Button
            disabled={busy}
            variant={preview?.guestAllowed ? "outline" : "default"}
            className="h-12 w-full rounded-full"
            onClick={() => setLogin(true)}
          >
            Sign in or create an account
          </Button>
        )}
      </section>
    </main>
  );
}
