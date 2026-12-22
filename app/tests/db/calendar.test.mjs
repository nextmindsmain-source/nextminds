import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { expand, monthGrid } from "../../src/platform/calendar-utils.ts";

const ev = (extra) => ({ id: "e", title: "T", category: "meeting", starts_at: "2026-03-02T15:00:00.000Z", ends_at: "2026-03-02T16:00:00.000Z", ...extra });

describe("calendar expansion", () => {
  const from = new Date("2026-03-01T00:00:00");
  const to = new Date("2026-04-01T00:00:00");
  it("keeps a single event once", () => assert.equal(expand(ev({}), from, to).length, 1));
  it("leaves out events outside the range", () => assert.equal(expand(ev({}), new Date("2026-05-01"), new Date("2026-06-01")).length, 0));
  it("repeats weekly through the month", () => assert.equal(expand(ev({ recurrence: "weekly" }), from, to).length, 5));
  it("repeats daily until the end date", () => assert.equal(expand(ev({ recurrence: "daily", recurrence_until: "2026-03-05" }), from, to).length, 4));
  it("repeats monthly and yearly", () => {
    assert.equal(expand(ev({ recurrence: "monthly" }), new Date("2026-03-01"), new Date("2026-08-01")).length, 5);
    assert.equal(expand(ev({ recurrence: "yearly" }), new Date("2026-03-01"), new Date("2029-03-01")).length, 3);
  });
  it("ignores unreadable dates", () => assert.deepEqual(expand(ev({ starts_at: "nope" }), from, to), []));
  it("builds a six week month grid starting on a Sunday", () => {
    const g = monthGrid(new Date("2026-03-15"));
    assert.equal(g.length, 42);
    assert.equal(g[0].getDay(), 0);
  });
});
