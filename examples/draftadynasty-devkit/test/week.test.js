import assert from "node:assert/strict";
import test from "node:test";
import { resolveNflPeriod } from "../src/index.js";

const resolve = (iso, provider) => resolveNflPeriod(new Date(iso), provider);
const state = week => ({ season: "2026", season_type: "regular", week });

test("regular weeks start Tuesday at 08:00 UTC and persist across New Year", () => {
  assert.deepEqual(resolve("2026-09-08T07:59:59Z"), { season: 2026, phase: "preseason", week: null, source: "calendar" });
  assert.equal(resolve("2026-09-08T08:00:00Z").week, 1);
  assert.equal(resolve("2027-01-05T08:00:00Z").week, 18);
  assert.equal(resolve("2027-01-05T08:00:00Z").season, 2026);
  assert.equal(resolve("2027-01-12T08:00:00Z").phase, "postseason");
  assert.deepEqual(resolve("2027-02-16T08:00:00Z"), { season: 2026, phase: "offseason", week: null, source: "calendar" });
  assert.equal(resolve("2027-08-01T00:00:00Z").phase, "preseason");
  assert.equal(resolve("2027-09-14T07:59:59Z").week, 1);
  assert.equal(resolve("2027-09-14T08:00:00Z").week, 2);
});

test("both directions use the transition to the later week, inclusive at 24 hours", () => {
  assert.equal(resolve("2026-12-07T07:59:59Z", state(14)).week, 13);
  assert.equal(resolve("2026-12-07T08:00:00Z", state(14)).week, 14);
  assert.equal(resolve("2026-12-08T10:00:00Z", state(13)).week, 13);
  assert.equal(resolve("2026-12-09T08:00:00Z", state(13)).week, 13);
  assert.equal(resolve("2026-12-09T08:00:00.001Z", state(13)).week, 14);
});

test("provider can supply a leg but cannot advance phases, seasons or multiple weeks", () => {
  const now = "2026-12-08T10:00:00Z";
  assert.equal(resolve(now, { ...state(undefined), leg: 13 }).source, "provider");
  for (const input of [state("13"), state(12), { ...state(13), season: "2025" }, { ...state(13), season_type: "preseason" }]) {
    assert.equal(resolve(now, input).source, "calendar");
  }
  assert.throws(() => resolveNflPeriod(new Date(NaN)), TypeError);
});
