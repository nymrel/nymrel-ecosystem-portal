# DraftADynasty NFL developer kit

Use the same NFL week on a fantasy board and its game pages, check whether a weekly forecast is still usable, and connect a referee assignment to its game and profile. The kit is plain JavaScript with no runtime dependencies. Node.js 22 and newer can run it directly from a checkout.

```sh
npm test
npm run example
```

The example joins a fictional referee bulletin and schedule offline. To read one page of the live PPR feed, run `npm run example:forecast`. It prints the source receipt when the feed is usable or a reason when it is unavailable. The examples never write to the API.

## Resolve the football week

```js
import { resolveNflPeriod } from "./src/index.js";

const clock = new Date("2026-12-08T10:00:00Z");
resolveNflPeriod(clock); // { season: 2026, phase: "regular", week: 14, source: "calendar" }

// Illustrative state from a provider whose data week has yet to roll.
resolveNflPeriod(clock, { season: "2026", season_type: "regular", week: 13 });
// { season: 2026, phase: "regular", week: 13, source: "provider" }
```

Week 1 opens at 08:00 UTC on the Tuesday after US Labor Day. Subsequent weeks open every seven days. The modern calendar uses 18 regular-season weeks followed by five postseason periods. January and February belong to the season that began the preceding September. The offseason keeps the completed season year until preseason opens on August 1. Outside the regular season, `week` is `null`. Use a verified historical schedule for seasons played under a different calendar.

The optional provider object uses the Sleeper NFL state field names. Only a matching regular season may supply the data week. An adjacent week is accepted within 24 hours on either side of the Tuesday transition. The resolver also accepts `leg` when `week` is absent. Pass the same resolved period to all surfaces in one render.

## Check a forecast page

Request `view=upcoming` for decision use and `view=last-approved` for retained display. The default API view covers the full week and can include games that have started. This kit supports the published PPR and half-PPR point feeds with no tight-end premium. [Public API description](https://draftadynasty.com/openapi.json)

```js
import { inspectForecastPage, resolveNflPeriod } from "./src/index.js";

const response = await fetch(
  "https://draftadynasty.com/api/weekly-projections?view=upcoming&scoring=half&limit=25"
);
if (!response.ok && response.status !== 503) throw new Error(`HTTP ${response.status}`);
const page = await response.json();
const asOf = Date.now();
const result = inspectForecastPage(page, {
  scoring: "half",
  period: resolveNflPeriod(asOf),
  asOf,
});
if (result.status === "upcoming") {
  console.log(result.receipt, page.rows.map(({ name, points }) => ({ name, points })));
}
```

| Status | Meaning |
| --- | --- |
| `upcoming` | This page matches the expected period and scoring. The source is available and within its original validity window. Every returned player has a finite projection and a matching future kickoff for a game marked pregame. |
| `saved` | The API identifies the response as display-only. The receipt gives the saved season, week, and timestamps even when it has expired. |
| `unavailable` | The returned `reason` identifies a missing or conflicting input, an expired board, a started game, an unusable page, or an explicit publisher outage. |

Use `asOf` as a Date or a timestamp in milliseconds. Recheck cached pages as time advances. A source expires at its exact `expiresAt` instant, and a row stops qualifying at kickoff. The classifier checks every row on the supplied page. Validate additional pages individually and pin the same artifact across them. An empty page may simply have no players matching the requested filter.

Supply `expectedPayloadSha256` when you have an independently trusted source receipt. It compares the source artifact identifier on the response with your expected identifier. A page is a filtered representation of the board, so rehashing its JSON would hash different bytes. Without an independent digest, the check verifies the identifier's format and relies on the serving origin.

## Validate a complete upcoming board

Use `inspectForecastBoard(pages, options)` when combining multiple pages. Supply all unfiltered upcoming pages in order, starting at page 1, with the same scoring and page limit (1–100). Read only from the canonical public API; do not assume URLs returned by arbitrary sources are trustworthy. Apply a bounded request/page budget and discard incomplete captures.

```js
import { inspectForecastBoard, resolveNflPeriod } from "./src/index.js";

// pages is the array of JSON responses from one bounded retrieval attempt.
const asOf = Date.now(); // evaluate after all pages have arrived
const board = inspectForecastBoard(pages, {
  scoring: "ppr",
  period: resolveNflPeriod(asOf),
  asOf,
});
if (board.decisionEligible) {
  console.log(board.total, board.snapshotId, board.receipt);
}
```

The validator checks the declared total, page order, unfiltered query, individual source receipt, publication snapshot ID and unique player IDs. Every row is evaluated at the same final clock; a kickoff or expiry that occurs during retrieval makes the collected board unavailable. No partial rows are returned on failure. A changed publication must be retrieved afresh, rather than mixed with previously captured pages. The validator checks the server's declared publication identity, not the completeness or accuracy of all NFL players or independent authenticity of the source. A trusted expected payload digest may be passed through as with the single-page validator.

## Link a referee bulletin

`linkRefereeAssignments(schedule, bulletin, profiles)` takes an independently identified schedule, a dated bulletin for the same season, phase and week, and existing referee profile identities. It returns one row per scheduled game. Supply normalized club codes in the same vocabulary in both inputs.

Exact ordered teams bind a bulletin row to a game. Missing assignments, reversed teams, duplicate games, and conflicting appearances keep the referee unresolved. An unambiguous published name can display while its profile identity is missing. Only a unique supplied identity produces a profile link. The schedule links pin the season, phase and week.

See the [runnable referee example](examples/referee-board.js) for the three input shapes and generated links. Its fictional IDs illustrate URL formats. For a real integration, use source-attributed assignments and actual game and profile IDs from the corresponding data source. [DraftADynasty football](https://draftadynasty.com/football)

## Contribute

Run `npm test` from the repository root. Include a synthetic fixture and expected result when reporting a rollover, schedule join, or freshness issue. The examples and source code are covered by the [MIT license](LICENSE). Third-party feeds and externally hosted datasets have their own terms.
