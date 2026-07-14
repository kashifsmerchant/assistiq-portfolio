# SPEC-AIQ-CARD-AC-GR-001 — Platform Enforcement Specification: Card Workflow Guardrails

| Field | Value |
|---|---|
| Spec ID | SPEC-AIQ-CARD-AC-GR-001 |
| Version | 0.1 (skeleton — Agent D authors v1.0) |
| Owner | Kashif Merchant, Product |
| Status | Draft |
| Last updated | 2026-07-14 |

**Reviewer matrix (roles only):** Product — Kashif Merchant · Platform Architect — (role) · Engineering Lead — (role) · Security & Privacy — (role) · SRE/Observability — (role) · Model Governance — (role)

> Canonical facts: docs/DOMAIN.md §3, §5. Engine implementation: `packages/agent-engine` (Agent A). This spec and that code must agree exactly.

## 1. Defense-in-depth L1–L7
The layer table with enforcement class per layer.

## 2. GR → primitive master mapping
All 26 guardrails mapped to their enforcing primitive (policy ID, middleware component, filter, or logging requirement).

## 3. Policy inventory
P-001…P-007 (canonical) and P-101…P-107 (baseline scoped permits): Cedar-style source, plain English, validation mode. Source of truth: `@assistiq/contracts` POLICY_INVENTORY.

## 4. Evaluation-semantics cheat sheet
Forbid wins → any permit → default deny; middleware fails closed.

## 5. Middleware table
LockoutResolver · VelocityCounter · CardStatusEnricher · RetryBudget (≤2) · LoopBreaker (×3) · CostGovernor (3× baseline) · LatencyTimer (30s) · ConsentRecorder — each with fail-closed default.

## 6. Identity claims
JWT → principal tags: sub, userIdHash, ownedCardIds[], lastProfileChangeTs, sessionAuthenticated.

## 7. Content-safety configuration
Denied topics (incl. session-flag-gated LockedAccountInquiry), PII filter actions (BLOCK/ANONYMIZE/MASK), masked-PAN format, blocked-input message, grounding 0.95 / relevance 0.85.

## 8. Observability schema & retention
The 10-field audit event; forbidden-in-logs list; retention posture.

## 9. Alarm table
Policy-DENY spike · PII-block ≥1/24h (P1) · injection ×3/session · grounding fail >5%/h · p95 latency · cost-cap hits.

## 10. Known limitations & risk notes
Probabilistic input filters can be bypassed — deterministic L3 is the safety net for destructive actions.

## 11. Phased rollout with gates
Baseline → shadow (log-only, 2 wks) → canary (5%, MTTD ≤ 5 min) → ramp (25%→100%) → GA; governance gate before prod.

## 12. Cost model
Per-1K-request policy evals + per-text-unit content filtering + log ingestion ≈ tens of dollars/month at 50K sessions — guardrail spend is a rounding error vs. inference; the real cost is not having it.

## 13. RACI
Product / Engineering / Security / Governance / SRE across build, review, operate, kill-switch authority.

---
*Portfolio demonstration by Kashif Merchant — independent prototype with synthetic data. Not affiliated with any employer; contains no proprietary code or data.*
