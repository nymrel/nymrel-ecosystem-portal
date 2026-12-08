import assert from "node:assert/strict";
import test from "node:test";
import { inspectForecastBoard } from "../src/board.js";

const cutoff = "2030-10-08T12:00:00Z";
const expiry = "2030-10-09T12:00:00Z";
const kickoff = "2030-10-09T08:00:00Z";
const origin = "draftadynasty_multisource_consensus";
const options = { scoring: "ppr", asOf: Date.parse(cutoff), period: { season: 2030, week: 6, phase: "regular" } };
function fixture() {
  return [1, 2, 3].map(n => ({ schema: "draftadynasty.weekly-projections/v1", readOnly: true, season: 2030, week: 6,
    query: { view: "upcoming", page: n, limit: 1, scoring: "ppr", tep: "none", position: "ALL", q: "" },
    scoring: { scoring: "ppr", mode: origin, tep: "none" }, decisionEligible: true, decisionScope: "verified_upcoming_games",
    boundaries: { combinedModelPromoted: true, projectionOrigin: origin }, total: 3, returned: 1,
    source: { available: true, informationCutoff: cutoff, expiresAt: expiry, payloadSha256: "a".repeat(64) }, snapshotId: "b".repeat(64),
    rows: [{ playerId: `fixture-${n}`, points: n - 1, kickoffDate: kickoff,
      gameJoin: { gameId: "000000001", status: "matched", gameState: "pre", completed: false, kickoffAt: kickoff } }] }));
}

test("returns complete ordered rows, including a real zero, without mutating input", () => {
  const pages = fixture(); const before = JSON.stringify(pages);
  const result = inspectForecastBoard(pages, options);
  assert.equal(result.decisionEligible, true);
  assert.equal(result.snapshotId, "b".repeat(64));
  assert.deepEqual(result.rows.map(r => r.points), [0, 1, 2]);
  assert.equal(JSON.stringify(pages), before);
});
test("rejects incomplete, reordered, filtered and inconsistent pages", () => {
  for (const edit of [p => p.pop(), p => p.reverse(), p => {p[1].query.q = "test";}, p => {p[1].query.position = "QB";},
    p => {p[1].total = 4;}, p => {p[1].query.limit = 2;}, p => {p[1].query.page = 1;}, p => {p[1].readOnly = false;},
    p => {p[0].snapshotId = "bad";}, p => {p[1].query.scoring = "half";}]) {
    const pages = fixture(); edit(pages);
    const result = inspectForecastBoard(pages, options);
    assert.equal(result.decisionEligible, false, String(edit));
    assert.equal(result.rows, undefined);
  }
});
test("rejects source or snapshot drift even with the same week and scoring", () => {
  for (const edit of [p => {p[1].snapshotId = "c".repeat(64);}, p => {p[1].source.payloadSha256 = "d".repeat(64);},
    p => {p[1].source.expiresAt = "2030-10-09T11:00:00Z";}]) {
    const pages = fixture(); edit(pages);
    assert.equal(inspectForecastBoard(pages, options).reason, "snapshot_changed");
  }
});
test("rejects duplicate players even when totals and snapshot IDs match", () => {
  const pages = fixture(); pages[1].rows[0].playerId = pages[0].rows[0].playerId;
  assert.equal(inspectForecastBoard(pages, options).reason, "duplicate_player");
});
test("checks all pages against the same final clock; no partial rows escape", () => {
  assert.equal(inspectForecastBoard(fixture(), { ...options, asOf: Date.parse(kickoff) }).reason, "unverified_player_or_game");
  assert.equal(inspectForecastBoard(fixture(), { ...options, asOf: Date.parse(expiry) }).reason, "expired");
  const pages = fixture(); pages[2] = { error: { code: "projections_unavailable" } };
  assert.equal(inspectForecastBoard(pages, options).reason, "publisher_unavailable");
});
test("accepts a final partial page without treating it as a missing page", () => {
  const pages = fixture(); pages[0].query.limit = 2; pages[0].rows.push(pages[1].rows[0]); pages[0].returned = 2;
  pages[2].query.page = 2; pages[2].query.limit = 2;
  assert.equal(inspectForecastBoard([pages[0], pages[2]], options).total, 3);
});
