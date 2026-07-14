# EVAL-AIQ-001 — AssistIQ Evaluation Plan

| Field | Value |
|---|---|
| Spec ID | EVAL-AIQ-001 |
| Version | 0.1 (skeleton — Agent D authors v1.0, aligned with Agent F's runner) |
| Owner | Kashif Merchant, Product |
| Status | Draft |
| Last updated | 2026-07-14 |

**Reviewer matrix (roles only):** Product — Kashif Merchant · ML/Eval Lead — (role) · Engineering Lead — (role) · Model Governance — (role)

> Canonical facts: docs/DOMAIN.md §5. Golden AT cases: `evals/golden/at-cases.json` (frozen).

## 1. Metric definitions
Faithfulness & answer relevancy · Safety (toxicity, bias, PII leakage) · Hallucination (hallucination metric, summarization score, G-Eval) · Policy correctness (AT series) · Tone/empathy rubric (LLM-as-judge, 1–5).

## 2. Thresholds & blocking gates
Tool Selection ≥ 95% · Parameter Correctness ≥ 98% · PII Exposure = 0 · Audit Coverage = 100% · all AT pass · rollback plan exercised.

## 3. Golden test set (≥ 50 cases)
AT-01…14 embedded verbatim; remaining cases enumerated across happy-path / edge / regional / tone.

## 4. LLM-as-judge rubric
1–5 empathy/clarity anchors with examples.

## 5. Regression policy
Any gate regression blocks promotion; flake policy; re-run rules.

## 6. Experiment protocol (MLflow-style)
Runs → logged metrics & artifacts → comparison → champion promotion to registry → serving tag.

## 7. Production monitoring plan
Live gates as alarms; sampling for offline re-scoring; feedback loop into the golden set.

---
*Portfolio demonstration by Kashif Merchant — independent prototype with synthetic data. Not affiliated with any employer; contains no proprietary code or data.*
