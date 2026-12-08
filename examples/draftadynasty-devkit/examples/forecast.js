import { inspectForecastPage, resolveNflPeriod } from "../src/index.js";

// A reader can supply the league provider state to resolveNflPeriod during rollover.
const url = new URL("https://draftadynasty.com/api/weekly-projections");
url.search = new URLSearchParams({ view: "upcoming", scoring: "ppr", limit: 1 });
const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
if (!response.ok && response.status !== 503) throw new Error(`Forecast API returned HTTP ${response.status}`);
const page = await response.json();
const asOf = Date.now();
const result = inspectForecastPage(page, { period: resolveNflPeriod(asOf), scoring: "ppr", asOf });
console.log(JSON.stringify(result, null, 2));
