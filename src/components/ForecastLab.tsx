import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { FORECAST_SCENARIOS, runForecastScenario } from '../data/forecast-lab.js';

export const ForecastLab = () => {
  const [scenarioId, setScenarioId] = useState('complete');
  const scenario = FORECAST_SCENARIOS.find((entry) => entry.id === scenarioId);
  const { input, result } = runForecastScenario(scenarioId);
  const status = result.decisionEligible ? 'Accepted' : 'Unavailable';

  return (
    <section id="forecast-lab" className="evidence-section forecast-lab" aria-labelledby="forecast-lab-heading">
      <div className="nym-container">
        <p className="section-kicker">Try it in your browser</p>
        <h2 id="forecast-lab-heading">Can you trust this forecast board?</h2>
        <p className="build-intro">
          Run the real DraftADynasty developer-kit validator against synthetic pages.
          Change the failure scenario and inspect whether the complete board is eligible.
          No account, network request or live NFL data is involved.
        </p>
        <div className="evidence-workbench">
          <div className="evidence-controls">
            <h3>Choose a scenario</h3>
            <label className="field-label" htmlFor="forecast-scenario">Publication state</label>
            <select id="forecast-scenario" value={scenarioId} onChange={(event) => setScenarioId(event.target.value)}>
              {FORECAST_SCENARIOS.map((entry) => (
                <option key={entry.id} value={entry.id}>{entry.label}</option>
              ))}
            </select>
            <p>{scenario?.explanation}</p>
            <output className="lab-result" htmlFor="forecast-scenario" aria-live="polite" aria-atomic="true">
              <strong>{status}</strong>
              <span>{result.decisionEligible
                ? String(result.total) + ' synthetic rows accepted at the fixed evaluation time.'
                : result.reason + ' — no partial rows returned.'}</span>
            </output>
            <p>Acceptance means this fixture meets the library's declared contract. It is not proof of source authenticity, live forecast accuracy or production performance.</p>
            <div className="build-links">
              <a className="nym-btn-secondary" href="https://github.com/nymrel/nymrel-ecosystem-portal/tree/main/examples/draftadynasty-devkit">
                Run locally <ArrowUpRight size={14} aria-hidden="true" />
              </a>
              <a href="https://github.com/nymrel/nymrel-ecosystem-portal/blob/main/examples/draftadynasty-devkit/src/board.js">
                Inspect validator source
              </a>
            </div>
          </div>
          <div className="json-panel">
            <div className="json-panel-header"><span>Actual validator output · synthetic input</span></div>
            <textarea className="lab-json" aria-label="Validator JSON output" readOnly rows={12} value={JSON.stringify(result, null, 2)} />
            <details className="lab-input">
              <summary>Inspect complete synthetic input</summary>
              <textarea className="lab-json" aria-label="Synthetic validator JSON input" readOnly rows={12} value={JSON.stringify(input, null, 2)} />
            </details>
          </div>
        </div>
      </div>
    </section>
  );
};
