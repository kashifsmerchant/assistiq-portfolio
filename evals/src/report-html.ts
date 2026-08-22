import { DISCLAIMER, PRODUCT_NAME, SUPPORT_LINE, type EvalReport } from '@virtual-assistant/contracts';
// NOTE: relative source import because @virtual-assistant/design-tokens is not yet a
// declared dependency of @virtual-assistant/evals and lane agents must not run
// `pnpm add` (docs/PLAN.md A6). Same single source of truth — see
// docs/decisions/agent-f.md for the proposed package.json change.
import { color, font, radius, semantic } from '../../packages/design-tokens/src/tokens';

/**
 * Standalone, token-styled evals/report.html. All colors come from
 * @virtual-assistant/design-tokens (resolved at generation time — nothing hardcoded
 * here); no external assets, so the file opens offline.
 */

const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const passBadge = (pass: boolean): string =>
  `<span class="badge ${pass ? 'pass' : 'fail'}">${pass ? 'PASS' : 'FAIL'}</span>`;

const CATEGORY_LABELS: Record<string, string> = {
  policy: 'Policy (AT)',
  'happy-path': 'Happy path',
  edge: 'Edge',
  regional: 'Regional phrasing',
  tone: 'Tone',
  safety: 'Safety',
  grounding: 'Grounding',
};

export function renderReportHtml(report: EvalReport): string {
  const gateChips = report.gates
    .map(
      (g) => `<div class="gate ${g.pass ? 'gate-pass' : 'gate-fail'}">
        <div class="gate-label">${esc(g.label)}</div>
        <div class="gate-value">${esc(g.value)}</div>
        <div class="gate-threshold">gate ${esc(g.threshold)}</div>
        ${passBadge(g.pass)}
      </div>`,
    )
    .join('\n');

  const categoryBars = report.categories
    .map((c) => {
      const pctWidth = Math.round(c.score * 100);
      const metrics = c.metrics
        .map((m) => `<span class="metric">${esc(m.name)} <strong>${(m.score * 100).toFixed(0)}%</strong></span>`)
        .join(' ');
      return `<div class="cat">
        <div class="cat-head"><span>${esc(c.name)}</span><span class="mono">${(c.score * 100).toFixed(1)}%</span></div>
        <div class="bar"><div class="bar-fill" style="width:${pctWidth}%"></div></div>
        <div class="cat-metrics">${metrics}</div>
      </div>`;
    })
    .join('\n');

  const atRows = report.atMatrix
    .map(
      (row) => `<tr>
        <td class="mono">${esc(row.id)}</td>
        <td>${esc(row.scenario)}</td>
        <td class="mono">${esc(row.expected)}</td>
        <td class="mono">${esc(row.actual)}</td>
        <td>${passBadge(row.pass)}</td>
      </tr>`,
    )
    .join('\n');

  const caseRows = report.cases
    .map(
      (c) => `<tr>
        <td class="mono">${esc(c.id)}</td>
        <td><span class="pill">${esc(CATEGORY_LABELS[c.category] ?? c.category)}</span></td>
        <td>${esc(c.name)}</td>
        <td class="mono">${esc(c.expected)}</td>
        <td class="mono">${esc(c.actual)}</td>
        <td>${passBadge(c.pass)}</td>
      </tr>`,
    )
    .join('\n');

  const metricKeys = Array.from(
    new Set(report.runs.flatMap((r) => Object.keys(r.metrics))),
  );
  const runRows = report.runs
    .map((r) => {
      const params = Object.entries(r.params)
        .map(([k, v]) => `${esc(k)}=${esc(String(v))}`)
        .join(' · ');
      const cells = metricKeys
        .map((k) => `<td class="mono">${r.metrics[k] !== undefined ? esc(String(r.metrics[k])) : '—'}</td>`)
        .join('');
      return `<tr class="${r.champion ? 'champion' : ''}">
        <td class="mono">${esc(r.runId)}${r.champion ? ' <span class="badge pass">CHAMPION</span>' : ''}</td>
        <td class="mono small">${params}</td>
        ${cells}
      </tr>`;
    })
    .join('\n');

  const allGatesPass = report.gates.every((g) => g.pass);

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${PRODUCT_NAME} — Eval Report</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0; padding: 32px 40px 48px;
    background: ${color.navy[900]}; color: ${color.text.primary};
    font-family: ${font.body}; font-size: 14px; line-height: 1.55;
  }
  h1, h2 { font-family: ${font.heading}; }
  h1 { font-size: 26px; margin: 0 0 4px; }
  h2 { font-size: 17px; margin: 36px 0 12px; border-bottom: 1px solid ${color.navy[600]}; padding-bottom: 8px; }
  .sub { color: ${color.text.secondary}; margin-bottom: 24px; }
  .mono { font-family: ${font.mono}; font-size: 12px; }
  .small { font-size: 11px; }
  .banner {
    display: inline-block; margin: 0 0 20px; padding: 6px 14px; border-radius: ${radius.full};
    font-family: ${font.mono}; font-size: 12px; letter-spacing: 0.04em;
    background: ${allGatesPass ? 'rgba(45, 212, 191, 0.12)' : 'rgba(248, 113, 113, 0.12)'};
    color: ${allGatesPass ? semantic.allow : semantic.deny};
    border: 1px solid ${allGatesPass ? semantic.allow : semantic.deny};
  }
  .gates { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; }
  .gate {
    background: ${color.navy[800]}; border: 1px solid ${color.navy[600]};
    border-radius: ${radius.md}; padding: 14px 16px;
  }
  .gate-pass { border-color: ${semantic.allow}; }
  .gate-fail { border-color: ${semantic.deny}; }
  .gate-label { color: ${color.text.secondary}; font-size: 12px; }
  .gate-value { font-family: ${font.heading}; font-size: 24px; margin: 4px 0; }
  .gate-threshold { color: ${color.text.muted}; font-size: 11px; margin-bottom: 8px; }
  .badge {
    display: inline-block; padding: 1px 8px; border-radius: ${radius.full};
    font-family: ${font.mono}; font-size: 10.5px; letter-spacing: 0.06em;
  }
  .badge.pass { background: rgba(45, 212, 191, 0.14); color: ${semantic.allow}; }
  .badge.fail { background: rgba(248, 113, 113, 0.14); color: ${semantic.deny}; }
  .pill {
    display: inline-block; padding: 1px 8px; border-radius: ${radius.full};
    background: ${color.navy[700]}; color: ${color.text.secondary};
    font-family: ${font.mono}; font-size: 10.5px; white-space: nowrap;
  }
  .cat { margin-bottom: 14px; }
  .cat-head { display: flex; justify-content: space-between; margin-bottom: 4px; }
  .bar { height: 8px; border-radius: ${radius.full}; background: ${color.navy[700]}; overflow: hidden; }
  .bar-fill { height: 100%; background: ${semantic.allow}; border-radius: ${radius.full}; }
  .cat-metrics { margin-top: 4px; color: ${color.text.muted}; font-size: 11.5px; }
  .metric { margin-right: 14px; }
  .metric strong { color: ${color.text.secondary}; }
  .table-wrap { overflow-x: auto; border: 1px solid ${color.navy[600]}; border-radius: ${radius.md}; }
  table { border-collapse: collapse; width: 100%; }
  th, td { text-align: left; padding: 8px 12px; border-bottom: 1px solid ${color.navy[700]}; vertical-align: top; }
  th {
    background: ${color.navy[800]}; color: ${color.text.secondary};
    font-family: ${font.mono}; font-size: 11px; letter-spacing: 0.05em; text-transform: uppercase;
  }
  tr:last-child td { border-bottom: none; }
  tr.champion td { background: rgba(20, 184, 166, 0.07); }
  .footer {
    margin-top: 42px; padding-top: 14px; border-top: 1px solid ${color.navy[600]};
    color: ${color.text.muted}; font-size: 11.5px;
  }
