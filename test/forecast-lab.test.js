import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FORECAST_SCENARIOS, runForecastScenario } from '../src/data/forecast-lab.js';
import { inspectForecastBoard } from '../examples/draftadynasty-devkit/src/board.js';

test('the browser lab exposes unique scenarios and calls the canonical validator', () => {
  const expected = new Map([
    ['complete', null], ['missing', 'incomplete_pages'], ['changed', 'snapshot_changed'],
    ['kickoff', 'unverified_player_or_game'], ['expired', 'expired'], ['unavailable', 'publisher_unavailable'],
  ]);
  assert.deepEqual(FORECAST_SCENARIOS.map((scenario) => scenario.id), [...expected.keys()]);
  for (const { id } of FORECAST_SCENARIOS) {
    const { input, result } = runForecastScenario(id);
    assert.deepEqual(result, inspectForecastBoard(input.pages, input.options));
    assert.deepEqual(runForecastScenario(id), { input, result });
    const reason = expected.get(id);
    assert.equal(result.decisionEligible, reason === null);
    if (reason === null) {
      assert.deepEqual(result.rows.map((row) => row.points), [0, 1, 2]);
      assert.equal(result.total, 3);
    } else {
      assert.equal(result.reason, reason);
      assert.equal(Object.hasOwn(result, 'rows'), false);
    }
  }
  assert.throws(() => runForecastScenario('not-a-scenario'), RangeError);
});
