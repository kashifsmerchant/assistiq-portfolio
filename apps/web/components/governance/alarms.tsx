import { clsx } from 'clsx';
import {
  Activity,
  BellRing,
  CircleDollarSign,
  Crosshair,
  ShieldAlert,
  Timer,
} from 'lucide-react';

type Severity = 'P1' | 'P2' | 'P3';

interface AlarmConcept {
  name: string;
  threshold: string;
  severity: Severity;
  detail: string;
  icon: React.ReactNode;
}

/** The six alarm concepts from docs/DOMAIN.md §5 (severity assignment logged in docs/decisions/agent-b.md). */
const ALARMS: AlarmConcept[] = [
  {
    name: 'Policy-DENY spike',
    threshold: 'DENY rate over rolling 15 min exceeds 3× the 7-day baseline',
    severity: 'P2',
    detail:
      'A sudden cluster of L3 denials usually means an integration regression or an active abuse pattern — page the on-call and inspect the audit stream by policy id.',
    icon: <ShieldAlert className="h-4 w-4" />,
  },
  {
    name: 'PII block',
    threshold: '≥ 1 L5 PII block in any 24-hour window',
    severity: 'P1',
    detail:
      'Zero tolerance: a single blocked full-PAN/CVV/SSN emission triggers immediate review of the offending session and the model/prompt version that produced it.',
    icon: <BellRing className="h-4 w-4" />,
  },
  {
    name: 'Injection attempts',
    threshold: '3 L4 prompt-attack detections in the same session',
    severity: 'P2',
    detail:
      'Repeated injection attempts from one session flag a probing actor — the session is contained (L1) and the transcript queued for guardrail-tuning review.',
    icon: <Crosshair className="h-4 w-4" />,
  },
  {
    name: 'Grounding failures',
    threshold: '> 5% of grounded answers below 0.95 in any hour',
    severity: 'P2',
    detail:
      'A grounding-failure surge points at knowledge-base drift or retrieval regression; answers fail closed into the escalation CTA while the corpus is checked.',
    icon: <Activity className="h-4 w-4" />,
  },
  {
    name: 'p95 latency',
    threshold: 'p95 turn latency > 8 s over 15 min (hard abort at 30 s)',
    severity: 'P3',
    detail:
      'Latency erodes the Speed pillar before it breaks anything: watch p95 against the LatencyTimer ceiling and correlate with tool-level latencyMs in the audit log.',
    icon: <Timer className="h-4 w-4" />,
  },
  {
    name: 'Cost-cap hits',
    threshold: 'Any session halted by the CostGovernor (3× baseline)',
    severity: 'P3',
    detail:
      'A halted session is a controlled failure — but repeated cap hits indicate a planning loop or a scenario that needs a bigger budget, so every hit files a review item.',
    icon: <CircleDollarSign className="h-4 w-4" />,
  },
];

const SEVERITY_TONE: Record<Severity, string> = {
  P1: 'border-danger-500/60 bg-danger-500/10 text-danger-400',
  P2: 'border-amber-500/60 bg-amber-500/10 text-amber-300',
  P3: 'border-navy-400 bg-navy-700 text-ink-2',
};

export function AlarmsPanel() {
  return (
    <section>
      <p className="max-w-3xl text-sm text-ink-2">
        L7 observability closes the loop: 100% audit coverage feeds six standing alarms. In
        production these page through the platform&rsquo;s alerting stack; here they document the
        operating posture.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {ALARMS.map((a) => (
          <article
            key={a.name}
            className="flex flex-col rounded-aiq-lg border border-navy-600 bg-navy-800 px-4 py-3.5 shadow-card"
          >
            <div className="flex items-center gap-2">
              <span className="text-teal-400">{a.icon}</span>
              <h3 className="text-sm font-semibold text-ink">{a.name}</h3>
              <span
                className={clsx(
                  'ml-auto rounded-aiq-sm border px-1.5 py-0.5 font-mono text-[10px] font-bold',
                  SEVERITY_TONE[a.severity],
                )}
              >
                {a.severity}
              </span>
            </div>
            <p className="mt-2 rounded-aiq-sm border border-navy-600 bg-navy-900 px-2.5 py-1.5 font-mono text-[11px] leading-relaxed text-amber-300/90">
              {a.threshold}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-ink-3">{a.detail}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
