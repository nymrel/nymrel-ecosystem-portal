import { inspectForecastBoard } from '../../examples/draftadynasty-devkit/src/board.js';

export const FORECAST_SCENARIOS = Object.freeze([
  { id: 'complete', label: 'Complete upcoming board', explanation: 'All pages share a publication identity and every game is still upcoming.' },
  { id: 'missing', label: 'A missing page', explanation: 'The publisher declares three rows but only two pages arrived.' },
  { id: 'changed', label: 'Publication changed mid-read', explanation: 'The second page reports a different publication snapshot.' },
  { id: 'kickoff', label: 'Kickoff passed during retrieval', explanation: 'The final evaluation clock reaches kickoff exactly.' },
  { id: 'expired', label: 'Source validity expired', explanation: 'The final clock reaches the published expiry exactly.' },
  { id: 'unavailable', label: 'Publisher unavailable', explanation: 'A later page explicitly reports that projections are unavailable.' },
].map(Object.freeze));

const cutoff = '2030-10-08T12:00:00Z';
const expiry = '2030-10-09T12:00:00Z';
const kickoff = '2030-10-09T08:00:00Z';
const origin = 'draftadynasty_multisource_consensus';

function syntheticPages() {
  return [1, 2, 3].map((n) => ({
    schema: 'draftadynasty.weekly-projections/v1',
    readOnly: true,
    season: 2030,
    week: 6,
    query: { view: 'upcoming', page: n, limit: 1, scoring: 'ppr', tep: 'none', position: 'ALL', q: '' },
    scoring: { scoring: 'ppr', mode: origin, tep: 'none' },
    decisionEligible: true,
    decisionScope: 'verified_upcoming_games',
    boundaries: { combinedModelPromoted: true, projectionOrigin: origin },
    total: 3,
    returned: 1,
    source: { available: true, informationCutoff: cutoff, expiresAt: expiry, payloadSha256: 'a'.repeat(64) },
    snapshotId: 'b'.repeat(64),
    rows: [{ playerId: 'synthetic-' + n, points: n - 1, kickoffDate: kickoff,
      gameJoin: { gameId: '000000001', status: 'matched', gameState: 'pre', completed: false, kickoffAt: kickoff } }],
  }));
}

// The browser calls the original devkit, not a second validation algorithm.
// Every run has fresh synthetic inputs and a fixed clock; no provider is queried.
export function runForecastScenario(id) {
  if (!FORECAST_SCENARIOS.some((scenario) => scenario.id === id)) {
    throw new RangeError('Unknown forecast scenario');
  }
  const pages = syntheticPages();
  let asOf = Date.parse(cutoff);
  if (id === 'missing') pages.pop();
  if (id === 'changed') pages[1].snapshotId = 'c'.repeat(64);
  if (id === 'kickoff') asOf = Date.parse(kickoff);
  if (id === 'expired') asOf = Date.parse(expiry);
  if (id === 'unavailable') pages[2] = { error: { code: 'projections_unavailable' } };
  const options = { scoring: 'ppr', period: { season: 2030, week: 6, phase: 'regular' }, asOf };
  const result = inspectForecastBoard(pages, options);
  return { input: { pages, options }, result };
}
