"use client";

import { useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/recruiter/Workspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useMockStore } from "@/store/mockStore";

export default function SettingsPage() {
  const settings = useMockStore((state) => state.settings);
  const update = useMockStore((state) => state.updateSettings);
  const [draft, setDraft] = useState<Partial<typeof settings>>({});
  const values = { ...settings, ...draft };

  return (
    <>
      <PageHeader title="Settings" description="These preferences are saved in this browser" />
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
            <h2 className="section-title">Trust score</h2>
            <p className="description">Set the score below which a warning should appear</p>
          </div>
          <label className="flex flex-col gap-2">
            Warning threshold (%)
            <Input
              className="w-32"
              type="number"
              min="0"
              max="100"
              required
              value={Number.isNaN(values.aiThreshold) ? "" : values.aiThreshold}
              onChange={(event) => setDraft({ ...draft, aiThreshold: event.target.valueAsNumber })}
            />
          </label>
        </div>
        <div className="grid gap-4 p-5 sm:p-6 lg:grid-cols-2">
          <div>
            <h2 className="section-title">Integrations</h2>
            <p className="description">Destination for session and alert events</p>
          </div>
          <label className="flex min-w-0 flex-col gap-2">
            Webhook URL
            <Input
              type="url"
              placeholder="https://example.com/webhook"
              value={values.webhookUrl}
              onChange={(event) => setDraft({ ...draft, webhookUrl: event.target.value })}
            />
          </label>
        </div>
        <div className="grid gap-4 p-5 sm:p-6 lg:grid-cols-2">
          <div>
            <h2 className="section-title">Device requirements</h2>
            <p className="description">Access requested from candidates before joining</p>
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
