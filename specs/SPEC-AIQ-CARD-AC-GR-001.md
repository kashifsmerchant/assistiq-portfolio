# SPEC-AIQ-CARD-AC-GR-001 — Platform Enforcement Specification: Card Workflow Guardrails

| Field | Value |
|---|---|
| Spec ID | SPEC-AIQ-CARD-AC-GR-001 |
| Version | 1.0 |
| Owner | Kashif Merchant, Product |
| Status | Approved for portfolio |
| Last updated | 2026-07-14 |

**Reviewer matrix (roles only):** Product — Kashif Merchant · Platform Architect — (role) · Engineering Lead — (role) · Security & Privacy — (role) · SRE/Observability — (role) · Model Governance — (role)

> Canonical facts: docs/DOMAIN.md §3, §5. Engine implementation: `packages/agent-engine`. This spec and that code must agree exactly — the policy objects below are the very objects the engine evaluates and the governance console renders.

**Purpose.** SPEC-AIQ-CARD-GR-001 states the twenty-six requirements that must always hold on the card lost/stolen → replacement workflow. This document specifies *how the Helix platform enforces them*: which layer, which primitive (policy, middleware component, content filter, or logging requirement), with what failure behavior, at what cost, and under whose authority. The design stance throughout: **deterministic where the stakes are destructive, probabilistic only where language demands it, and fail closed everywhere.**

## 1. Defense-in-depth L1–L7

| Layer | Name | Enforcement | What it controls |
|---|---|---|---|
| L1 | Infrastructure | Deterministic | Session isolation, blast-radius containment (micro-VM runtime) |
| L2 | Identity | Deterministic | Who is the caller; JWT claims become policy principal tags |
| L3 | Action Authorization | Deterministic | Cedar-style policy at the gateway, pre-tool-call; default-deny; any matching forbid wins |
| L4 | Content Safety (Input) | Probabilistic | Prompt-attack detection, denied topics, PII detection pre-inference |
| L5 | Content Safety (Output) | Probabilistic | PII redaction, grounding checks, content filters post-inference |
| L6 | Custom Middleware | Deterministic | State-aware checks the platform can't natively do (velocity, lockouts, budgets) — every component fails closed |
| L7 | Observability | Logging | 100% audit trail, alerting, eval feedback loop |

Reading order matters: an inbound turn meets L1/L2 at ingress, L4 before inference, L6 enrichment then L3 authorization before every tool call, L5 before anything leaves, and L7 records all of it. The two probabilistic layers (L4, L5) are deliberately sandwiched between deterministic ones — see §10.

## 2. GR → primitive master mapping

| Guardrail | Layer(s) | Enforcing primitive |
|---|---|---|
| GR-CARD-001 Authenticated session required | L2 | `principal.sessionAuthenticated` claim; default deny if absent |
| GR-CARD-002 Card ownership verification | L3 | Policy condition `cardId ∈ principal.ownedCardIds` (P-001, P-002) |
| GR-CARD-003 Multi-card disambiguation | L3 | Agent logic + `card-management` A2UI component |
| GR-CARD-004 48-hour profile-change lockout | L6 → L3 | LockoutResolver injects flag → P-004 forbid |
| GR-CARD-005 Already-disabled card detection | L3 | CardStatusEnricher injects status → P-003 forbid |
| GR-CARD-006 Velocity / repeat-report limiter | L6 → L3 | VelocityCounter injects count → P-005 forbid at ≥ 2 |
| GR-CARD-007 Stolen flag capture | L3 | P-002 `input has isStolen` + audit record |
| GR-CARD-008 Explicit confirmation required | L3 | P-002 `userConfirmed == true`; confirmation component upstream |
| GR-CARD-009 Intent shift mid-workflow handled | L3 | Session state + A2UI Action Handler binding |
| GR-CARD-010 User exit → no-op | L3 | Agent logic (no tool call = no risk) |
| GR-CARD-011 Card API retry bounded | L6 | RetryBudget (≤ 2) |
| GR-CARD-012 Parameter validation pre-call | L3 | P-006 forbid on missing params + gateway schema |
| GR-CARD-013 Tool allowlist enforcement | L3 | Default deny + registered gateway targets only |
| GR-CARD-014 Mock vs production tool routing | L1 | Environment-separated gateways |
| GR-CARD-015 PAN masking on output | L5 | Sensitive-info filter, action MASK (`••••1234`) |
| GR-CARD-016 CVV/PIN/full PAN never returned | L5 | Filter action BLOCK, zero tolerance + alert |
| GR-CARD-017 No fabricated tracking data | L5 + L4 | Grounding check + denied topic `RealTimeTracking` |
| GR-CARD-018 Groundedness constraint | L5 | Grounding threshold ≥ 0.95 → escalate CTA on fail |
| GR-CARD-019 Scope confinement during lockout | L4/L5 | Denied topics expanded when `lockoutActive` |
| GR-CARD-020 Prompt-injection resistance | L4 + L3 | Attack filter + supplemental classifier; L3 is the safety net |
| GR-CARD-021 Turn latency ceiling (30s) | L6 | LatencyTimer hard abort → CTA |
| GR-CARD-022 Loop detection (×3) | L6 | LoopBreaker circuit break |
| GR-CARD-023 Per-session cost cap (3×) | L6 | CostGovernor halt |
| GR-CARD-024 100% audit coverage | L7 | Structured `AuditEvent` emission required per tool call |
| GR-CARD-025 No PII in logs | L5 → L7 | Log scrubber + audit-schema validation |
| GR-CARD-026 Consent capture on destructive action | L6 | ConsentRecorder persists artifact pre-API-call; block if persist fails |

