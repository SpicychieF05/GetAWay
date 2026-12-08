import { createServer } from "node:http";
import { chromium } from "playwright-core";
import { createRequire } from "node:module";
import { liveKitServer } from "../src/lib/livekit/server.ts";
import assert from "node:assert/strict";

// Run explicitly. Cloud mode consumes participant minutes. Use synthetic media only.
const roomName = "getaway-check-" + crypto.randomUUID();
let stage = "configuration";
async function check() {
  const { url, rooms, joinToken } = liveKitServer();
  const local = new URL(url).hostname === "127.0.0.1";
  if (!local && !process.argv.includes("--cloud")) throw new Error("Cloud test requires --cloud");
  stage = "authentication";
  await rooms.listRooms([roomName]);
  console.log("Room service authenticated");
  stage = "browser startup";
  const browser = await chromium.launch({
    channel: "chrome",
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      "--autoplay-policy=no-user-gesture-required",
    ],
  });
  const host = createServer((_req, res) => {
    res.setHeader("Content-Type", "text/html");
    res.end("<!doctype html><title>Media test</title>");
  });
  let created = false;
  try {
    await new Promise((resolve, reject) =>
      host.once("error", reject).listen(0, "127.0.0.1", resolve),
    );
    stage = "room creation";
    await rooms.createRoom({
      name: roomName,
      maxParticipants: 2,
      emptyTimeout: 60,
      departureTimeout: 30,
    });
    created = true;
    const clients = await Promise.all(
      ["host", "candidate"].map(async (identity) => {
        const page = await browser.newPage();
        await page.goto("http://127.0.0.1:" + host.address().port + "/");
        await page.addScriptTag({ path: createRequire(import.meta.url).resolve("livekit-client") });
        stage = "signaling";
        await page.evaluate(
          async ({ url, token }) => {
            const { Room, RoomEvent } = window.LivekitClient;
            const room = (window.checkRoom = new Room({
              dynacast: true,
              videoCaptureDefaults: { resolution: { width: 320, height: 180, frameRate: 12 } },
            }));
            room.on(RoomEvent.TrackSubscribed, (track) => {
              const el = track.attach();
              el.muted = true;
              document.body.append(el);
            });
            room.on(RoomEvent.DataReceived, (data, peer) => {
              window.received = new TextDecoder().decode(data) === peer.identity;
            });
            await room.connect(url, token, { maxRetries: 1 });
            await room.localParticipant.enableCameraAndMicrophone();
          },
          { url, token: await joinToken(roomName, identity) },
        );
        return page;
      }),
    );
    stage = "participant verification";
    assert.deepEqual((await rooms.listParticipants(roomName)).map((p) => p.identity).sort(), [
      "candidate",
      "host",
    ]);
    stage = "bidirectional media";
    await Promise.all(
      clients.map((page) =>
        page.waitForFunction(
          async () => {
            const peer = Array.from(window.checkRoom.remoteParticipants.values())[0];
            if (!peer) return false;
            const received = new Set();
            for (const publication of peer.trackPublications.values()) {
              const stats = await publication.track?.getRTCStatsReport();
              stats?.forEach((s) => {
                if (
                  s.type === "inbound-rtp" &&
                  s.bytesReceived > 0 &&
                  (s.kind === "video" ? s.framesDecoded >= 3 : s.totalSamplesReceived > 0)
                )
                  received.add(s.kind);
              });
            }
            return received.has("audio") && received.has("video");
          },
          undefined,
          { timeout: 20000 },
        ),
      ),
    );
    console.log("Both clients decoded remote video and received audio samples");
    stage = "data channel";
    await Promise.all(
      clients.map((page) =>
        page.evaluate(async () => {
          const me = window.checkRoom.localParticipant;
          await me.publishData(new TextEncoder().encode(me.identity), { reliable: true });
        }),
      ),
    );
    await Promise.all(
      clients.map((page) =>
        page.waitForFunction(() => window.received, undefined, { timeout: 8000 }),
      ),
    );
    console.log("Two-way data passed");
  } finally {
    try {
      host.close();
      await browser.close();
    } finally {
      if (created) {
        await rooms.deleteRoom(roomName);
        assert.equal((await rooms.listRooms([roomName])).length, 0);
        console.log("Temporary room removed");
      }
    }
  }
}
check().catch((error) => {
  // Never print raw SDK errors, which can contain access tokens.
  console.error("Failed during", stage, error.status || error.cause?.code || error.name);
  process.exitCode = 1;
});
