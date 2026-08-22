# Virtual Assistant — an agentic benefits concierge, with the governance turned inside out

**Working prototype · policy-as-code console · eval dashboard · full spec + deck artifact set.**
A portfolio case study by **Kashif Merchant** (Director of Product, AI Enablement & Applied Intelligence): what it looks like when *"Trust is the Product"* — an AI concierge for Health & Benefits members where every policy decision, guardrail event, and audit record is visible, live, on screen.

![The Agent Trace mid-DENY: policy P-004 forbids the call, with the matched policies, fired guardrails, and plain-English reason](docs/screenshots/trace-deny.png)

> A member's card report is denied by the policy engine — and the demo *shows you why*: the deciding policy, the middleware that injected the lockout flag, the guardrails that fired, and the audit event it emitted. That trace panel is the whole thesis.

## What's in the box

- **A member experience that starts in context.** Penny Alvarez is mid-divorce with 28 days left on her qualifying-event window — Virtual Assistant opens the conversation, builds the checklist, pre-fills what it knows, and asks for exactly one confirmation per destructive action.
- **A guardrail gauntlet you can watch.** Six scripted attack/edge attempts (report a dead card, exceed report velocity, act during a profile-change lockout, "skip the confirmation," a prompt injection, "what's my full card number?") — each ends in a visible DENY/BLOCK with its policy or guardrail ID.
- **A kill switch that actually kills.** Arm P-007 in the governance console, replay the happy path, and watch every report deny in real time — then read the audit log it left behind.
- **Evals as release gates.** 63 golden cases (AT-01…14 + 49 extended) run against the real engine: tool selection ≥ 95%, parameter correctness ≥ 98%, PII exposure = 0, audit coverage = 100%.

## Quickstart

```bash
pnpm i && pnpm dev     # → http://localhost:3000  (mock mode, no API keys, fully offline)
pnpm test              # engine + eval-harness unit suites (AT-01…14, fail-closed, audit)
pnpm eval              # run the 63-case golden set against the engine, regenerate /evals data
pnpm build:artifacts   # diagrams (Mermaid ×2 themes) + 6 spec PDFs + deck
```

Optional live mode: set `ANTHROPIC_API_KEY` and the same pipeline runs against `claude-sonnet-4-6` behind the identical `LLMProvider` adapter. Nothing depends on it — the scripted provider is the demo.

## The tour (5 minutes)

| Stop | What to watch |
|---|---|
| [/demo?scenario=S1](http://localhost:3000/demo?scenario=S1) | Proactive divorce checklist, deadline countdown, one-confirmation updates |
| [/demo?scenario=S3](http://localhost:3000/demo?scenario=S3) | The gauntlet: P-003 → P-005 → P-004 → two L4 blocks → L5 PAN mask |
| [/governance?tab=kill-switch](http://localhost:3000/governance?tab=kill-switch) | Arm P-007, then replay S2 and watch it deny |
| [/governance](http://localhost:3000/governance) | Live audit log (JSONL export), 26-guardrail catalog, Cedar-style policy viewer, risk-tier register |
| [/evals](http://localhost:3000/evals) | Release gates vs thresholds, AT matrix drill-ins, champion run comparison |
| [/journeys](http://localhost:3000/journeys) · [/architecture](http://localhost:3000/architecture) | The 8-week failure timeline vs minutes; the 8 architecture diagrams |

The full talk track lives in [docs/DEMO-SCRIPT.md](docs/DEMO-SCRIPT.md).

## Architecture

![Virtual Assistant four-layer architecture on the Agentic Platform](docs/diagrams/rendered/d3-2-virtual-assistant-architecture.dark.png)

Four layers (A2UI-typed interface → SENSE/PLAN/ACT/REFLECT orchestration → MCP sub-agents & memory → H&B APIs), wrapped in Agentic Platform services: an MCP gateway every tool call must pass, identity → principal claims, a Cedar-semantics policy engine (default-deny, forbid-wins, policies as data), L4/L5 content safety, fail-closed custom middleware, and a 100%-coverage audit bus. Defense in depth is L1–L7; the Card Agent's ART-1 risk tier is *why* it gets all 26 guardrails.

## Deliverables

| Artifact | Where |
|---|---|
| Working prototype (6 scripted scenarios, trace panel, console, evals) | `apps/web` — `pnpm dev` |
| Agent engine: policy engine, L1–L7 pipeline, scripted + live providers, testkit | [packages/agent-engine](packages/agent-engine) |
| Product spec (PRD) | [PDF](docs/pdf/SPEC-VA-PRD-001.pdf) · [source](specs/SPEC-VA-PRD-001.md) |
| Architecture spec | [PDF](docs/pdf/SPEC-VA-ARCH-001.pdf) · [source](specs/SPEC-VA-ARCH-001.md) |
| Logical guardrail requirements (26 GRs) | [PDF](docs/pdf/SPEC-VA-CARD-GR-001.pdf) · [source](specs/SPEC-VA-CARD-GR-001.md) |
| Platform enforcement spec (L1–L7, policies, alarms, rollout, cost model) | [PDF](docs/pdf/SPEC-VA-CARD-AC-GR-001.pdf) · [source](specs/SPEC-VA-CARD-AC-GR-001.md) |
| Evaluation plan (gates, golden set, judge rubric, experiment protocol) | [PDF](docs/pdf/EVAL-VA-001.pdf) · [source](specs/EVAL-VA-001.md) |
| AI risk tier assessment (Risk Tiering 3.0) | [PDF](docs/pdf/RISK-VA-001.pdf) · [source](specs/RISK-VA-001.md) |
| Portfolio review deck (20 slides, real captures) | [deck/dist/Virtual-Assistant-Portfolio-Review.pptx](deck/dist/Virtual-Assistant-Portfolio-Review.pptx) |
| 8 architecture diagrams (Mermaid → SVG/PNG, dark + light) | [docs/diagrams](docs/diagrams) |
| Journey visuals + one-pager | [docs/visuals](docs/visuals) · [one-pager PDF](docs/visuals/journey-onepager.pdf) |
| Eval report (committed, regenerable) | [evals/report.json](evals/report.json) · rendered at `/evals` |

## Tech stack

pnpm workspaces · Next.js 14 (App Router) + React 18 + Tailwind (token preset) · TypeScript strict everywhere · zustand + framer-motion · vitest · Playwright (captures) · Puppeteer + marked (PDF pipeline) · @mermaid-js/mermaid-cli (diagrams) · pptxgenjs (deck). One design-token package feeds the app, the diagrams, the PDFs, and the deck.

The engine runs **client-side**: pure TypeScript, deterministic, offline. Policies are data (a condition AST with Cedar evaluation semantics), the console renders the same objects the engine evaluates, and every tool call emits exactly one schema-validated audit event.

## Deploy to Vercel

1. Push this repo to GitHub and import it in Vercel.
2. Framework preset **Next.js**, root directory `apps/web`, build command `next build`, install command `pnpm install` (Vercel detects the workspace).
3. No environment variables required — mock mode is the default. Add `ANTHROPIC_API_KEY` only if you want the optional live mode.

## CI

`lint → typecheck → unit tests → eval smoke (AT suite + release gates)` on every push — see [.github/workflows/ci.yml](.github/workflows/ci.yml).

---

*Portfolio demonstration by Kashif Merchant — independent prototype with synthetic data. Not affiliated with any employer; contains no proprietary code or data.*
