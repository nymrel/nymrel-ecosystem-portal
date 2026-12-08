export interface ForecastScenario {
  readonly id: string;
  readonly label: string;
  readonly explanation: string;
}

export const FORECAST_SCENARIOS: readonly ForecastScenario[];

interface AcceptedBoard {
  status: 'upcoming';
  decisionEligible: true;
  total: number;
  snapshotId: string;
  rows: readonly { playerId: string; points: number }[];
}
interface RefusedBoard {
  status: 'unavailable';
  decisionEligible: false;
  reason: string;
}

export function runForecastScenario(id: string): {
  input: unknown;
  result: AcceptedBoard | RefusedBoard;
};
