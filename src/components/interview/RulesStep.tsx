"use client";

import { useEffect, useRef, useState } from "react";
import { ShieldCheck, Video, Mic, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

const rules = [
  {
    icon: Video,
    title: "Keep your camera on",
    text: "Choose a well-lit spot and keep your face in view throughout the interview.",
  },
  {
    icon: Mic,
    title: "Allow microphone access",
    text: "Use headphones if possible to reduce echo.",
  },
  {
    icon: ShieldCheck,
    title: "Local preview",
    text: "This preview has no automated monitoring or recording. Use test details only.",
  },
];

export function RulesStep({ onNext }: { onNext: () => void }) {
  const [consent, setConsent] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  return (
    <section className="panel space-y-6 p-5 sm:p-8">
      <h2 tabIndex={-1} ref={heading} className="text-xl font-medium tracking-tight outline-none">
        Interview guidelines
      </h2>
      <ul className="space-y-5">
        {rules.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex gap-3">
            <Icon size={18} className="mt-0.5 text-muted-foreground" />
            <div>
              <h3 className="font-medium">{title}</h3>
              <p className="mt-1 leading-5 text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex items-start gap-3 border-t pt-5">
        <Checkbox
          id="consent"
          className="mt-1"
          checked={consent}
          onCheckedChange={(value) => setConsent(value === true)}
        />
        <label htmlFor="consent" className="cursor-pointer leading-5">
          I have read the guidelines and agree to join this call.
        </label>
      </div>
      <Button onClick={onNext} size="lg" disabled={!consent} className="w-full">
        Enter live room
        <ArrowRight />
      </Button>
    </section>
  );
}
