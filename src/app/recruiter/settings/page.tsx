"use client";

import { useAccount, ProfileSettings } from "@/components/account/AccountGate";
import { AccountDefault } from "@/components/rooms/AccountRequirement";
import { PageHeader } from "@/components/recruiter/Workspace";

export default function SettingsPage() {
  const account = useAccount();
  return (
    <>
      <PageHeader title="Settings" />
      {account && (
        <>
          <ProfileSettings {...account} />
          <AccountDefault />
        </>
      )}
    </>
  );
}
