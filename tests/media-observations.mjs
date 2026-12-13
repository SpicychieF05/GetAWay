import assert from "node:assert/strict";
import { test } from "node:test";
import { sustainedSignal } from "../src/lib/mediaObservations.ts";

test("short dips and missing samples do not count toward sustained observations", () => {
  const events = [];
  const update = sustainedSignal(seconds => events.push(seconds));
  for (const t of [0, 1000, 2000, 12000, 13000, 14000]) update(true, t);
  update(false, 15000);
  assert.deepEqual(events, []);
  for (let t = 16000; t <= 23000; t += 1000) update(true, t);
  update(false, 24000);
  assert.deepEqual(events, [undefined, 8]);
});
