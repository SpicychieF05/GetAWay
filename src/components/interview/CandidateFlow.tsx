"use client";

import { useState } from "react";
import { Brand, RoomId } from "@/components/Brand";
import { OnboardingStep } from "./OnboardingStep";
import { RulesStep } from "./RulesStep";
import { LiveRoomStep } from "./LiveRoomStep";

type Step = "onboarding" | "rules" | "live";

export function CandidateFlow({ roomId }: { roomId: string }) {
  const [step, setStep] = useState<Step>("onboarding");
  if (step === "live") return <LiveRoomStep roomId={roomId} />;

  return (
    <main className="flex min-h-dvh flex-col">
      <header className="flex min-h-16 flex-wrap items-center justify-between gap-4 border-b px-5 py-3 sm:px-8">
        <Brand />
        <RoomId id={roomId} />
      </header>
      <div className="mx-auto grid w-full max-w-5xl flex-1 content-center items-start gap-8 px-5 py-8 sm:px-8 md:grid-cols-[2fr_3fr] md:gap-16 md:py-16">
        <div className="md:pt-8">
          <h1 className="page-title">Join your interview</h1>
          <p className="description max-w-80">
            Have your camera and microphone ready. You’ll be asked for access before you join.
          </p>
          <ol
            className="mt-6 flex flex-wrap gap-4 md:mt-8 md:flex-col"
            aria-label="Interview steps"
          >
            {["Your details", "Guidelines", "Live room"].map((name, index) => (
              <li
                key={name}
                aria-current={index === (step === "rules" ? 1 : 0) ? "step" : undefined}
                className="group flex items-center gap-2 text-xs text-muted-foreground aria-[current=step]:text-foreground sm:text-sm"
              >
                <span className="grid size-6 place-items-center rounded-full border text-xs group-aria-[current=step]:border-primary group-aria-[current=step]:text-primary">
                  {index + 1}
                </span>
                {name}
              </li>
            ))}
          </ol>
        </div>
        {step === "onboarding" ? (
          <OnboardingStep roomId={roomId} onNext={() => setStep("rules")} />
        ) : (
          <RulesStep onNext={() => setStep("live")} />
        )}
      </div>
    </main>
  );
}
