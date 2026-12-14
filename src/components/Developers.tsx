"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, GitFork } from "lucide-react";

const developers = [
  {
    name: "Chirantan Mallick",
    initials: "cM",
    image: "/chirantan.webp",
    width: 432,
    height: 577,
    role: "Data analyst · Full-stack lead on GetAWay",
    bio: [
      "I’m from Bolpur–Santiniketan, India. I work with data, and I love designing the screens people use to make sense of it.",
      "During an AI internship, I worked on ranking candidates. GetAWay gave me a chance to think about what happens next. Once you’re in the interview, how do you show someone the thinking behind your answer?",
      "That’s the part I designed this room around. The panel can stay put, the next candidate can wait privately, and when it’s your turn, you can share your screen and walk everyone through the decisions you made.",
    ],
    background: [
      "I earned my BCA at Seacom Skills University in 2026 with a 7.99 CGPA. I’m training as an analyst at QSpiders Kolkata and looking for junior analyst or associate roles in Kolkata, Bengaluru or elsewhere in India.",
      "I led three teams at Smart India Hackathon 2025 and earned 16 verified credentials. My three internships covered big data and business intelligence with IBM and CSRBOX, analytics with IBM and Edunet, and AI through Microsoft and SAP’s TechSaksham program.",
      "I use SQL, MySQL, Python, Pandas, NumPy and advanced Excel for analysis, then Tableau or Power BI to show the results. For GetAWay, I work with Next.js, React, TypeScript, WebRTC and Git.",
      "I speak Bengali, Hindi and English. My time zone is India Standard Time.",
    ],
    links: [
      ["Portfolio", "https://heychirantan.dpdns.org/"],
      ["Résumé", "https://bit.ly/CM_Data_Analyst_Resume_v3"],
      ["LinkedIn", "https://www.linkedin.com/in/c-mallick/"],
      ["GitHub", "https://github.com/SpicychieF05"],
      ["Kaggle", "https://www.kaggle.com/chirantanmallick"],
      ["X", "https://x.com/chirantan2965"],
      ["Email", "mailto:mallickchirantan@gmail.com"],
      ["Alternate email", "mailto:chirantan@heychirantan.dpdns.org"],
      ["WhatsApp", "https://wa.me/918327438929"],
      ["Call within India", "tel:+918327438929"],
    ],
    primary: ["Explore the code", "https://github.com/SpicychieF05/GetAWay"],
    contact: "https://cal.com/c-mallick/say-hello",
    colors: {
      paper: "#cbbfff",
      frame: "#172724",
      circle: "#61e2c0",
      badge: "#ffcf87",
      ink: "#171527",
    },
  },
  {
    name: "Sahin Sultan",
    initials: "sS",
    image: "/sahin.webp",
    width: 816,
    height: 1020,
    role: "Data analyst · Developer on GetAWay",
    bio: [
      "I’m a data analyst and developer from West Bengal, India. I like finding the question behind a chart.",
      "Take my air quality dashboard. When two cities look very different, I want to know which dates we’re comparing and where the data has gaps. Those questions are often the most interesting part of the work.",
      "That’s what I like about GetAWay. I can share my screen, walk an interviewer through a chart and follow a question back to the data that shaped it.",
    ],
    background: [
      "I studied Computer Applications at Seacom Skills University in West Bengal, earning my BCA in 2026.",
      "My two IBM SkillsBuild internships covered AI, machine learning and front-end development with Edunet Foundation and AICTE in 2025, then big data and business management with AICTE and BharatCares in 2026.",
      "I built Pay Predictor with Python and scikit-learn, achieving an R² of 0.87. My other projects include a city-level air quality dashboard and an interactive Tableau dashboard comparing states using India’s 2011 Census.",
      "I clean and explore data with SQL, Excel, Python and pandas. I build dashboards with Power BI and Tableau, and use Jupyter, Streamlit, JavaScript, HTML, CSS and Git for projects.",
      "I’m open to data analyst roles and collaborations.",
    ],
    links: [
      ["Portfolio", "https://sahinsultan.vercel.app"],
      ["LinkedIn", "https://www.linkedin.com/in/sahin-sultan-917b50331/"],
      ["GitHub", "https://github.com/Sahin-sultan"],
      ["Email", "mailto:sahinsultan095@gmail.com"],
      ["WhatsApp", "https://wa.me/919832762877"],
    ],
    primary: ["View portfolio", "https://sahinsultan.vercel.app"],
    contact: "mailto:sahinsultan095@gmail.com",
    colors: {
      paper: "#ffcb9f",
      frame: "#242047",
      circle: "#9c93ff",
      badge: "#f6f38a",
      ink: "#241938",
    },
  },
];

