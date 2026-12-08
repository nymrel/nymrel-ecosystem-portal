import { clockTime } from "./clock.js";
import { inspectForecastPage } from "./forecast.js";

const digest = value => typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
const refuse = reason => ({ status: "unavailable", decisionEligible: false, reason });

/** Validate a complete unfiltered upcoming board at one final observation time. */
export function inspectForecastBoard(pages, { asOf = Date.now(), ...options } = {}) {
  const now = clockTime(asOf);
  if (!Array.isArray(pages) || pages.length === 0) return refuse("missing_pages");
  const first = pages[0];
  const checked = inspectForecastPage(first, { ...options, asOf: now });
  if (checked.status !== "upcoming") return refuse(checked.reason ?? "upcoming_view_required");
  const { total, snapshotId } = first;
  const limit = first.query?.limit;
  if (!digest(snapshotId) || !Number.isSafeInteger(total) || total < 1 ||
      !Number.isInteger(limit) || limit < 1 || limit > 100) return refuse("invalid_pagination");
  if (pages.length !== Math.ceil(total / limit) || pages.length > 100000) return refuse("incomplete_pages");

  const seen = new Set();
  const rows = [];
  for (const [i, page] of pages.entries()) {
    const result = inspectForecastPage(page, { ...options, asOf: now });
    if (result.status !== "upcoming") return refuse(result.reason ?? "upcoming_view_required");
    const receipt = result.receipt;
    if (page.snapshotId !== snapshotId || receipt.payloadSha256 !== checked.receipt.payloadSha256 ||
        receipt.informationCutoff !== checked.receipt.informationCutoff || receipt.expiresAt !== checked.receipt.expiresAt) {
      return refuse("snapshot_changed");
    }
    const query = page.query;
    if (page.readOnly !== true || query.page !== i + 1 || query.limit !== limit ||
        query.position !== "ALL" || query.q !== "" || query.scoring !== options.scoring || query.tep !== "none" ||
        page.total !== total || page.returned !== Math.min(limit, total - i * limit)) return refuse("invalid_pagination");
    for (const row of page.rows) {
      if (seen.has(row.playerId)) return refuse("duplicate_player");
      seen.add(row.playerId);
      rows.push(row);
    }
  }
  return { status: "upcoming", decisionEligible: true, receipt: checked.receipt,
    snapshotId, total, rows };
}
