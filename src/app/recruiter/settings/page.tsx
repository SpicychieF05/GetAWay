"use client";

import { useAccount, ProfileForm } from "@/components/account/AccountGate";
import { PageHeader } from "@/components/recruiter/Workspace";

export default function SettingsPage() {
  const account = useAccount();
  return (
    <>
      <PageHeader title="Settings" />
      {account && (
        <section className="panel max-w-4xl space-y-5 p-6">
          <h2 className="section-title">Company profile</h2>
          <ProfileForm {...account} />
        </section>
      )}
    </>
  );
}
