"use client";

import { useState } from "react";
import type { Room } from "livekit-client";
import { Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SpeakerProps {
  room: Room;
  devices: MediaDeviceInfo[];
}

// Play locally through the same output as incoming call audio. Never publish the tone.
async function playTone(id: string) {
  const audio = new Audio();
  const context = new AudioContext();
  const destination = context.createMediaStreamDestination();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  try {
    audio.srcObject = destination.stream;
    if (id) await audio.setSinkId(id);
    await context.resume();
    await audio.play();
    oscillator.connect(gain).connect(destination);
    oscillator.frequency.value = 523;
    const start = context.currentTime;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.09, start + 0.04);
    gain.gain.linearRampToValueAtTime(0, start + 0.65);
    oscillator.start(start);
    oscillator.stop(start + 0.7);
    await new Promise((resolve) => setTimeout(resolve, 900));
  } finally {
    audio.pause();
    audio.srcObject = null;
    destination.stream.getTracks().forEach((t) => t.stop());
    await context.close();
  }
}

export function Speaker({ room, devices }: SpeakerProps) {
  const [output, setOutput] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const choices = devices.filter(
    (d) => d.kind === "audiooutput" && d.deviceId && d.deviceId !== "default",
  );
  const supported = typeof HTMLMediaElement.prototype.setSinkId === "function";
  const missing = output && !choices.some((d) => d.deviceId === output);
  async function change(id: string) {
    setMessage("");
    setBusy(true);
    try {
      if (!(await room.switchActiveDevice("audiooutput", id))) throw new Error();
      setOutput(id);
    } catch {
      setMessage(
        "Could not switch speakers. Check your browser permissions and system sound settings.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function test() {
    setBusy(true);
    setMessage("Playing a short tone…");
    try {
      await room.startAudio();
      await playTone(output);
      setMessage("If you didn’t hear the tone, check your speaker selection and system volume.");
    } catch {
      setMessage("Playback failed. Check the output device and browser sound permissions.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-end gap-2">
        <label className="grid min-w-0 flex-[1_1_14rem] gap-2 text-sm">
          <span className="flex items-center gap-2">
            <Volume2 size={16} />
            Speaker output
          </span>
          <select
            disabled={busy || !supported}
            value={output}
            onChange={(e) => change(e.target.value)}
            className="h-11 w-full min-w-0 truncate rounded-xl border bg-[#17191d] px-3 text-white"
          >
            <option value="">
              {devices.find((d) => d.kind === "audiooutput" && d.deviceId === "default")?.label ||
                "System default"}
            </option>
            {missing && (
              <option value={output} disabled>
                Disconnected speaker
              </option>
            )}
            {choices.map((d, i) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.label || "Speaker " + (i + 1)}
              </option>
            ))}
          </select>
        </label>
        <Button className="h-11" variant="outline" disabled={busy || !!missing} onClick={test}>
          Test speaker
        </Button>
      </div>
      {!supported && (
        <p className="description">Choose your speaker in your system sound settings.</p>
      )}
      <p className="text-xs text-muted-foreground" role="status">
        {missing ? "Choose a connected speaker." : message}
      </p>
    </div>
  );
}