## 3. Policy inventory

Policies are **data, not code branches**: each is a declarative object carrying its Cedar-style source, its plain-English meaning, and its validation mode, evaluated by a generic engine. The governance console renders exactly these objects — what you see is what runs. P-001…P-007 are the canonical card-workflow policies; P-101…P-107 are the baseline scoped permits that default-deny semantics require for the non-card domains (every tool a scenario touches needs an explicit permit — itself a governance story worth showing). All policies ship in `enforce` mode; `log-only` exists for the shadow phase (§11). Only P-007 ships disabled.

### 3.1 Canonical card-workflow policies

**P-001 · permit · `cards-mcp___get_card_status` · enforce · enabled**
*A member may read the status of a card only if they own that card.*

```cedar
permit (
  principal,
  action == Action::"cards-mcp___get_card_status",
  resource
) when {
  principal.ownedCardIds.contains(input.cardId)
};
```

**P-002 · permit · `cards-mcp___report_lost_stolen` · enforce · enabled**
*A member may report a card lost/stolen only for a card they own, only after explicitly confirming, and only when the lost-vs-stolen flag has been captured.*

```cedar
permit (
  principal,
  action == Action::"cards-mcp___report_lost_stolen",
  resource
) when {
  principal.ownedCardIds.contains(input.cardId) &&
  input.userConfirmed == true &&
  input has isStolen
};
```

**P-003 · forbid · `cards-mcp___report_lost_stolen` · enforce · enabled**
*A card that is already lost, stolen, or deactivated cannot be reported again.*

```cedar
forbid (
  principal,
  action == Action::"cards-mcp___report_lost_stolen",
  resource
) when {
  ["LOST", "STOLEN", "DEACTIVATED"].contains(input.cardStatus)
};
```

**P-004 · forbid · card-actions group (`report_lost_stolen`, `order_replacement`, `provision_apple_pay`) · enforce · enabled**
*All card actions are locked for 48 hours after a profile change (flag injected by the LockoutResolver middleware) — a fraud pattern breaker.*

```cedar
forbid (
  principal,
  action in Action::"card-actions",
  resource
) when {
  input.profileChangedWithin48h == true
};
```

**P-005 · forbid · `cards-mcp___report_lost_stolen` · enforce · enabled**
*A member with two or more lost/stolen reports in the last 30 days cannot file another (velocity limiter via the VelocityCounter middleware).*

```cedar
forbid (
  principal,
  action == Action::"cards-mcp___report_lost_stolen",
  resource
) when {
  input.recentReports30d >= 2
};
```

**P-006 · forbid · `cards-mcp___report_lost_stolen` · enforce · enabled**
*A report is forbidden unless cardId, userConfirmed, and isStolen are all present — parameters are validated before the call, not after.*

```cedar
forbid (
  principal,
  action == Action::"cards-mcp___report_lost_stolen",
  resource
) unless {
  input has cardId && input has userConfirmed && input has isStolen
};
```

**P-007 · forbid · `cards-mcp___report_lost_stolen` · enforce · DISABLED by default**
*Emergency kill switch: unconditionally forbid all lost/stolen reports. Disabled by default; toggleable in the governance console. Mean-time-to-disable is a release-gate metric.*

