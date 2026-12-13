"use client";
import { RoomIntro } from "@/components/recruiter/Workspace";
import { Rooms } from "@/components/rooms/Rooms";
import { Brand } from "@/components/Brand";
import { Logout, ProfileForm, useAccount } from "@/components/account/AccountGate";

export default function Candidate() {
  const account = useAccount();
  if (!account)
    return <main className="p-8">Sign in with Firebase to open your candidate dashboard.</main>;
  return (
    <main className="mx-auto max-w-4xl space-y-8 px-5 py-8">
      <header className="flex items-center justify-between">
        <Brand />
        <Logout />
      </header>
      <RoomIntro>
        <h1 className="page-title break-words">Welcome, {account.profile.name}</h1>
        <p className="description break-words">{account.user.email}</p>
      </RoomIntro>
      <Rooms mode="candidate" />
      <div className="grid gap-6 md:grid-cols-2">
        <section className="panel p-6">
          <h2 className="section-title">Interview reports</h2>
          <p className="description">No reports shared yet.</p>
          <svg aria-hidden="true" viewBox="0 0 280 164" className="mx-auto mt-6 w-full max-w-60" stroke="#101917" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" fill="none">
            <ellipse cx="140" cy="144" rx="108" ry="9" fill="#112f29"/>
            <g transform="rotate(-12 130 90)">
              <rect x="71" y="31" width="129" height="109" rx="9" fill="#ac96ee"/>
              <rect x="82" y="19" width="129" height="111" rx="9" fill="#d9f7ef"/>
              <path d="M102 43H155M102 56H183" stroke="#528979" strokeWidth="5"/>
              <path d="M103 104V85H117V104M131 104V74H145V104M159 104V65H173V104" fill="#61e2c0"/>
              <path d="M98 105H190"/>
            </g>
            <circle cx="198" cy="91" r="31" fill="#b5a2ff"/>
            <circle cx="198" cy="91" r="23" fill="#c0f8eb"/>
            <path d="M220 114L244 139" strokeWidth="15"/>
            <path d="M220 114L244 139" stroke="#b5a2ff" strokeWidth="8"/>
            <path d="M185 89Q186 80 196 78" stroke="white" strokeWidth="5"/>
            <path d="M43 27L48 43 64 48 48 53 43 69 38 53 22 48 38 43Z" fill="#ffcf87"/>
          </svg>
        </section>
        <section className="panel space-y-5 p-6">
          <h2 className="section-title">Candidate profile</h2>
          <ProfileForm {...account} />
        </section>
      </div>
    </main>
  );
}
