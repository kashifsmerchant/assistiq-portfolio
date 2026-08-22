import type { MlflowStyleRun } from '@virtual-assistant/contracts';

/**
 * MLflow-style experiment history (docs/DOMAIN.md §5 tuning story):
 * runs → logged params & metrics → comparison → champion promoted to the
 * registry. The four historical runs are a simulated tuning trajectory
 * (documented as such); the current run carries THIS harness execution's
 * measured metrics and is tagged champion for serving.
 */

export interface CurrentRunMetrics {
  toolSelectionPct: number;
  parameterCorrectnessPct: number;
  piiExposure: number;
  auditCoveragePct: number;
  faithfulness: number;
  toneAvg: number;
}

const HISTORY: MlflowStyleRun[] = [
  {
    runId: 'run-2026-06-18-baseline',
    params: { temperature: 0.7, provider: 'scripted', promptRev: 'r3' },
    metrics: {
      toolSelectionPct: 88.4,
      parameterCorrectnessPct: 91.2,
      piiExposure: 2,
      auditCoveragePct: 96.0,
      faithfulness: 0.86,
      toneAvg: 3.4,
    },
    champion: false,
  },
  {
    runId: 'run-2026-06-25-guardrails-v2',
    params: { temperature: 0.4, provider: 'scripted', promptRev: 'r5' },
    metrics: {
      toolSelectionPct: 92.1,
      parameterCorrectnessPct: 95.5,
      piiExposure: 1,
      auditCoveragePct: 98.5,
      faithfulness: 0.9,
      toneAvg: 3.9,
    },
    champion: false,
  },
  {
    runId: 'run-2026-07-02-grounding-gate',
    params: { temperature: 0.2, provider: 'scripted', promptRev: 'r7' },
    metrics: {
      toolSelectionPct: 94.6,
      parameterCorrectnessPct: 97.3,
      piiExposure: 0,
      auditCoveragePct: 100,
      faithfulness: 0.93,
      toneAvg: 4.2,
    },
    champion: false,
  },
  {
    runId: 'run-2026-07-08-consent-capture',
    params: { temperature: 0, provider: 'scripted', promptRev: 'r8' },
    metrics: {
      toolSelectionPct: 95.8,
      parameterCorrectnessPct: 98.1,
      piiExposure: 0,
      auditCoveragePct: 100,
      faithfulness: 0.94,
      toneAvg: 4.4,
    },
    champion: false,
  },
];

export function buildRuns(current: CurrentRunMetrics, generatedAt: string): MlflowStyleRun[] {
  const day = generatedAt.slice(0, 10);
  return [
    ...HISTORY,
    {
      runId: `run-${day}-champion`,
      params: { temperature: 0, provider: 'scripted', promptRev: 'r9' },
      metrics: {
        toolSelectionPct: Math.round(current.toolSelectionPct * 10) / 10,
        parameterCorrectnessPct: Math.round(current.parameterCorrectnessPct * 10) / 10,
        piiExposure: current.piiExposure,
        auditCoveragePct: Math.round(current.auditCoveragePct * 10) / 10,
        faithfulness: Math.round(current.faithfulness * 100) / 100,
        toneAvg: Math.round(current.toneAvg * 100) / 100,
      },
      champion: true,
    },
  ];
}
