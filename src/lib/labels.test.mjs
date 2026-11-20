// Run: node --test src/lib/labels.test.mjs
import test from "node:test";
import assert from "node:assert/strict";

// Guards the Bangkok-day rule: 17:30 UTC on the 17th is already the 18th in Thailand.
const todayBkk = (d) => d.toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" });
test("Bangkok date rolls over at 17:00 UTC", () => {
  assert.equal(todayBkk(new Date("2026-11-17T16:59:00Z")), "2026-11-17");
  assert.equal(todayBkk(new Date("2026-11-17T17:30:00Z")), "2026-11-18");
});
