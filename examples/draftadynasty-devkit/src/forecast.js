import { clockTime, timestamp } from "./clock.js";

const SCHEMA = "draftadynasty.weekly-projections/v1";
const CONSENSUS = "draftadynasty_multisource_consensus";
const hash = value => typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
const validWeek = value => Number.isInteger(value) && value >= 1 && value <= 18;
const unavailable = reason => ({ status: "unavailable", decisionEligible: false, reason });

function isUpcomingRow(row, now) {
  const game = row?.gameJoin;
  const kickoff = timestamp(row?.kickoffDate);
  return typeof row?.playerId === "string" && row.playerId.length > 0 && Number.isFinite(row.points)
    && game?.status === "matched" && game.gameState === "pre" && game.completed === false
    && typeof game.gameId === "string" && /^\d{9}$/.test(game.gameId)
    && kickoff === timestamp(game.kickoffAt) && kickoff > now;
}

/** Classify one JSON response page. An optional trusted digest pins a capture. */
export function inspectForecastPage(page, { period, scoring, asOf = Date.now(), expectedPayloadSha256 } = {}) {
  const now = clockTime(asOf);
  if (scoring !== "ppr" && scoring !== "half") throw new TypeError("scoring must be ppr or half");
  if (expectedPayloadSha256 !== undefined && !hash(expectedPayloadSha256)) throw new TypeError("expectedPayloadSha256 must be a SHA-256 hex digest");
  if (page?.error?.code === "projections_unavailable") return unavailable("publisher_unavailable");
  if (page?.schema !== SCHEMA || page.source?.available !== true) return unavailable("missing_board");
  if (!Number.isInteger(page.season) || page.season < 1000 || page.season > 9999 || !validWeek(page.week)) return unavailable("invalid_period");
  if (page.scoring?.scoring !== scoring || page.scoring.tep !== "none") return unavailable("scoring_mismatch");
  const { informationCutoff, expiresAt, payloadSha256 } = page.source;
  const cutoff = timestamp(informationCutoff);
  const expiry = timestamp(expiresAt);
  if (!Number.isFinite(cutoff) || !Number.isFinite(expiry) || cutoff > now || cutoff >= expiry) return unavailable("invalid_source_window");
  if (!hash(payloadSha256) || (expectedPayloadSha256 !== undefined && expectedPayloadSha256 !== payloadSha256)) return unavailable("invalid_source_hash");

  const receipt = { season: page.season, week: page.week, scoring, informationCutoff, expiresAt, payloadSha256 };
  if (page.query?.view === "last-approved" && page.displayOnly === true && page.decisionEligible === false
      && page.scoring.mode === "last_approved_snapshot") {
    return { status: "saved", decisionEligible: false, receipt };
  }
  if (page.query?.view !== "upcoming" || page.displayOnly === true || page.decisionEligible !== true
      || page.decisionScope !== "verified_upcoming_games" || page.scoring.mode !== CONSENSUS
      || page.boundaries?.projectionOrigin !== CONSENSUS || page.boundaries?.combinedModelPromoted !== true) return unavailable("upcoming_view_required");
  if (period?.phase !== "regular" || period.season !== page.season || period.week !== page.week) return unavailable("period_mismatch");
  if (expiry <= now) return unavailable("expired");
  if (!Array.isArray(page.rows) || !page.rows.length || page.returned !== page.rows.length) return unavailable("no_verified_rows");
  if (!page.rows.every(row => isUpcomingRow(row, now))) return unavailable("unverified_player_or_game");
  return { status: "upcoming", decisionEligible: true, receipt };
}