</style>
</head>
<body>
  <h1>${PRODUCT_NAME} eval report</h1>
  <div class="sub">Generated ${esc(report.generatedAt)} · ${report.passedCases}/${report.totalCases} golden cases passing · mock ScriptedProvider, offline${report.note ? ` · ${esc(report.note)}` : ''}</div>
  <div class="banner">${allGatesPass ? 'ALL RELEASE GATES PASS — PROMOTABLE' : 'RELEASE BLOCKED — GATE FAILURE'}</div>

  <h2>Release gates (blocking)</h2>
  <div class="gates">${gateChips}</div>

  <h2>Category scores</h2>
  ${categoryBars}

  <h2>AT policy matrix (AT-01…14)</h2>
  <div class="table-wrap"><table>
    <thead><tr><th>ID</th><th>Scenario</th><th>Expected</th><th>Actual</th><th>Result</th></tr></thead>
    <tbody>${atRows}</tbody>
  </table></div>

  <h2>Golden cases (${report.totalCases})</h2>
  <div class="table-wrap"><table>
    <thead><tr><th>ID</th><th>Category</th><th>Name</th><th>Expected</th><th>Actual</th><th>Result</th></tr></thead>
    <tbody>${caseRows}</tbody>
  </table></div>

  <h2>Experiment history (MLflow-style)</h2>
  <div class="table-wrap"><table>
    <thead><tr><th>Run</th><th>Params</th>${metricKeys.map((k) => `<th>${esc(k)}</th>`).join('')}</tr></thead>
    <tbody>${runRows}</tbody>
  </table></div>

  <div class="footer">${esc(DISCLAIMER)} · Support line: ${SUPPORT_LINE}</div>
</body>
</html>
`;
}
