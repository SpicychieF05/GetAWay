"use client";

import { ArrowUpRight, X } from "lucide-react";
import { useRef } from "react";

const policies = [
  [
    "Terms & conditions",
    "Use rooms for interviews you’re authorized to run. Share each invitation only with its intended recipient. Explain device requirements before the session and obtain permission before recording or sharing anyone’s work. Hosts are responsible for managing access and treating participants fairly.",
  ],
  [
    "Privacy & data",
    "GetAWay uses your email and profile for sign-in and stores room membership and session details. Hosts can see your participation status. Camera, microphone and shared screen content are sent to the call when you enable them. Ask the team running your interview about retention or deletion of your information.",
  ],
];

function Policy({ title, copy }: { title: string; copy: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        data-entrance
        className="flex items-center justify-between rounded-full bg-[#101413] px-7 py-6 text-xl font-medium text-white hover:bg-[#25584d] sm:text-2xl"
        onClick={() => dialog.current?.showModal()}
      >
        {title}
        <ArrowUpRight />
      </button>
      <dialog
        aria-label={title}
        ref={dialog}
        className="m-auto w-[90%] max-w-lg rounded-3xl bg-background p-8 text-foreground backdrop:bg-black/70"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-semibold">{title}</h2>
          <button aria-label="Close" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        <p className="mt-5 text-base leading-7">{copy}</p>
      </dialog>
    </>
  );
}

export default function Policies() {
  return (
    <div className="mt-16 grid gap-4 md:grid-cols-2">
      {policies.map(([title, copy]) => (
        <Policy key={title} title={title} copy={copy} />
      ))}
    </div>
  );
}
