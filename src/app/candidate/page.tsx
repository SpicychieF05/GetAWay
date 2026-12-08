"use client";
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
      <div>
        <h1 className="page-title break-words">Welcome, {account.profile.name}</h1>
        <p className="description break-words">{account.user.email}</p>
      </div>
      <Rooms mode="candidate" />
      <div className="grid gap-6 md:grid-cols-2">
        <section className="panel p-6">
          <h2 className="section-title">Interview reports</h2>
          <p className="description">No reports shared yet.</p>
        </section>
        <section className="panel space-y-5 p-6">
          <h2 className="section-title">Candidate profile</h2>
          <ProfileForm {...account} />
        </section>
      </div>
    </main>
  );
}
