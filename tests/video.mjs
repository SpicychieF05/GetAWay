import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8181";
const app = initializeApp({ projectId: "demo-getaway" }),
  auth = getAuth(app),
  db = getFirestore(app);
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: [
      "--use-fake-device-for-media-stream=device-count=3,fps=10",
      "--use-fake-ui-for-media-stream",
      "--autoplay-policy=no-user-gesture-required",
    ],
  });
  const base = "http://127.0.0.1:" + (process.env.GETAWAY_VIDEO_TEST_PORT || "3232"),
    btn = (p, name) => p.getByRole("button", { name, exact: true }),
    see = (p, text) => p.getByText(text, { exact: true }).first().waitFor(),
    pages = [];
  try {
    async function login(role) {
      const p = await browser.newPage({
        viewport: { width: role === "candidate" ? 390 : 1360, height: 1300 },
      });
      pages.push(p);
      p.setDefaultTimeout(30000);
      await p.addInitScript(() => {
        // Never capture a real desktop in automated checks.
        Object.defineProperty(navigator.mediaDevices, "getDisplayMedia", {
          value: async () => {
            const canvas = document.createElement("canvas");
            canvas.width = 640;
            canvas.height = 360;
            const ctx = canvas.getContext("2d");
            const timer = setInterval(() => {
              ctx.fillStyle = "teal";
              ctx.fillRect(0, 0, 640, 360);
              ctx.fillStyle = "white";
              ctx.fillText(String(Date.now()), 100, 80);
            }, 100);
            const stream = canvas.captureStream(10);
            stream.getVideoTracks()[0].addEventListener("ended", () => clearInterval(timer));
            return stream;
          },
        });
      });
      const email = crypto.randomUUID() + "@example.test",
        password = crypto.randomUUID();
      const { uid } = await auth.createUser({ email, password, emailVerified: true });
      await db.doc("profiles/" + uid).set({
        role,
        name: role === "candidate" ? "Asha" : "Chris",
        company: role === "candidate" ? "" : "Acme",
      });
      await p.goto(new URL("/login", base).href);
      await p.getByLabel("Email address").fill(email);
      await p.getByLabel("Password").fill(password);
      await btn(p, "Sign in").click();
      await see(p, role === "candidate" ? "Welcome, Asha" : "Interview overview");
      return p;
    }
    const media = async (p, n) =>
      p.waitForFunction(
        (n) =>
          Array.from(document.querySelectorAll("video")).filter(
            (v) => v.videoWidth > 0 && v.currentTime > 0,
          ).length >= n &&
          Array.from(document.querySelectorAll("audio")).filter(
            (a) => a.srcObject?.active && a.currentTime > 0,
          ).length >=
            n - 1,
        n,
        { timeout: 25000 },
      );
    const join = async (p) => {
      await btn(p, "Check devices").click();
      await btn(p, "Join video").waitFor();
      await p.waitForFunction(() =>
        [...document.querySelectorAll("select")].every(
          (s) => s.options.length > 0 && s.options[0].text !== "Browser default",
        ),
      );
      await btn(p, "Join video").click();
      await p
        .getByText(/Connected ·/)
        .first()
        .waitFor();
    };
    const host = await login("recruiter");
    const guest = await browser.newPage({ viewport: { width: 390, height: 840 } });
    pages.push(guest);
    guest.setDefaultTimeout(40000);
    await host.goto(base + "/recruiter/initialize");
    const access = host.getByRole("switch", { name: "Require a candidate account" });
    await access.waitFor();
    assert(await access.isChecked());
    await host.getByLabel("Interview title").fill("Guest interview");
    assert(await host.getByRole("radio", { name: "15", exact: true }).isChecked());
    await host.getByText("25", { exact: true }).click();
    const creating = host.waitForRequest(
      (req) => req.url() === base + "/api/rooms" && req.postDataJSON()?.action === "create",
    );
    await btn(host, "Create room").click();
    const createRequest = await creating;
    const hostAction = async (data) =>
      host.request.post(base + "/api/rooms", {
        headers: { authorization: await createRequest.headerValue("authorization") },
        data,
      });

    await btn(host, "Cancel room").waitFor();
    await btn(host, "Lock room").click();
    const pin = await host
      .getByText(/^[A-Z0-9]{6}$/)
      .first()
      .innerText();
    assert.match(pin, /^[A-Z0-9]{6}$/);
    await btn(host, "Invite candidate").click();
    const guestLink = await host.getByLabel("Single-use link").inputValue();
    const url = new URL(guestLink);
    const details = {
      id: url.pathname.split("/").pop(),
      token: url.hash.slice(1),
      name: "Guest Test",
      action: "guestJoin",
    };
    const endpoint = base + "/api/rooms";
    for (const durationMinutes of [10, 20, 30]) {
      assert.ok(
        (
          await hostAction({
            ...createRequest.postDataJSON(),
            title: "Extra " + durationMinutes,
            durationMinutes,
          })
        ).ok(),
      );
    }
    assert.equal(
      (await hostAction({ ...createRequest.postDataJSON(), durationMinutes: 60 })).status(),
      400,
    );
    const beforeList = await (await hostAction({ action: "list" })).json();
    assert.equal(beforeList.usage.usedMs, 0);
    assert.equal(beforeList.rooms.find((r) => r.id === details.id).durationMinutes, 25);
    const redeem = () => guest.request.post(endpoint, { data: details });
    assert.equal((await redeem()).status(), 403);
    await guest.goto(guestLink);
    await btn(guest, "Sign in or create an account").waitFor();
    assert.equal(await btn(guest, "Join as guest").count(), 0);
    await access.click();
    await host.getByText(/Candidates can join with a name/).waitFor();
    await guest.reload();
    assert.equal((await redeem()).status(), 409);
    await guest.locator("[name=pin]").fill(pin);
    await guest.getByLabel("Your name").fill(details.name);
    await btn(guest, "Join as guest").click();
    await see(guest, "You’re in the waiting room");
    assert.equal((await redeem()).status(), 410);
    await guest.reload();
    await see(guest, "You’re in the waiting room");
    assert.equal(await btn(guest, "Join video").count(), 0);
    await btn(host, "Start interview").click();
    await btn(host, "Admit").click();
    await see(guest, "You’ve been admitted");
    await join(host);
    await join(guest);
    await Promise.all([media(host, 2), media(guest, 2)]);
    host.once("dialog", (d) => d.accept());
    await btn(host, "End session").click();
    await see(guest, "Thank you for joining!");
    assert.equal(await guest.getByText("Go to dashboard").count(), 0);
    await host.getByRole("cell", { name: details.name }).waitFor();
    console.log(
      "PASS required account enforcement, one-use guest join, reload, admission and media",
    );
    const afterList = await (await hostAction({ action: "list" })).json();
    const ended = afterList.rooms.find((r) => r.id === details.id);
    assert.ok(afterList.usage.usedMs > 0);
    assert.equal(afterList.usage.usedMs, ended.endedAt - ended.startedAt);
    assert.deepEqual(afterList.usage.running, {});
    console.log("PASS fourth room, selected duration and exact early-end accounting");
    await guest.close();
    pages.pop();
    await host.goto(base + "/recruiter/overview");

    await host.getByText("Daily interview time").waitFor();
    await see(host, "Your first interview, step by step");
    assert.equal(await host.getByText("Guest interview", { exact: true }).count(), 0);
    const faq = btn(host, "Can I join before my candidate arrives?");
    await faq.hover();
    assert.equal(await faq.getAttribute("aria-expanded"), "true");
    await host.mouse.move(0, 0);
    await faq.focus();
    await host.keyboard.press("Enter");
    assert.equal(await faq.getAttribute("aria-expanded"), "true");
    const candidate = await login("candidate");
    await host.getByText("New interview", { exact: true }).last().click();
    await host.getByLabel("Interview title").fill("Frontend engineer");
    await btn(host, "Schedule for later").click();
    const dt = new Date(Date.now() + 3600000);
    await host
      .locator("[name=date]")
      .fill(new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16));
    await host.getByLabel(/Allow up to/).check();
    await btn(host, "Schedule interview").click();
    // Load the full interview document before the call. Next dev compiles it
    // separately from the client-side navigation on first access.
    await btn(host, "Skip note and start early").waitFor();
    await host.reload();
    await btn(host, "Skip note and start early").click();
    const assertInterviewerControls = async (p) => {
      assert(
        await p.evaluate(() =>
          document.dispatchEvent(new MouseEvent("contextmenu", { cancelable: true })),
        ),
      );
      await p.keyboard.press("PrintScreen");
      assert.equal(await p.locator("body > dialog[open]").count(), 0);
    };
    await btn(host, "Join video").click();
    await btn(host, "People").waitFor();
    await assertInterviewerControls(host);
    assert.equal(await host.locator("video").count(), 0);
    await btn(host, "Unmute").click();
    await btn(host, "Camera on").click();
    await media(host, 1);
    console.log(
      "PASS host joined solo without preview, enabled devices later and retained browser controls",
    );
    await btn(host, "People").click();
    await btn(host, "Invite candidate").click();
    const invite = await host.getByLabel("Single-use link").inputValue();
    assert(invite.includes("#"));
    await candidate.goto(invite);
    await btn(candidate, "Accept invitation").click();
    await see(candidate, "You’re in the waiting room");
    await see(host, "Asha");
    assert(await btn(host, "Admit").isEnabled());
    assert.equal(await btn(candidate, "Join video").count(), 0);
    const panel = await login("recruiter");
    await btn(host, "Invite interviewer").click();
    await see(host, "Interviewer invitation · Single use");
    await panel.goto(await host.getByLabel("Single-use link").inputValue());
    await btn(panel, "Accept invitation").click();
    await see(panel, "You’ve joined the panel");

    const roomRef = db.doc("rooms/" + host.url().split("/").pop());
    const before = (await roomRef.get()).data();
    await btn(host, "Admit").click();
    await see(candidate, "You’ve been admitted");
    const after = (await roomRef.get()).data();
    assert.equal(after.mediaId, before.mediaId, "Admission must preserve the host call");
    console.log("Host video after admission", await host.locator(".live-gallery").count());

    assert.equal(await host.locator(".live-gallery").count(), 1);
    await btn(host, "Close settings").click();
    await btn(host, "People").waitFor();

    assert(!candidate.url().includes("#"));

    await candidate.getByLabel("Camera", { exact: true }).uncheck();
    assert(await btn(candidate, "Join video").isDisabled());
    await candidate.getByLabel("Camera", { exact: true }).check();
    for (const page of [candidate, panel]) await join(page);
    await Promise.all(pages.map((p) => media(p, 3)));
    await assertInterviewerControls(panel);
    console.log("Three participants received live audio and video");
    for (const p of [host, candidate]) {
      await btn(p, "Settings").click();
      if (p === host) {
        const output = p.getByRole("combobox", { name: "Speaker output" });
        if ((await output.locator("option").count()) > 1) {
          await output.selectOption({ index: 1 });
          await p.waitForFunction(() =>
            [...document.querySelectorAll("audio")].every((a) => a.sinkId),
          );
          await output.selectOption({ index: 0 });
          await p.waitForFunction(() =>
            [...document.querySelectorAll("audio")].every((a) => !a.sinkId),
          );
        }
        await btn(host, "Test speaker").click();
        await host.getByText(/If you didn/).waitFor();
      }
      for (const label of ["Camera input", "Microphone input"]) {
        const input = p.getByRole("combobox", { name: label });
        const choices = await input.locator("option").allTextContents();
        assert(choices.length > 1, choices.join(", "));
        const index = choices.length - 1;
        await input.selectOption({ index });
        await p.waitForFunction(
          (label) =>
            [...document.querySelectorAll("select")].some(
              (s) =>
                s.parentElement.innerText.includes(label) &&
                s.selectedIndex === s.options.length - 1 &&
                !s.disabled,
            ),
          label,
          { timeout: 10000 },
        );
      }
      await btn(p, "Close settings").click();
      const quick = p.getByRole("combobox", { name: "Switch camera" });
      const cameras = await quick.locator("option:not([disabled])").allTextContents();
      assert.ok(cameras.length >= 2);
      await quick.selectOption({ label: cameras[0] });
      await p.waitForFunction(
        (label) =>
          [...document.querySelectorAll("video")].some(
            (v) => v.srcObject?.getVideoTracks()[0]?.label === label,
          ),
        cameras[0],
      );
      await media(p, 3);
    }
    console.log("Named camera and microphone switching passed");
    for (const p of [host, candidate]) {
      assert(
        await p
          .locator("video")
          .evaluateAll((videos) =>
            videos.every((video) => getComputedStyle(video).objectFit === "contain"),
          ),
      );
      assert(
        await p
          .locator(".live-gallery")
          .evaluate((el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight),
      );
    }
    await btn(host, "Pin Asha camera").click();
    await btn(host, "Unpin Asha camera").waitFor();
    await btn(host, "Pin your camera").click();
    await btn(host, "Unpin your camera").click();
    await btn(host, "Mute Asha").click();
    await btn(candidate, "Unmute").click();
    assert(
      await candidate.evaluate(
        () => !document.dispatchEvent(new MouseEvent("contextmenu", { cancelable: true })),
      ),
    );
    await candidate.keyboard.press("PrintScreen");
    await candidate.locator("body > dialog[open]").waitFor();
    await candidate.locator("body > dialog[open]").waitFor({ state: "hidden" });
    console.log("PASS pin, remote mute, context menu and privacy cover");
    await btn(candidate, "Mute").click();
    await btn(candidate, "Unmute").click();
    await btn(candidate, "Camera off").click();
    await btn(candidate, "Camera on").click();
    await btn(host, "Share screen").click();
    await btn(host, "Settings").click();
    await btn(host, "Request monitoring").click();
    await btn(candidate, "Decline").click();
    await btn(host, "Request monitoring").click();
    await btn(candidate, "Allow monitoring").click();
    await host.getByText("Monitoring active", { exact: true }).waitFor();
    await candidate.evaluate(() => document.dispatchEvent(new Event("paste")));
    await host.getByRole("list", { name: "Recent browser events" }).getByText(/Paste/).waitFor();
    assert.equal(await btn(candidate, "Pause monitoring").count(), 0);
    await btn(candidate, "Activity sharing on").click();
    await btn(candidate, "Stop sharing activity").click();
    await see(host, "Monitoring off");
    console.log("PASS optional monitoring, decline, consent and withdrawal");
    await btn(host, "Close settings").click();
    await btn(candidate, "Activity sharing on").waitFor({ state: "hidden" });
    await btn(host, "Stop sharing").waitFor();
    await candidate.waitForFunction(
      () =>
        document.querySelectorAll("video").length === 4 &&
        document.querySelector("video").videoWidth > 0,
    );
    await btn(host, "Pin your screen").click();
    await btn(host, "Unpin your screen").click();
    await btn(host, "Stop sharing").click();
    await btn(panel, "Leave video").click();
    await host.getByText(/2\/6/).first().waitFor();
    await join(panel);
    console.log("Panel rejoined");
    await media(panel, 3);
    await btn(host, "Settings").click();
    await btn(host, "Move to waiting room").last().click();
    await see(panel, "You’re in the waiting room");
    await btn(host, "Readmit interviewer").click();
    await see(panel, "You’ve joined the panel");
    await btn(host, "Move to waiting room").first().click();
    await see(candidate, "You’re in the waiting room");
    await btn(host, "Admit").click();
    await see(candidate, "You’ve been admitted");
    console.log("PASS candidate and panel hold/readmission");
    await btn(host, "Remove").click();
    await see(panel, "You have left this room.");
    await btn(host, "Check devices").waitFor();
    await btn(candidate, "Check devices").waitFor();
    await host.getByLabel("Screen sharing").check();
    await btn(host, "Save requirements").click();
    await btn(candidate, "Enter fullscreen to continue").waitFor();
    await join(host);
    await btn(candidate, "Check devices").click();
    await btn(candidate, "Enter fullscreen to continue").click();
    await btn(candidate, "Share screen and join").click();
    console.log("Screen sharing rejoin");
    await media(candidate, 2);
    await host.waitForFunction(
      () =>
        document.querySelectorAll("video").length === 3 &&
        document.querySelector("video").videoWidth > 0,
    );
    await btn(candidate, "Stop sharing").click();
    await candidate.getByText(/The host requires screen sharing/).waitFor();
    host.once("dialog", (d) => d.accept());
    await btn(host, "End session").click();
    await see(candidate, "Room ended");
    await see(candidate, "Thank you for joining!");
    assert.equal(
      await candidate.getByRole("link", { name: "Go to dashboard" }).getAttribute("href"),
      "/candidate",
    );
    await see(host, "Room ended");
    await host.getByRole("cell", { name: "Asha" }).waitFor();
    assert.equal(await candidate.locator("table").count(), 0);
    assert.deepEqual((await host.locator("dl dd").allTextContents()).slice(1), ["2", "1"]);
    await host.locator(".recharts-line-curve").first().waitFor();
    await btn(host, "Request room report").click();
    await see(host, "Coming soon");
    await host.getByRole("link", { name: "Dashboard" }).click();
    await see(host, "Frequently asked questions");
    assert.equal(await host.getByText("Ended", { exact: true }).count(), 0);
    assert.equal(await candidate.locator("video").count(), 0);
    await host.goto(base + "/recruiter/sessions");
    await see(host, "Ended");
    host.once("dialog", (d) => d.accept());
    await host
      .getByRole("listitem")
      .filter({ hasText: "Extra 10" })
      .getByText("End room", { exact: true })
      .click();
    await see(host, "Room ended.");
    await host.goto(base + "/recruiter/initialize");
    await host.getByLabel("Interview title").fill("Cancel this");
    await btn(host, "Create room").click();
    host.once("dialog", (d) => d.accept());
    await btn(host, "Cancel room").click();
    await see(host, "Never started");
    console.log("PASS sessions end and lobby cancellation");
    console.log("PASS controls, screen sharing, rejoin, panel removal and session cleanup");
  } catch (e) {
    console.error(e.name, e.message.slice(0, 350), e.stack.split("\n").at(-1));
    for (const p of pages)
      console.log(
        (
          await p
            .locator("body")
            .innerText({ timeout: 2000 })
            .catch(() => "")
        ).slice(0, 720),
      );
    process.exitCode = 1;
  } finally {
    await browser.close();
    await db.terminate();
    await deleteApp(app);
  }
})();
