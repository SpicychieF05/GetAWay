"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const steps = [
  [
    "Set the schedule",
    "Choose New interview, name the room and pick Meet now or Schedule for later. Select 10 to 30 minutes.",
    "#cbbfff",
  ],
  [
    "Choose who can join",
    "Choose whether candidates need an account. Set device requirements, enable extra interviewers if needed, then create the room.",
    "#84e6c8",
  ],
  [
    "Share an invitation",
    "Choose Invite candidate for each person. Copy their single-use link. If you lock the room, send the PIN separately.",
    "#ffd58a",
  ],
  [
    "Start the interview",
    "Select Start interview when ready. You can join alone with your mic and camera off. The timer starts when you start the room.",
    "#8ecbf9",
  ],
  [
    "Admit your candidate",
    "Open People and select Admit. Pin a camera or screen to enlarge it. Use Settings to move someone back to waiting.",
    "#f9bcb0",
  ],
  [
    "Close the room",
    "Choose End session to finish for everyone. Open Sessions to review attendance and duration or close a room left open.",
    "#b6e897",
  ],
];
const faq = [
  [
    "Can I join before my candidate arrives?",
    "Yes. Start the room and choose Join video. Skip the device check to join with your camera and mic off. You can turn them on during the call.",
  ],
  [
    "When does my daily time start counting?",
    "Only started rooms count. Each uses time until you end it or its timer expires, including time spent waiting. Your 180 minutes reset daily at 05:30 IST.",
  ],
  [
    "Can someone join without an account?",
    "Turn off Require a candidate account. Guests enter a name and can leave their email blank. Panel interviewers always sign in.",
  ],
  [
    "Why does everyone need a separate link?",
    "Each invitation works once. Use Invite candidate or Invite interviewer again for the next person. If someone was removed, send a fresh link.",
  ],
  [
    "What happens when I lock the room?",
    "New candidates need their invitation and the six-character PIN shown to you. Unlock and lock again to generate a new PIN.",
  ],
  [
    "What does activity monitoring share?",
    "If a candidate agrees, you receive activity alerts such as focus changes, copy and paste actions, and prolonged dark video or low sound. You never receive clipboard contents. The candidate can stop sharing without leaving.",
  ],
  [
    "How do I finish or cancel an interview?",
    "Before starting, choose Cancel room. During a call, End session closes the entire room and expires its links. To close a room you left, open Sessions and select End room.",
  ],
];

function StepArt({ index }: { index: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 240 110"
      className="h-28 w-full"
      fill="none"
      stroke="#152922"
      strokeWidth="2.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse
        cx="120"
        cy="57"
        rx="95"
        ry="35"
        transform="rotate(-11 120 57)"
        strokeDasharray="3 7"
        strokeWidth="1.4"
        opacity=".45"
      />
      <path d="M38 28h10m-5-5v10m149 51h12m-6-6v12" />
      <g className="guide-motion" style={{ animationDelay: index * -0.45 + "s" }}>
        {
          [
            <g key="date">
              <rect x="75" y="19" width="90" height="72" rx="10" fill="#f6f2ff" />
              <path d="M75 40h90M96 12v15m48-15v15M90 54h9m12 0h9m12 0h9M90 69h9m12 0h9" />
              <circle cx="160" cy="74" r="23" fill="#84e6c8" />
              <path d="M160 61v13l9 6" />
            </g>,
            <g key="access">
              <rect x="61" y="26" width="118" height="62" rx="10" fill="#e4fff5" />
              <circle cx="91" cy="49" r="10" fill="#ffd58a" />
              <path d="M74 74q17-26 34 0m10-28h43m-43 13h22" />
              <path d="M161 54l22 7q0 26-22 36-22-10-22-36Z" fill="#cbbfff" />
              <path d="m152 74 7 6 12-13" />
            </g>,
            <g key="mail">
              <path d="M66 46 120 12l54 34v44H66Z" fill="#84e6c8" />
              <rect x="85" y="25" width="70" height="60" rx="4" fill="white" />
              <path d="M99 39h42m-42 10h24" />
              <path d="M66 46 120 74l54-28v44H66Z" fill="#fff0c6" />
              <path d="m66 90 37-25m71 25-37-25M52 52H32m24 12H44" />
            </g>,
            <g key="video">
              <rect x="60" y="18" width="120" height="72" rx="9" fill="#e1f4ff" />
              <path d="M51 90h138l-7 7H58Z" fill="#192c28" />
              <circle cx="120" cy="54" r="25" fill="#84e6c8" />
              <path d="M114 42v24l18-12Z" fill="#192c28" />
            </g>,
            <g key="people">
              {[71, 128].map((x, i) => (
                <g key={x} transform={"translate(" + x + " " + (i ? 26 : 16) + ")"}>
                  <rect width="52" height="66" rx="9" fill={i ? "#fff1ed" : "#cbbfff"} />
                  <circle cx="26" cy="23" r="10" fill="white" />
                  <path d="M10 52q16-29 32 0" fill="#84e6c8" />
                </g>
              ))}
              <circle cx="177" cy="77" r="17" fill="#84e6c8" />
              <path d="m169 77 6 6 10-12" />
            </g>,
            <g key="done">
              <rect x="80" y="15" width="80" height="81" rx="8" fill="#f3ffe5" />
              <path d="M101 12h38v13h-38Z" fill="#cbbfff" />
              <path d="M95 42h48M95 54h32m-32 16h15" />
              <circle cx="153" cy="73" r="24" fill="#84e6c8" />
              <path d="m141 73 9 8 16-18" />
            </g>,
          ][index]
        }
      </g>
    </svg>
  );
}

export function InterviewGuide() {
  const [expanded, setExpanded] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  return (
    <>
      <section className="space-y-5 pt-3" aria-labelledby="guide-title">
        <h2 id="guide-title" className="text-2xl font-semibold tracking-tight">
          Your first interview, step by step
        </h2>
        <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {steps.map(([title, copy, color], i) => (
            <li key={title} className="panel space-y-4 p-4">
              <div
                className="relative overflow-hidden rounded-2xl"
                style={{ backgroundColor: color }}
              >
                <span className="absolute top-2 left-2 rounded-full bg-black/80 px-2.5 py-1 text-xs font-semibold text-white">
                  0{i + 1}
                </span>
                <StepArt index={i} />
              </div>
              <div className="space-y-1.5 px-1 pb-2">
                <h3 className="font-semibold">{title}</h3>
                <p className="description">{copy}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <section className="space-y-4 pt-3" aria-labelledby="faq-title">
        <h2 id="faq-title" className="text-2xl font-semibold tracking-tight">
          Frequently asked questions
        </h2>
        <div className="panel divide-y px-5">
          {faq.map(([question, answer], i) => {
            const open = (hover ?? expanded) === i;
            return (
              <div
                key={question}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") setHover(i);
                }}
                onPointerLeave={() => setHover(null)}
              >
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-4 py-5 text-left font-medium hover:text-primary"
                  aria-expanded={open}
                  aria-controls={"answer-" + i}
                  onClick={() => {
                    setHover(null);
                    setExpanded(open ? null : i);
                  }}
                >
                  {question}
                  <ChevronDown
                    className={
                      "size-5 shrink-0 text-primary motion-safe:transition-transform " +
                      (open ? "rotate-180" : "")
                    }
                  />
                </button>
                <div
                  id={"answer-" + i}
                  aria-hidden={!open}
                  className={
                    "grid motion-safe:transition-[grid-template-rows] " +
                    (open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")
                  }
                >
                  <div className="overflow-hidden">
                    <p className="description max-w-3xl pb-5">{answer}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