function Portrait({ person }: { person: (typeof developers)[number] }) {
  const { colors } = person;
  const sahin = person.image === "/sahin.webp";
  return (
    <div
      style={{ background: colors.frame }}
      className="relative mx-auto aspect-[4/5] w-full max-w-[17rem] overflow-hidden rounded-[2rem] md:max-w-sm"
    >
      <svg aria-hidden="true" viewBox="0 0 400 500" className="absolute inset-0 w-full">
        <circle cx="202" cy="256" r="172" fill={colors.circle} />
        <g fill="none" stroke="#101413" strokeWidth="3">
          {sahin ? (
            <>
              <g fill={colors.paper} strokeLinejoin="round">
                <path d="M48 286v-42h18v42zM74 286v-73h18v73zM100 286v-55h18v55z" />
              </g>
              <path d="M47 222l36-37 37 17 74-69 78 46 54-43" strokeDasharray="7 6" />
              <circle cx="83" cy="185" r="8" fill={colors.badge} />
              <circle cx="326" cy="136" r="8" fill={colors.badge} />
            </>
          ) : (
            <>
              <path d="M56 291l66-78 62 31 91-97 74 50" strokeDasharray="7 6" />
              <circle cx="122" cy="213" r="8" fill={colors.badge} />
              <circle cx="275" cy="147" r="8" fill={colors.badge} />
            </>
          )}
        </g>
        <path d="M321 37l7 25 25 7-25 7-7 25-7-25-25-7 25-7Z" fill={colors.badge} />
        <path d="M31 68V32h36M369 432v36h-36" stroke={colors.paper} fill="none" strokeWidth="5" />
      </svg>
      <Image
        src={person.image}
        width={person.width}
        height={person.height}
        alt={person.name}
        draggable={false}
        className={
          sahin
            ? "absolute -bottom-[11%] left-[-9%] w-[118%] max-w-none"
            : "absolute inset-x-0 bottom-0 w-full"
        }
        unoptimized
      />
      <span
        aria-hidden="true"
        style={{ background: colors.badge }}
        className="absolute bottom-6 left-6 -rotate-6 rounded-xl border-2 border-black px-4 py-2 font-mono text-2xl font-bold"
      >
        {person.initials}
      </span>
    </div>
  );
}

export default function Developers() {
  const [index, setIndex] = useState(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const person = developers[index];
  const move = (step: number) =>
    setIndex((i) => (i + step + developers.length) % developers.length);
  return (
    <section
      id="developer"
      aria-label="Behind GetAWay"
      aria-roledescription="carousel"
      style={{ backgroundColor: person.colors.paper, color: person.colors.ink }}
      className="transition-colors duration-300 [&_:focus-visible]:outline-black"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") move(1);
        if (e.key === "ArrowLeft") move(-1);
      }}
      onTouchStart={(e) => {
        const t = e.touches[0];
        touch.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
      }}
      onTouchEnd={(e) => {
        const t = e.changedTouches[0],
          start = touch.current;
        touch.current = null;
        if (!start) return;
        const dx = t.clientX - start.x;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(t.clientY - start.y) * 1.5)
          move(dx < 0 ? 1 : -1);
      }}
    >
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-10 lg:px-16 lg:py-16">
        <div className="mb-9 flex flex-wrap items-center justify-between gap-4 border-b border-current/25 pb-5">
          <p className="font-mono text-sm uppercase tracking-widest">Behind GetAWay</p>
          <div className="flex items-center gap-2">
            <div className="mr-1 flex rounded-full border border-current/30 p-1">
              {developers.map((dev, i) => (
                <button
                  key={dev.name}
                  aria-pressed={index === i}
                  onClick={() => setIndex(i)}
                  className="rounded-full px-3 py-2 text-sm font-medium hover:bg-white/30 aria-pressed:bg-[#171527] aria-pressed:text-white sm:px-5"
                >
                  {dev.name.split(" ")[0]}
                </button>
              ))}
            </div>
            {[-1, 1].map((step) => (
              <button
                key={step}
                aria-label={step === 1 ? "Next developer" : "Previous developer"}
                onClick={() => move(step)}
                className="grid size-11 place-items-center rounded-full border border-current/40 hover:bg-white/40"
              >
                {step === 1 ? <ArrowRight size={20} /> : <ArrowLeft size={20} />}
              </button>
            ))}
          </div>
        </div>
        <div aria-live="polite" aria-atomic="true">
          <article
            key={person.name}
            className="grid items-center gap-8 md:grid-cols-[2fr_3fr] lg:gap-20 motion-safe:animate-[developer-in_320ms_ease-out]"
          >
            <Portrait person={person} />
            <div className="min-w-0">
              <h2 className="text-4xl font-semibold tracking-[-.055em] sm:text-5xl lg:text-7xl">
                {person.name}
              </h2>
              <p className="mt-4 text-lg font-medium">{person.role}</p>
              <div className="mt-7 space-y-4 text-lg leading-relaxed">
                {person.bio.map((text) => (
                  <p key={text}>{text}</p>
                ))}
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href={person.primary[1]}
                  className="inline-flex items-center gap-2 rounded-full bg-[#171527] px-5 py-3 font-medium text-white hover:bg-[#32403c]"
                >
                  {person.primary[0]}{" "}
                  {index === 0 ? <GitFork size={17} /> : <ArrowUpRight size={17} />}
                </a>
                <a
                  href={person.contact}
                  className="inline-flex items-center gap-2 rounded-full border border-current px-5 py-3 font-medium hover:bg-white/40"
                >
                  Let’s talk <ArrowUpRight size={17} />
                </a>
              </div>
              <details className="mt-8 border-t border-black/25 pt-5">
                <summary className="cursor-pointer text-base font-semibold">
                  My background, tools and contact details
                </summary>
                <div className="mt-5 space-y-4 text-base leading-relaxed">
                  {person.background.map((text) => (
                    <p key={text}>{text}</p>
                  ))}
                  <div className="flex flex-wrap gap-x-5 gap-y-2 font-medium underline underline-offset-4">
                    {person.links.map(([label, href]) => (
                      <a key={href} href={href}>
                        {label}
                      </a>
                    ))}
                  </div>
                </div>
              </details>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
