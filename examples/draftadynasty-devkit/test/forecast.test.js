import assert from "node:assert/strict";
import test from "node:test";
import { inspectForecastPage } from "../src/index.js";

const cutoff = "2030-10-08T12:00:00Z";
const expiry = "2030-10-09T12:00:00Z";
const kickoff = "2030-10-09T08:00:00Z";
const origin = "draftadynasty_multisource_consensus";
const options = { scoring: "ppr", asOf: Date.parse(cutoff), period: { season: 2030, week: 6, phase: "regular" } };
function fixture() {
  return { schema: "draftadynasty.weekly-projections/v1", season: 2030, week: 6, query: { view: "upcoming" },
    scoring: { scoring: "ppr", mode: origin, tep: "none" }, decisionEligible: true, decisionScope: "verified_upcoming_games",
    boundaries: { combinedModelPromoted: true, projectionOrigin: origin }, returned: 1,
    source: { available: true, informationCutoff: cutoff, expiresAt: expiry, payloadSha256: "a".repeat(64) },
    rows: [{ playerId: "fixture-player", points: 0, kickoffDate: kickoff,
      gameJoin: { gameId: "000000001", status: "matched", gameState: "pre", completed: false, kickoffAt: kickoff } }] };
}

test("a matching same-week snapshot may be current; zero projected points is a value", () => {
  const result = inspectForecastPage(fixture(), { ...options, expectedPayloadSha256: "a".repeat(64) });
  assert.equal(result.status, "upcoming");
  assert.equal(result.receipt.informationCutoff, cutoff);
  const half = fixture();
  half.scoring.scoring = "half";
  assert.equal(inspectForecastPage(half, { ...options, scoring: "half" }).decisionEligible, true);
});

test("saved snapshots retain their week even when expired and never become decision eligible", () => {
  const page = fixture();
  Object.assign(page, { week: 4, displayOnly: true, decisionEligible: false, query: { view: "last-approved" } });
  page.scoring.mode = "last_approved_snapshot";
  const result = inspectForecastPage(page, { ...options, asOf: Date.parse(expiry) + 1 });
  assert.equal(result.status, "saved");
  assert.equal(result.decisionEligible, false);
  assert.equal(result.receipt.week, 4);
});

test("invalid period, scoring, artifact identity, source windows and game state all fail closed", () => {
  for (const edit of [
    p => { p.week--; }, p => { p.season--; }, p => { p.scoring.scoring = "half"; }, p => { p.scoring.tep = "1"; },
    p => { p.source.payloadSha256 = "missing"; }, p => { p.source.payloadSha256 = "b".repeat(64); },
    p => { p.source.informationCutoff = expiry; }, p => { p.source.expiresAt = cutoff; },
    p => { p.source.expiresAt = "2030-02-30T10:00:00Z"; }, p => { p.source.informationCutoff = "2030-10-08"; },
    p => { p.boundaries.combinedModelPromoted = false; }, p => { p.query.view = "current"; }, p => { p.displayOnly = true; },
    p => { p.rows[0].gameJoin.completed = true; }, p => { p.rows[0].gameJoin.gameState = "live"; },
    p => { p.rows[0].gameJoin.kickoffAt = expiry; }, p => { p.rows[0].points = null; },
    p => { p.rows[0].gameJoin.status = "conflict"; }, p => { p.rows = []; }, p => { p.returned = 2; }
  ]) {
    const page = fixture(); edit(page);
    assert.equal(inspectForecastPage(page, { ...options, expectedPayloadSha256: "a".repeat(64) }).decisionEligible, false, String(edit));
  }
  const at = iso => ({ ...options, asOf: Date.parse(iso) });
  assert.equal(inspectForecastPage(fixture(), at(kickoff)).reason, "unverified_player_or_game");
  assert.equal(inspectForecastPage(fixture(), at(expiry)).reason, "expired");
  assert.equal(inspectForecastPage(fixture(), { ...options, asOf: options.asOf - 1 }).reason, "invalid_source_window");
  assert.equal(inspectForecastPage({ error: { code: "projections_unavailable" } }, options).reason, "publisher_unavailable");
});
