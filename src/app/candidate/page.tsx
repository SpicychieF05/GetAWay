"use client";

import Link from "next/link";
import { useRef } from "react";
import { ArrowUpRight, Award, BookOpen, Gamepad2, Settings2, X } from "lucide-react";
import { Rooms } from "@/components/rooms/Rooms";
import { Brand } from "@/components/Brand";
import { Logout, ProfileSettings, useAccount } from "@/components/account/AccountGate";

const guides = [
  [
    "Introduce yourself in a minute",
    "Start with the role you want. Pick one relevant project, explain your contribution and finish with what you’d like to learn on this team. Practice once with a timer.",
  ],
  [
    "Walk through a technical problem",
    "Restate the question and ask about constraints. Try a small example out loud, explain your first solution, then test an edge case. Say what you’d trade for better speed or simpler code.",
  ],
  [
    "Give evidence for your impact",
    "Prepare a story about a difficult decision. Describe the situation, your responsibility, the action you took and what changed. Bring a demo or a result you can explain.",
  ],
  [
    "Finish with a good question",
    "Ask what a new hire would own in the first month and how the team reviews work. After the call, note one answer to improve and one follow-up to send.",
  ],
];

const certificates: [RegExp, string, string][] = [
  [/web|front.?end|react|mern|javascript/, "Meta Front-End Developer", "meta-front-end-developer"],
  [
    /mern|full.?stack|web|node/,
    "IBM Full Stack Software Developer",
    "ibm-full-stack-cloud-developer",
  ],
  [/back.?end|django|api/, "Meta Back-End Developer", "meta-back-end-developer"],
  [/data|machine learning|python|\b(ai|ml)\b/, "IBM Data Science", "ibm-data-science"],
  [
    /data|analytics|sql|excel|business intelligence/,
    "Google Data Analytics",
    "google-data-analytics",
  ],
  [/cyber|security/, "Google Cybersecurity", "google-cybersecurity"],
  [/design|ux|ui\b/, "Google UX Design", "google-ux-design"],
];

