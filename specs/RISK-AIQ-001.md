# RISK-AIQ-001 — AI Risk Tier Assessment: AssistIQ

| Field | Value |
|---|---|
| Spec ID | RISK-AIQ-001 |
| Version | 0.1 (skeleton — Agent D authors v1.0) |
| Owner | Kashif Merchant, Product |
| Status | Draft |
| Last updated | 2026-07-14 |

**Reviewer matrix (roles only):** Product — Kashif Merchant · Model Governance — (role) · Security & Privacy — (role) · Legal/Compliance — (role) · Engineering Lead — (role)

> Canonical facts: docs/DOMAIN.md §4. Source of truth for rows: `@assistiq/contracts` RISK_REGISTER.

## 1. The AI Risk Tiering 3.0 framework
Five dimensions with full anchor scales: Inherent Risk of Use (1/3/5) · Autonomy Level (2/3/4/5) · Action Impact (2/3/4) · Information Classification (2/3/4/5) · Scale of Impact (2/3/4). Tier mapping: ≥20 → ART-1 · 15–19 → ART-2 · ≤14 → ART-3.

## 2. Scoring worksheet
Blank worksheet + guidance for scoring a new component.

## 3. Canonical AssistIQ register
The five scored components (Claims Agent 19/ART-2 · Claims AI 19/ART-2 · Card Agent 21/ART-1 · Knowledge Agent 12/ART-3 · Supervisor Orchestrator 15/ART-2).

## 4. Tier → control-requirements matrix
ART-1 = full 26-guardrail stack + kill switch + phased rollout + governance sign-off · ART-2 = standard · ART-3 = light (grounding + citations + audit).

## 5. Narrative: tier drives controls
Why the Card Agent gets the maximum stack and the Knowledge Agent ships lighter.

## 6. Re-assessment triggers
Autonomy change · new data class · scope expansion.

---
*Portfolio demonstration by Kashif Merchant — independent prototype with synthetic data. Not affiliated with any employer; contains no proprietary code or data.*