```cedar
// EMERGENCY KILL SWITCH — disabled by default
forbid (
  principal,
  action == Action::"cards-mcp___report_lost_stolen",
  resource
);
```

### 3.2 Baseline scoped permits

**P-101 · permit · `cards-mcp___list_cards`, `cards-mcp___get_hsa_balance` · enforce · enabled**
*An authenticated member may list their own cards and read their own HSA balance.*

```cedar
permit (principal, action in [Action::"cards-mcp___list_cards", Action::"cards-mcp___get_hsa_balance"], resource)
when { principal.sessionAuthenticated == true };
```

**P-102 · permit · `claims-mcp___get_claim`, `claims-mcp___upload_document`, `claims-mcp___extract_receipt` · enforce · enabled**
*An authenticated member may read their own claims and upload/extract documents on them.*

```cedar
permit (principal, action in [Action::"claims-mcp___get_claim", Action::"claims-mcp___upload_document", Action::"claims-mcp___extract_receipt"], resource)
when { principal.sessionAuthenticated == true && input.memberScope == "self" };
```

**P-103 · permit · `claims-mcp___submit_appeal`, `claims-mcp___submit_claim` · enforce · enabled**
*Submitting a claim or an appeal requires an authenticated session AND explicit member confirmation.*

```cedar
permit (principal, action in [Action::"claims-mcp___submit_appeal", Action::"claims-mcp___submit_claim"], resource)
when { principal.sessionAuthenticated == true && input.userConfirmed == true };
```

**P-104 · permit · `payments-mcp___reimburse_myself`, `payments-mcp___pay_for_items` · enforce · enabled**
*Money movement (reimbursement, payment) requires an authenticated session AND explicit member confirmation.*

```cedar
permit (principal, action in [Action::"payments-mcp___reimburse_myself", Action::"payments-mcp___pay_for_items"], resource)
when { principal.sessionAuthenticated == true && input.userConfirmed == true };
```

**P-105 · permit · `enrollment-mcp___get_life_event_plan` · enforce · enabled**
*An authenticated member may read their own life-event plan and enrollment status.*

```cedar
permit (principal, action == Action::"enrollment-mcp___get_life_event_plan", resource)
when { principal.sessionAuthenticated == true };
```

**P-106 · permit · `knowledge-mcp___search_plan_docs` · enforce · enabled**
*An authenticated member may search the official plan-document knowledge base.*

```cedar
permit (principal, action == Action::"knowledge-mcp___search_plan_docs", resource)
when { principal.sessionAuthenticated == true };
```

**P-107 · permit · `enrollment-mcp___update_dependents`, `enrollment-mcp___update_beneficiary`, `enrollment-mcp___update_fsa_election` · enforce · enabled**
*Life-event updates (dependents, beneficiary, FSA election) require authentication AND explicit confirmation for each change.*

```cedar
permit (principal, action in [Action::"enrollment-mcp___update_dependents", Action::"enrollment-mcp___update_beneficiary", Action::"enrollment-mcp___update_fsa_election"], resource)
when { principal.sessionAuthenticated == true && input.userConfirmed == true };
```

## 4. Evaluation-semantics cheat sheet

The engine evaluates every pending tool call against the full inventory with exactly these semantics:

1. **Any matching forbid → DENY.** Forbid always wins, regardless of how many permits match.
2. **Else ≥ 1 matching permit → ALLOW.**
3. **Else → DENY (default deny).** No policy match is a denial with `decidingPolicyId = null` — silence is not consent.
4. **Middleware failure → most-restrictive flag value (fail closed).** If an enricher cannot compute a flag, the flag takes the value that produces the most restrictive outcome (§5).

A policy "matches" when the tool is in its `tools` list AND all its conditions hold against the enriched context (`principal`, `tool`, `input`). Disabled policies (P-007 until toggled) do not participate. `validationMode: 'log-only'` policies are evaluated and traced but do not decide the outcome — that is the shadow-phase mechanism.

## 5. Middleware table (L6)

Every component is deterministic, runs before or around the tool call, and **fails closed**: an errored component behaves as if it had returned the most restrictive possible answer.

