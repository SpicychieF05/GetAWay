import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowDown,
  Link2,
  Users,
  ScreenShare,
  GitFork,
  Video,
  Mic,
  PhoneOff,
} from "lucide-react";
import { Brand } from "@/components/Brand";
import Policies from "@/components/Policies";

const steps = [
  {
    icon: Link2,
    title: "Send a private link",
    copy: "Create a room now or schedule it. Give each candidate and panelist a single-use invitation.",
  },
  {
    icon: Users,
    title: "Bring in the panel",
    copy: "Invite up to four fellow interviewers. Admit one candidate at a time from your waiting room.",
  },
  {
    icon: ScreenShare,
    title: "Talk through the work",
    copy: "Set camera, mic and screen requirements for the role. Share a solution, ask questions and close the session together.",
  },
];

function InterviewArt() {
  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-xl">
      <svg
        viewBox="0 0 540 445"
        className="w-full"
        stroke="#101716"
        strokeWidth="5"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <defs>
          <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="5" cy="5" r="1.5" fill="#61e2c0" stroke="none" />
          </pattern>
        </defs>
        <circle cx="275" cy="224" r="205" fill="url(#dots)" opacity=".5" />
        <g transform="translate(36 44) rotate(-6 145 124)">
          <rect width="294" height="248" rx="25" fill="#67e3c1" stroke="#93f3d9" />
          <path d="M7 83Q60 76 81 6M4 105Q84 91 106 4" fill="none" stroke="#2ab48c" />
          <path d="M45 245Q53 186 122 177H176Q231 183 247 245" fill="#e9eeff" />
          <path d="M114 136V185Q146 221 169 180V136" fill="#b96b47" />
          <path
            d="M96 92Q81 83 82 105Q82 120 100 121Q116 167 157 164Q203 160 195 65L101 52Z"
            fill="#e79969"
          />
          <path
            d="M96 97Q58 74 78 48Q77 21 110 26Q133 2 158 24Q202 16 208 49Q215 82 182 74Q171 55 144 72L115 75L110 103Z"
            fill="#172322"
          />
          <path
            d="M157 93L162 111L155 113M139 129Q152 141 168 128M120 90L138 87M171 85L185 89"
            fill="none"
          />
          <path d="M132 99V103M178 97V101M80 244L85 221" />
          <path d="M245 51V65M255 40V75M265 48V67" strokeWidth="6" />
        </g>
        <g transform="translate(233 151) rotate(6 140 120)">
          <rect width="279" height="234" rx="23" fill="#b5a2ff" stroke="#d5caff" />
          <path d="M178 4L274 99M213 5L274 65M243 5L274 35" stroke="#9380df" />
          <path
            d="M53 218Q27 197 57 149Q42 48 106 27Q189 -5 213 87Q250 154 226 221Z"
            fill="#242034"
          />
          <path d="M28 231Q34 174 117 170H155Q222 173 241 231Z" fill="#ff925f" />
          <path d="M111 135V179Q142 209 162 171V129" fill="#d98b73" />
          <path
            d="M83 83Q125 79 148 46Q154 78 179 90Q208 70 195 107Q191 118 175 117Q158 165 116 153Q80 145 83 83"
            fill="#ffbe9c"
          />
          <g fill="none" strokeWidth="4">
            <circle cx="101" cy="100" r="17" />
            <circle cx="149" cy="100" r="17" />
            <path d="M118 99H132M166 100L182 91M112 128Q124 140 136 126M102 99V103M147 99V103" />
          </g>
          <path
            d="M61 91Q57 24 134 18Q207 18 208 99"
            fill="none"
            stroke="#fff5db"
            strokeWidth="8"
          />
          <rect x="185" y="83" width="28" height="46" rx="13" fill="#fff5db" />
          <path d="M199 128Q193 153 155 145" fill="none" />
        </g>
        <path d="M435 27L447 68L486 79L447 91L435 130L423 91L383 79L423 68Z" fill="#ffcf69" />
        <path d="M58 340L66 362L88 370L66 378L58 402L50 378L27 370L50 362Z" fill="#b5a2ff" />
      </svg>
      <div className="absolute bottom-[4%] left-[22%] flex gap-3 rounded-full border border-white/15 bg-[#202426] p-3 shadow-xl">
        {[Mic, Video, PhoneOff].map((Icon, i) => (
          <span
            key={i}
            className={i === 2 ? "rounded-full bg-[#ef6659] p-3" : "rounded-full bg-white/10 p-3"}
          >
            <Icon size={18} />
          </span>
        ))}
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <main className="bg-[#101413] text-[#f7f6ef]">
      <div className="mx-auto max-w-7xl px-5 sm:px-10 lg:px-16">
        <header className="flex h-20 items-center justify-between border-b border-white/15">
          <Brand />
          <nav className="hidden gap-7 text-base text-white/75 md:flex">
            <a href="#idea">The idea</a>
            <a href="#steps">How it works</a>
            <a href="#developer">Developer</a>
            <a href="#source">Open source</a>
          </nav>
          <Link
            href="/login"
            className="flex items-center gap-2 rounded-full border border-white/30 px-5 py-2.5 hover:border-primary"
          >
            Sign in <ArrowUpRight size={17} />
          </Link>
        </header>
        <section className="grid items-center gap-8 py-14 lg:grid-cols-[1.05fr_1fr] lg:py-24">
          <div>
            <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-primary">
              <GitFork size={18} />
              Open-source interview rooms
            </p>
            <h1 className="mt-6 text-[clamp(3.2rem,6.4vw,6rem)] leading-[1.01] font-semibold tracking-[-.065em]">
              One room.
              <br />
              <span className="text-primary">Both sides</span>
              <br />
              of the table.
            </h1>
            <p className="mt-7 max-w-md text-lg leading-relaxed text-white/70">
              Run technical interviews in your browser. Invite your panel, manage the queue and
              watch candidates walk through their work.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-6">
              <Link
                className="flex items-center gap-3 rounded-full bg-primary px-6 py-4 text-base font-semibold text-black hover:bg-white"
                href="/signup"
              >
                Get started <ArrowUpRight size={20} />
              </Link>
              <a href="#steps" className="flex items-center gap-2 text-base">
                How it works <ArrowDown size={18} />
              </a>
            </div>
          </div>
          <InterviewArt />
        </section>
      </div>
      <section id="idea" className="bg-[#eef2e8] text-[#101413]">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-10 lg:px-16">
          <div className="grid gap-7 md:grid-cols-2">
            <h2 className="text-5xl font-semibold tracking-tight">
              More time for the conversation.
            </h2>
            <p className="text-xl leading-relaxed">
              We built GetAWay for small hiring teams and campus interviews. The panel stays in one
              room while each candidate gets a private turn. Everyone can focus on the problem at
              hand.
            </p>
          </div>
          <h2
            id="steps"
            className="mt-20 border-t border-black/20 pt-10 text-3xl font-semibold tracking-tight"
          >
            How it works
          </h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {steps.map(({ icon: Icon, title, copy }, i) => (
              <li
                key={title}
                className={["bg-[#9cebd5]", "bg-[#cdc0ff]", "bg-[#ffcf87]"][i] + " rounded-3xl p-7"}
              >
                <Icon size={36} />
                <h3 className="mt-12 text-2xl font-semibold tracking-tight">{title}</h3>
                <p className="mt-3 text-base leading-relaxed">{copy}</p>
              </li>
            ))}
          </ol>
          <Policies />
        </div>
      </section>
      <section
        id="developer"
        aria-labelledby="developer-name"
        className="bg-[#cbbfff] text-[#171527]"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 sm:px-10 md:grid-cols-[2fr_3fr] lg:gap-20 lg:px-16 lg:py-24">
          <div className="relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden rounded-[2rem] bg-[#172724]">
            <svg aria-hidden="true" viewBox="0 0 400 500" className="absolute inset-0 w-full">
              <circle cx="202" cy="256" r="172" fill="#61e2c0" />
              <g fill="none" stroke="#101413" strokeWidth="3">
                <path d="M56 291l66-78 62 31 91-97 74 50" strokeDasharray="7 6" />
                <circle cx="122" cy="213" r="8" fill="#ffcf87" />
                <circle cx="275" cy="147" r="8" fill="#ffcf87" />
              </g>
              <path d="M321 37l7 25 25 7-25 7-7 25-7-25-25-7 25-7Z" fill="#ffcf87" />
              <path d="M31 68V32h36M369 432v36h-36" stroke="#cbbfff" fill="none" strokeWidth="5" />
            </svg>
            <Image
              src="/chirantan.webp"
              width={432}
              height={577}
              alt="Chirantan Mallick"
              className="absolute inset-x-0 bottom-0 w-full"
              unoptimized
            />
            <span
              aria-hidden="true"
              className="absolute bottom-6 left-6 -rotate-6 rounded-xl border-2 border-black bg-[#ffcf87] px-4 py-2 font-mono text-2xl font-bold"
            >
              cM
            </span>
          </div>
          <div>
            <p className="font-mono text-sm uppercase tracking-widest">Behind GetAWay</p>
            <h2
              id="developer-name"
              className="mt-4 text-5xl font-semibold tracking-[-.055em] lg:text-7xl"
            >
              Chirantan Mallick
            </h2>
            <p className="mt-4 text-lg font-medium">Data analyst · Full-stack lead on GetAWay</p>
            <div className="mt-7 space-y-4 text-lg leading-relaxed">
              <p>
                I’m from Bolpur–Santiniketan, India. I work with data, and I love designing the
                screens people use to make sense of it.
              </p>
              <p>
                During an AI internship, I worked on ranking candidates. GetAWay gave me a chance to
                think about what happens next. Once you’re in the interview, how do you show someone
                the thinking behind your answer?
              </p>
              <p>
                That’s the part I designed this room around. The panel can stay put, the next
                candidate can wait privately, and when it’s your turn, you can share your screen and
                walk everyone through the decisions you made.
              </p>
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="https://github.com/SpicychieF05/GetAWay"
                className="inline-flex items-center gap-2 rounded-full bg-[#171527] px-5 py-3 font-medium text-white hover:bg-[#32403c]"
              >
                Explore the code <GitFork size={17} />
              </a>
              <a
                href="https://cal.com/c-mallick/say-hello"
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
                <p>
                  I earned my BCA at Seacom Skills University in 2026 with a 7.99 CGPA. I’m training
                  as an analyst at QSpiders Kolkata and looking for junior analyst or associate
                  roles in Kolkata, Bengaluru or elsewhere in India.
                </p>
                <p>
                  I led three teams at Smart India Hackathon 2025 and earned 16 verified
                  credentials. My three internships covered big data and business intelligence with
                  IBM and CSRBOX, analytics with IBM and Edunet, and AI through Microsoft and SAP’s
                  TechSaksham program.
                </p>
                <p>
                  I use SQL, MySQL, Python, Pandas, NumPy and advanced Excel for analysis, then
                  Tableau or Power BI to show the results. For GetAWay, I work with Next.js, React,
                  TypeScript, WebRTC and Git.
                </p>
                <p>I speak Bengali, Hindi and English. My time zone is India Standard Time.</p>
                <div className="flex flex-wrap gap-x-5 gap-y-2 font-medium underline underline-offset-4">
                  {[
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
                  ].map(([label, href]) => (
                    <a key={href} href={href}>
                      {label}
                    </a>
                  ))}
                </div>
              </div>
            </details>
          </div>
        </div>
      </section>
      <section
        id="source"
        className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-8 px-5 py-20 sm:px-10 lg:px-16"
      >
        <div className="max-w-2xl">
          <p className="font-mono text-sm uppercase tracking-wider text-primary">
            An open-source tribute
          </p>
          <h2 className="my-5 text-5xl font-semibold tracking-tight">Linus Torvalds</h2>
          <p className="text-lg text-white/75">
            Creator of Linux and Git, and an architect of the open-source community. Every GetAWay
            contribution travels through a tool he built.
          </p>
          <p className="mt-7 text-3xl font-bold tracking-tight text-[#ffcf87]">
            Dumbness, FUCK YOU.
          </p>
          <p className="mt-3 text-sm text-white/65">
            Our riff on{" "}
            <a
              className="underline"
              href="https://www.techradar.com/pro/quote-of-the-day-by-linux-creator-linus-torvalds-nvidia-has-been-the-single-worst-company-weve-ever-dealt-with-airing-frustrations-at-walled-gardens"
            >
              “So Nvidia, fuck you!”
            </a>{" "}
            — Linus Torvalds, Aalto University, 2012
          </p>
        </div>
        <svg
          role="img"
          aria-label="Raised middle finger illustration"
          viewBox="0 0 240 240"
          className="w-52 -rotate-12 sm:w-64"
        >
          <circle cx="120" cy="120" r="113" fill="#b5a2ff" />
          <g
            stroke="#101413"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="#ffcf87"
          >
            <path d="M82 220V196Q48 169 48 128Q48 104 72 114V102Q72 79 100 91V39C100 16 131 16 131 39V99Q155 83 160 108Q188 99 188 129V160Q188 181 164 197V220Z" />
            <path
              d="M100 91V130M131 99V132Q144 149 160 133V108M160 133Q175 151 187 134M49 121Q55 105 73 114L121 141Q113 164 83 151M112 157Q94 166 97 181"
              fill="none"
            />
            <path d="M55 54L73 68M159 65L179 45M174 82L203 76" />
          </g>
        </svg>
      </section>
    </main>
  );
}
