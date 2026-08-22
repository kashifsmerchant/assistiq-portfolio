# Architecture diagrams (D3)

Eight Mermaid sources, each rendered to SVG + PNG in dark and light token themes
(32 files in `rendered/`, named `<name>.<dark|light>.<svg|png>`). Terminology follows
[docs/DOMAIN.md](../DOMAIN.md) exactly; guardrail placement follows `GUARDRAIL_CATALOG`
in `@virtual-assistant/contracts`. Re-render with `bash scripts/render-diagrams.sh` (or
`pnpm build:artifacts`). PNGs are exported at 3× for slide and print use.

## Captions

Reusable one-liners for the deck, specs, and web architecture page.

| Diagram | Caption |
|---|---|
| `d3-1-agentic-platform-ecosystem` | The Agentic Platform ecosystem end-to-end: skills are authored and published to the Skill Catalog, agents are composed, guardrailed, evaluated, and governance-gated, then served from the Agent + Model Registry into the runtime. |
| `d3-2-virtual-assistant-architecture` | Virtual Assistant's four-layer architecture — UI with A2UI, orchestration running SENSE → PLAN → ACT → REFLECT, MCP sub-agents & memory, and H&B APIs — framed by Agentic Platform services, where every tool call passes through the gateway. |
| `d3-3-deployment` | Deployment topology: clients reach the Virtual Assistant service (agent runtime + memory sidecar), and every tool call crosses the MCP Gateway's identity (L2) and Cedar-style policy (L3) checks before reaching the cards/claims/payments MCP servers and mocked domain APIs. |
| `d3-4-guardrail-defense-in-depth` | Defense in depth: the seven guardrail layers L1–L7 with their enforcement class, and all 26 GR-CARD guardrails placed at the layers that enforce them. |
| `d3-5-sequence-lost-card` | The lost-card sequence: the P-002 ALLOW path (disambiguation, consent, report, replacement, Apple Pay, audit events) and the P-005 velocity DENY path — both decided at the gateway, both fully audited. |
| `d3-6-sequence-life-event` | The life-event sequence: a divorce qualifying event triggers a proactive plan and A2UI checklist; every enrollment update requires an explicit P-107 confirmation, and REFLECT writes memory at the end. |
| `d3-7-eval-release-pipeline` | The eval & release pipeline: the golden set feeds the eval runner, blocking release gates (95 / 98 / 0 / 100) and Model Governance review, then shadow → canary (5%, mean-time-to-disable ≤ 5 min) → ramp (25% → 100%), with production traces feeding back into the golden set. |
| `d3-8-agent-lifecycle` | The agent lifecycle on Agentic Platform: create repo → add artifacts → local dev/test → promote through dev and stage → eval → Model Governance gate → prod → operate at scale, with loop-backs for gate failures, requested changes, and re-assessment triggers. |