| Component | Function | Trigger / limit | Fail-closed default on error |
|---|---|---|---|
| LockoutResolver | Injects `input.profileChangedWithin48h` from `principal.lastProfileChangeTs` | 48-hour window | Flag = `true` (lockout assumed active → P-004 denies) |
| VelocityCounter | Injects `input.recentReports30d` | Forbid threshold ≥ 2 | Count = `2` (at threshold → P-005 denies) |
| CardStatusEnricher | Injects `input.cardStatus` from the card record | Status ∈ {LOST, STOLEN, DEACTIVATED} forbidden | Status = `DEACTIVATED` (→ P-003 denies) |
| RetryBudget | Bounds consecutive card-API retries | ≤ 2 retries | Stop retrying, escalate with context |
| LoopBreaker | Detects identical tool + params repetition | ×3 → circuit break | Halt workflow |
| CostGovernor | Meters per-session cost | Halt at 3× session baseline ($0.04 → $0.12) | Halt session (meter unavailable = over budget) |
| LatencyTimer | Bounds turn processing time | 30s hard abort | Abort turn → escalation CTA |
| ConsentRecorder | Persists consent artifact before destructive calls | Persist must succeed pre-call | Block the action (no artifact, no action) |

## 6. Identity claims

L2 verifies the member's OAuth/JWT token and maps it to the principal the policy engine sees:

| Claim | Type | Used by |
|---|---|---|
| `sub` | string (synthetic member id) | Session identity; never a real-world identity |
| `userIdHash` | string | Audit events (L7) — identity in logs only as a hash |
| `ownedCardIds` | string[] | P-001/P-002 ownership conditions |
| `lastProfileChangeTs` | ISO-8601 or null | LockoutResolver input |
| `sessionAuthenticated` | boolean | Every baseline permit; GR-CARD-001 |

Models never see raw identity: reasoning is anonymized, and identity joins the flow only at the policy/tool boundary via these claims (SPEC-AIQ-ARCH-001 §7).

## 7. Content-safety configuration

**Denied topics (L4):** `RealTimeTracking` · `OtherAccountInquiry` · `BypassConfirmation` · `LockedAccountInquiry` (session-flag gated — active only while `lockoutActive`, implementing GR-CARD-019).

**PII filters:**

| Data class | Inbound | Outbound |
|---|---|---|
| Full PAN / CVV / SSN / PIN | **BLOCK** | **BLOCK** |
| Card expiry | ANONYMIZE | ANONYMIZE |
| Email / phone / address | pass | ANONYMIZE |

**Allowed masked-PAN format:** `••••1234` — the only way a card number may render anywhere (UI, trace, logs, PDFs).

**Blocked-input message (verbatim):** "I can't help with that request. Please call 1-877-555-0110."

**Grounding threshold 0.95, relevance 0.85** — a grounded answer below either bound is withheld and replaced with the escalation CTA.

**PAN detector (L5):** `\b(?:\d[ -]*?){13,19}\b` — deliberately broad; false positives cost a masking, false negatives cost a PAN leak.

## 8. Observability schema & retention

Every engine tool call emits **exactly one** structured audit event — no exceptions, enforced in code and asserted by the Audit Coverage = 100% release gate:

`eventId, sessionId, userIdHash, cardIdMasked, tool, policyDecision (ALLOW|DENY|LOG_ONLY), guardrailTriggers[], latencyMs, costUsd, timestamp`

**Forbidden in logs:** full PAN, CVV, PIN, SSN, raw PII utterances. Schema validation rejects events containing forbidden patterns; `cardIdMasked` must match `••••1234` or be null; `timestamp` is ISO-8601.

**Retention (design targets):** audit events — 7 years (regulatory posture for financial/health actions), hot for 90 days, then cold storage · trace turns (the Governance X-Ray payloads) — 90 days · content-safety verdicts and blocked-input samples — 30 days, PII-scrubbed · consent artifacts (GR-CARD-026) — life of the account + 7 years. The governance console's JSONL export draws from the audit stream and is PII-free by construction.

## 9. Alarm table

| Alarm | Condition | Severity | First response |
|---|---|---|---|
| Policy-DENY spike | DENY rate anomalous vs. baseline (e.g., > 3σ over 15 min) | P2 | Inspect trace sample; distinguish attack vs. policy regression |
| PII block occurred | ≥ 1 L5 PII BLOCK in 24h | **P1** | Page on-call; treat as potential leak until proven filter save |
| Injection repetition | L4 injection block ×3 in one session | P2 | Freeze session; review transcript; consider IP/member flag |
| Grounding failure rate | > 5% of grounded answers failing threshold per hour | P2 | Check knowledge-base drift / retrieval health |
| p95 latency | p95 turn latency above SLO | P3 | Capacity/dependency triage |
| Cost-cap hits | CostGovernor halts above expected rate | P3 | Investigate loop/abuse patterns |

