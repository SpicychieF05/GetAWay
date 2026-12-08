"use client";

import { useAccount, ProfileForm } from "@/components/account/AccountGate";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/recruiter/Workspace";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useLocalWorkspace } from "@/store/localWorkspace";

export default function SettingsPage() {
  const account = useAccount();
  const settings = useLocalWorkspace((state) => state.settings);
  const update = useLocalWorkspace((state) => state.updateSettings);
  const [draft, setDraft] = useState<Partial<typeof settings>>({});
  const values = { ...settings, ...draft };

  return (
    <>
      <PageHeader title="Settings" />
      {account && (
        <section className="panel max-w-4xl space-y-5 p-6">
          <h2 className="section-title">Company profile</h2>
          <ProfileForm {...account} />
        </section>
      )}
      <form
        className="panel max-w-4xl divide-y"
        onSubmit={(event) => {
          event.preventDefault();
          update(draft);
          setDraft({});
          toast.success("Settings saved");
        }}
      >
        <div className="grid gap-4 p-5 sm:p-6 lg:grid-cols-2">
          <div>
            <h2 className="section-title">Device preferences</h2>
            <p className="description">
              Saved locally for planning. The current video preview requires both devices.
            </p>
          </div>
          <div className="space-y-4">
            {(["micEnabled", "cameraEnabled"] as const).map((key) => (
              <div className="flex items-center justify-between gap-4 py-1" key={key}>
                <label htmlFor={key}>
                  Require {key === "micEnabled" ? "microphone" : "camera"}
                </label>
                <Switch
                  id={key}
                  checked={values[key]}
                  onCheckedChange={(checked) => setDraft({ ...draft, [key]: checked })}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="flex justify-end p-5 sm:p-6">
          <Button type="submit">Save changes</Button>
        </div>
      </form>
    </>
  );
}
