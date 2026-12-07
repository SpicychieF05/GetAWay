"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useLocalWorkspace } from "@/store/localWorkspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function OnboardingStep({ roomId, onNext }: { roomId: string; onNext: () => void }) {
  const updateCandidate = useLocalWorkspace((state) => state.updateCandidate);
  const [error, setError] = useState("");

  return (
    <form
      className="panel space-y-5 p-5 sm:p-8"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const name = String(data.get("name") ?? "").trim();
        const email = String(data.get("email") ?? "").trim();
        const role = String(data.get("role") ?? "").trim();
        if (!name || !email || !role) return setError("Enter your name, email and role");
        updateCandidate(roomId, { name, email, role });
        onNext();
      }}
    >
      <h2 className="text-xl font-medium tracking-tight">Your details</h2>
      <p className="text-muted-foreground">Local preview. Use sample details only.</p>
      <label className="grid gap-2" htmlFor="name">
        Full name
        <Input id="name" name="name" autoComplete="name" required />
      </label>
      <label className="grid gap-2" htmlFor="email">
        Email address
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </label>
      <label className="grid gap-2" htmlFor="role">
        Role you’re applying for
        <Input id="role" name="role" placeholder="e.g. Frontend engineer" required />
      </label>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full">
        Continue
        <ArrowRight />
      </Button>
    </form>
  );
}
