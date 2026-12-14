import test from "node:test";
import assert from "node:assert/strict";
import { settle, available, minute, dailyLimit, deadline, hour } from "../src/lib/rooms.ts";

test("early end releases unused time and expired rooms stop accruing", () => {
  const usage = settle({ bucket: 1, count: 3 }, minute);
  usage.running.a = 16 * minute;
  usage.running.b = 31 * minute;
  const early = settle(usage, 3 * minute);
  assert.equal(early.usedMs, 4 * minute);
  assert.equal(available(early), dailyLimit - 45 * minute);
  delete early.running.a;
  assert.equal(available(early), dailyLimit - 32 * minute);
  const expired = settle(early, hour);
  assert.deepEqual(expired.running, {});
  assert.equal(expired.usedMs, 32 * minute);
  assert.equal(settle(expired, 2 * hour).usedMs, 32 * minute);
});
test("cross-midnight rooms split usage at UTC midnight", () => {
  const reset = 24 * hour;
  const usage = settle(undefined, reset - 5 * minute);
  usage.usedMs = dailyLimit - 6 * minute;
  usage.running.a = reset + 10 * minute;
  assert.equal(available(usage), minute);
  const tomorrow = settle(usage, reset + 2 * minute);
  assert.equal(tomorrow.usedMs, 2 * minute);
  assert.equal(available(tomorrow), dailyLimit - 10 * minute);
});
test("six full half-hour rooms exhaust the day and timers use the actual start", () => {
  let usage = settle(undefined, 0);
  for (let i = 0; i < 6; i++) {
    const end = deadline({ startedAt: usage.updatedAt, durationMinutes: 30 });
    usage.running.room = end;
    usage = settle(usage, end);
  }
  assert.equal(available(usage), 0);
  assert.equal(available(settle(usage, 24 * hour)), dailyLimit);
});
