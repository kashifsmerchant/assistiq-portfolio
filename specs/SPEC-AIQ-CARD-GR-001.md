# SPEC-AIQ-CARD-GR-001 — Logical Guardrail Requirements: Card Lost/Stolen → Replacement

| Field | Value |
|---|---|
| Spec ID | SPEC-AIQ-CARD-GR-001 |
| Version | 0.1 (skeleton — Agent D authors v1.0) |
| Owner | Kashif Merchant, Product |
| Status | Draft |
| Last updated | 2026-07-14 |

**Reviewer matrix (roles only):** Product — Kashif Merchant · Engineering Lead — (role) · Security & Privacy — (role) · Fraud/Risk SME — (role) · Model Governance — (role)

> Canonical facts: docs/DOMAIN.md §3 (the 26 guardrails). Source of truth for rows: `@assistiq/contracts` GUARDRAIL_CATALOG.

Each GR-CARD row becomes a testable requirement (Given/When/Then), grouped by category:

## 1. Authorization
GR-CARD-001, 002, 003, 012, 013.

## 2. Destructive-Action
GR-CARD-004, 007, 008, 009, 010, 026.

## 3. PII-PHI
GR-CARD-015, 016, 025.

## 4. Grounding & Hallucination
GR-CARD-017, 018.

## 5. Abuse & Velocity
GR-CARD-005, 006, 019, 020.

## 6. Operational
GR-CARD-011, 014, 021, 022, 023, 024.

## 7. Traceability
Requirement → enforcing primitive (SPEC-AIQ-CARD-AC-GR-001) → automated test (EVAL-AIQ-001 AT series).

---
*Portfolio demonstration by Kashif Merchant — independent prototype with synthetic data. Not affiliated with any employer; contains no proprietary code or data.*
