"use client";
import { useEffect, useState } from "react";
import { useAccount } from "@/components/account/AccountGate";

export function AccountRequirement({
  required,
  change,
  busy = false,
}: {
  required: boolean;
  change: (next: boolean) => void;
  busy?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border bg-background/40 p-4">
      <span>
        <span className="font-medium">Require a candidate account</span>
        <span className="description block">
          {required
            ? "Candidates must sign in with a verified account."
            : "Candidates can join with a name. Email is optional."}
        </span>
      </span>
      <input
        aria-label="Require a candidate account"
        type="checkbox"
        role="switch"
        className="relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full bg-white/25 transition-colors after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:transition-transform checked:bg-primary checked:after:translate-x-5 checked:after:bg-[#14221e] disabled:opacity-60"
        checked={required}
        disabled={busy}
        onChange={(e) => change(e.target.checked)}
      />
    </label>
  );
}
export function useAccountDefault() {
  const account = useAccount();
  const key = "getaway:require-account:" + account?.user.uid;
  const [required, setRequired] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        setRequired(localStorage.getItem(key) !== "false");
      } catch {}
    }, 0);
    return () => clearTimeout(timer);
  }, [key]);
  return { required, setRequired, key };
}
export function AccountDefault() {
  const { required, setRequired, key } = useAccountDefault();
  const [error, setError] = useState(false);
  return (
    <section className="panel space-y-4 p-6">
      <div>
        <h2 className="section-title">New room defaults</h2>
        <p className="description">
          Applies to new rooms you create in this browser. You can change access in each room.
        </p>
      </div>
      <AccountRequirement
        required={required}
        change={(next) => {
          try {
            localStorage.setItem(key, String(next));
            setRequired(next);
            setError(false);
          } catch {
            setError(true);
          }
        }}
      />
      {error && <p role="alert">This browser blocked saving your preference.</p>}
    </section>
  );
}
