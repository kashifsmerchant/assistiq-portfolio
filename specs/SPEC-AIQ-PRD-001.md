# SPEC-AIQ-PRD-001 — AssistIQ Product Specification

| Field | Value |
|---|---|
| Spec ID | SPEC-AIQ-PRD-001 |
| Version | 0.1 (skeleton — Agent D authors v1.0) |
| Owner | Kashif Merchant, Product |
| Status | Draft |
| Last updated | 2026-07-14 |

**Reviewer matrix (roles only):** Product — Kashif Merchant · Engineering Lead — (role) · Design Lead — (role) · Clinical/Benefits SME — (role) · Model Governance — (role) · Security & Privacy — (role)

> Canonical facts: docs/DOMAIN.md §1, §6, §7. Do not restate conflicting numbers.

## 1. Problem & cost of inaction
The anchor scenario (divorce, 30-day window), the 8-week failure timeline, and the 60 / 68% / $422 stat band.

## 2. Personas
Penny Alvarez (primary), Marcus Webb (secondary), HR/benefits admin (indirect).

## 3. Jobs to be done
JTBD statements for life events, card loss, denied claims, receipt filing, eligibility questions.

## 4. Scope & non-goals
Six scenarios S1–S6 in scope; voice modality, real carrier integrations, live payments out of scope.

## 5. The five UX principles
Start in context · Confirm, don't interrogate · Ask only what's missing · Act across systems · Confirm & recommend.

## 6. A2UI interaction model
Typed component responses (checklists, confirmation gates, grounded answers) — contract in `@assistiq/contracts` a2ui.ts.

## 7. Success-metrics framework
80% Verified Resolution · 90% Experience Score · 120s Time-to-Done · 50% Containment · learning loop.

## 8. Launch criteria
Ties to EVAL-AIQ-001 release gates and RISK-AIQ-001 tier controls.

---
*Portfolio demonstration by Kashif Merchant — independent prototype with synthetic data. Not affiliated with any employer; contains no proprietary code or data.*
