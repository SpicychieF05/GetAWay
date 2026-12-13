import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { chromium } from "playwright-core";

const source = await readFile(new URL("../src/lib/mediaObservations.ts", import.meta.url), "utf8");
const browser = await chromium.launch({ channel: "chrome", args: ["--autoplay-policy=no-user-gesture-required"] });
try {
  const page = await browser.newPage();
  const moduleURL = "data:text/javascript;base64," + Buffer.from(stripTypeScriptTypes(source)).toString("base64");
  const result = await page.evaluate(async url => {
    const { observeMedia } = await import(url);
    const canvas = document.createElement("canvas");
    const paint = canvas.getContext("2d");
    const frames = setInterval(() => paint.fillRect(0, 0, 300, 150), 100);
    const video = canvas.captureStream(10).getVideoTracks()[0];
    const audio = new AudioContext();
    const dest = audio.createMediaStreamDestination();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    gain.gain.value = 0;
    oscillator.connect(gain).connect(dest);
    oscillator.start();
    const mic = dest.stream.getAudioTracks()[0];
    const observations = [];
    const checks = [video, mic].map(track => observeMedia(track,
      duration => observations.push([track.kind, duration ?? "start"]),
      () => observations.push([track.kind, "unavailable"])));
    await new Promise(resolve => setTimeout(resolve, 8300));
    paint.fillStyle = "white";
    gain.gain.value = 0.4;
    await new Promise(resolve => setTimeout(resolve, 2200));
    checks.forEach(stop => stop());
    const live = [video.readyState, mic.readyState];
    clearInterval(frames);
    video.stop(); mic.stop(); oscillator.stop(); await audio.close();
    return { observations, live };
  }, moduleURL);
  for (const kind of ["video", "audio"]) {
    const events = result.observations.filter(([type]) => type === kind);
    assert.equal(events.length, 2);
    assert.equal(events[0][1], "start");
    assert(events[1][1] >= 5);
  }
  assert.deepEqual(result.live, ["live", "live"]);
  console.log("PASS dark/bright video, quiet/audible microphone and capture continuity");
} finally { await browser.close(); }