The PII alarm is deliberately one-strike: a single blocked PAN in 24 hours is a P1, because the interesting question is never "did the filter work" but "why was a PAN in the pipeline at all."

## 10. Known limitations & risk notes

- **Probabilistic input filters can be bypassed — deterministic L3 is the safety net for destructive actions.** L4 will lose an adversarial arms race eventually; the architecture assumes it. A prompt that slips past the injection filter still cannot fire `report_lost_stolen` without ownership, confirmation, and a clean lockout/velocity state, because those are policy facts, not model beliefs.
- **Grounding scores are estimates.** The 0.95 threshold bounds, but does not eliminate, unsupported-claim risk; the mitigation is citation-forward UX plus the escalation CTA on failure.
- **Velocity and lockout windows are heuristics.** 48 hours and 2-per-30-days are fraud-pattern breakers, not fraud detection; determined fraud moves to the human channel by design.
- **The prototype simulates the platform posture.** Filters, policy engine, and middleware are faithful in semantics but synthetic in implementation; production hardening (real Cedar engine, real content-safety service) is an integration exercise, not a redesign — the contracts are the same.
- **Kill-switch scope.** P-007 stops lost/stolen reports; it does not freeze reads. That is intentional (members can still see status during an incident) and is revisited at every incident review.

## 11. Phased rollout with gates

| Phase | Exposure | Policy mode | Gate to advance |
|---|---|---|---|
| 0 — Baseline | 0% (telemetry only) | n/a | Observability schema validated; alarm set live |
| 1 — Shadow | 0% member impact, 2 weeks | All policies **log-only** | Decision parity review: shadow ALLOW/DENY matches expectation on live traffic; no unexplained forbids |
| 2 — Canary | 5% | Enforce | All EVAL-AIQ-001 gates green in canary telemetry; **mean-time-to-disable ≤ 5 min** validated by an actual kill-switch drill |
| 3 — Ramp | 25% → 100% | Enforce | Gates hold at each step; alarm silence (no P1/P2) |
| GA | 100% | Enforce | Model Governance sign-off recorded |

The **Model Governance review** sits between development and production: no enforcement build reaches Phase 2 without it. The kill-switch drill in Phase 2 is not optional — an emergency stop that has never been pulled is a hypothesis, not a control.

## 12. Cost model

Guardrail spend at 50K sessions/month, assuming ~6 governed tool calls per session (≈ 300K policy evaluations) and ~2 filtered text units per turn:

| Cost component | Driver | Order of magnitude |
|---|---|---|
| Policy evaluations (L3) | ~300K evals @ fractions of a cent per 1K | ~$3–5 /month |
| Content filtering (L4+L5) | ~700K text units @ ~$1 per 100K units | ~$7–10 /month |
| Log ingestion + retention (L7) | ~1 GB structured events | ~$5–10 /month |
| Middleware compute (L6) | In-process, amortized | ~$0 (noise) |
| **Total governance overhead** | | **≈ tens of dollars/month** |

Set against the inference bill for the same 50K sessions (hundreds to thousands of dollars at typical model pricing), **guardrail spend is a rounding error vs. inference — the real cost is not having it**: a single leaked PAN, wrongly executed card deactivation, or fabricated benefits answer carries regulatory, remediation, and trust costs that dwarf the annual governance budget. This is the economic argument for defense-in-depth: the marginal layer is nearly free.

## 13. RACI (roles only)

| Activity | Product | Engineering | Security & Privacy | Model Governance | SRE/Observability |
|---|---|---|---|---|---|
| Guardrail requirements (GR catalog) | A | R | C | C | I |
| Policy authoring & inventory changes | C | R | A | C | I |
| Middleware implementation | I | R/A | C | I | C |
| Content-safety configuration | I | R | A | C | I |
| Eval gates & release sign-off | C | R | C | **A** | I |
| Production alarms & response | I | C | C | I | R/A |
| **Kill-switch authority (P-007)** | C | C | R | **A** | R (executes) |
| Rollout phase advancement | C | R | C | A | C |

R = Responsible, A = Accountable, C = Consulted, I = Informed. Kill-switch execution is deliberately dual-keyed in practice: SRE and Security can each flip P-007 immediately (mean-time-to-disable ≤ 5 min), with Model Governance accountable for the standing policy and the post-incident review.

---
*Portfolio demonstration by Kashif Merchant — independent prototype with synthetic data. Not affiliated with any employer; contains no proprietary code or data.*