export default function Candidate() {
  const account = useAccount();
  const settings = useRef<HTMLDialogElement>(null);
  if (!account) return null;
  const { name, domain } = account.profile;
  const matches = certificates.filter(([pattern]) => pattern.test(domain?.toLowerCase() ?? ""));
  function openSettings() {
    settings.current?.showModal();
  }

  return (
    <main className="workspace mx-auto max-w-6xl space-y-8 px-5 pb-16 sm:px-9">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b py-5">
        <Link href="/">
          <Brand />
        </Link>
        <div className="flex items-center gap-4">
          <button className="flex items-center gap-2 hover:text-primary" onClick={openSettings}>
            <Settings2 size={18} />
            Settings
          </button>
          <Logout />
        </div>
      </header>
      <dialog
        ref={settings}
        aria-labelledby="settings-title"
        className="m-auto w-[92%] max-w-4xl max-h-[90dvh] overflow-y-auto space-y-5 rounded-3xl border bg-card p-4 sm:p-7 text-foreground backdrop:bg-black/70"
      >
        <div className="flex items-center justify-between">
          <h2 id="settings-title" className="section-title">
            Candidate settings
          </h2>
          <button
            className="rounded-full border p-2 hover:bg-primary/10"
            onClick={() => settings.current?.close()}
            aria-label="Close settings"
          >
            <X />
          </button>
        </div>

        <ProfileSettings {...account} />
      </dialog>
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-[#cbbfff] p-7 text-[#201a32] sm:p-10">
        <div className="relative z-10 sm:w-2/3">
          <h1 className="text-4xl font-semibold tracking-tight break-words sm:text-5xl">
            Welcome, {name}
          </h1>
          <p className="mt-4 max-w-md text-base">
            Pick a question to rehearse or jump back into your interview room.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a
              className="rounded-full bg-[#201a32] px-5 py-3 font-medium text-white"
              href="#practice"
            >
              Practice questions
            </a>
            <a
              className="rounded-full border border-current px-5 py-3 font-medium"
              href="#certificates"
            >
              Certificates
            </a>
          </div>
        </div>
        <svg
          aria-hidden="true"
          className="candidate-art absolute top-1/2 right-3 hidden w-[31%] -translate-y-1/2 sm:block"
          viewBox="0 0 300 220"
          stroke="#201a32"
          strokeWidth="4"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <g transform="rotate(-10 140 110)">
            <rect x="47" y="43" width="163" height="142" rx="16" fill="#201a32" />
            <rect x="54" y="35" width="163" height="142" rx="16" fill="#fff7e3" />
            <path d="M78 69h73M78 92h110M78 115h84M78 138h43" fill="none" />
          </g>
          <path
            d="M174 54h81q16 0 16 16v43q0 16-16 16h-47l-30 23 5-23h-9q-16 0-16-16V70q0-16 16-16Z"
            fill="#61e2c0"
          />
          <path d="m194 90 14 14 27-29" strokeWidth="8" fill="none" />
          <path d="m41 22 7 22 21 6-21 7-7 21-7-21-21-7 21-6Z" fill="#ffcf87" />
        </svg>
      </section>
      <Rooms mode="candidate" />
      <div className="grid gap-5 md:grid-cols-[1.15fr_1fr]">
        <section id="practice" className="panel p-6 sm:p-8">
          <BookOpen className="mb-5 text-primary" />
          <h2 className="mb-4 text-2xl font-semibold tracking-tight">Interview practice</h2>
          {guides.map(([title, body]) => (
            <details key={title} className="border-t py-4">
              <summary className="cursor-pointer text-base font-medium hover:text-primary">
                {title}
              </summary>
              <p className="mt-3 leading-6 text-muted-foreground">{body}</p>
            </details>
          ))}
        </section>
        <section
          id="certificates"
          className="min-w-0 rounded-2xl bg-[#afead6] p-6 text-[#122c25] sm:p-8"
        >
          <Award className="mb-5" />
          <h2 className="text-2xl font-semibold tracking-tight break-words">
            {domain ? "Certificates for " + domain : "Find a certificate"}
          </h2>
          {domain ? (
            <>
              <p className="my-4 leading-6">
                Choose a credential that fits your target role. On your résumé, pair it with a
                project that shows how you used the skill.
              </p>
              {matches.map(([, title, slug]) => (
                <a
                  key={slug}
                  className="flex items-center justify-between gap-3 border-t border-black/20 py-3 font-semibold hover:underline"
                  href={"https://www.coursera.org/professional-certificates/" + slug}
                  target="_blank"
                  rel="noreferrer"
                >
                  {title}
                  <ArrowUpRight size={18} />
                </a>
              ))}
              <a
                className="mt-4 inline-flex items-center gap-2 underline underline-offset-4"
                href={
                  "https://www.coursera.org/search?query=" +
                  encodeURIComponent(domain + " professional certificate")
                }
                target="_blank"
                rel="noreferrer"
              >
                Search Coursera for certificates <ArrowUpRight size={16} />
              </a>
            </>
          ) : (
            <p className="mt-4 text-base leading-relaxed">
              Add your domain in candidate settings to see relevant certificates. Try web
              development, data science or MERN stack.
            </p>
          )}
          <button
            onClick={openSettings}
            className="mt-6 block rounded-full bg-[#122c25] px-5 py-3 font-medium text-white"
          >
            {domain ? "Change domain" : "Add domain in settings"}
          </button>
        </section>
      </div>
      <section className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-[#ffcf87] p-7 text-[#2c2017] sm:p-10">
        <div className="max-w-xl">
          <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest">
            <Gamepad2 />
            Take a 75-second break
          </p>
          <h2 className="my-3 text-3xl font-semibold tracking-tight">WorkLife — Hire &amp; Fire</h2>
          <p className="text-base leading-relaxed">
            Play through 38 years in Indian tech, from campus placement at 22 to retirement at 60.
            Clear company gates, grow your pay package and dodge layoffs in this one-button arcade
            satire.
          </p>
        </div>
        <a
          href="https://worklifebeta.vercel.app/"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-3 rounded-full bg-[#2c2017] px-6 py-4 font-medium text-white"
        >
          Play WorkLife <ArrowUpRight size={18} />
        </a>
      </section>
    </main>
  );
}
