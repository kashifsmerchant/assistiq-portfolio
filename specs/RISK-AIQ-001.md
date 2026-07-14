# RISK-AIQ-001 — AI Risk Tier Assessment: AssistIQ

| Field | Value |
|---|---|
| Spec ID | RISK-AIQ-001 |
| Version | 1.0 |
| Owner | Kashif Merchant, Product |
| Status | Approved for portfolio |
| Last updated | 2026-07-14 |

**Reviewer matrix (roles only):** Product — Kashif Merchant · Model Governance — (role) · Security & Privacy — (role) · Legal/Compliance — (role) · Engineering Lead — (role)

> Canonical facts: docs/DOMAIN.md §4. Source of truth for register rows: `@assistiq/contracts` `RISK_REGISTER`. Controls detail: SPEC-AIQ-CARD-AC-GR-001. Verification: EVAL-AIQ-001.

**Why tiering exists.** "How much governance does this AI component need?" is not a matter of taste. AI Risk Tiering 3.0 makes it arithmetic: five scored dimensions, summed to a total, mapped to a tier — and **the tier drives the controls**. The framework's job is to prevent both failure modes of AI governance: the under-governed high-stakes agent (a card-deactivating workflow shipped like a chatbot) and the over-governed low-stakes one (a Q&A feature strangled by controls designed for money movement).

## 1. The AI Risk Tiering 3.0 framework

Each AI component is scored on five dimensions. Anchors are fixed; scorers choose the best-fitting anchor, never interpolate.

**Inherent Risk of Use** — what the capability could do wrong if everything else worked:

| Anchor | Score |
|---|---|
| Low | 1 |
| Medium | 3 |
| High | 5 |

**Autonomy Level** — how much human oversight sits in the loop:

| Anchor | Score |
|---|---|
| Restricted / Directed | 2 |
| Collaborative / Human-in-the-Loop | 3 |
| High / Human-on-the-Loop | 4 |
| Full / Human-out-of-the-Loop | 5 |

**Action Impact** — the blast radius of a wrong action:

| Anchor | Score |
|---|---|
| Minor / Localized | 2 |
| Operational / Functional | 3 |
| Systemic / Strategic-Financial | 4 |

**Information Classification** — the sensitivity of data the component touches:

| Anchor | Score |
|---|---|
| Internal | 2 |
| Confidential — no PII/PHI/PCI | 3 |
| Confidential-PII | 4 |
| Confidential — PHI and/or PCI | 5 |

**Scale of Impact** — how many people/transactions a failure reaches:

| Anchor | Score |
|---|---|
| Low | 2 |
| Medium | 3 |
| High | 4 |

**Tier mapping:** total **≥ 20 → ART-1** (maximum controls) · **15–19 → ART-2** · **≤ 14 → ART-3**.

Two design choices deserve note. Autonomy scores *human absence*, not capability — a modest model running unattended is riskier than a strong one with a human gate. And Information Classification tops out at PHI/PCI (5) because in health benefits, data exposure is frequently the worst realistic outcome, worse than most action failures.

## 2. Scoring worksheet

For each new component, complete the worksheet with written justification per dimension — the sentence, not just the number, is what governance reviews.

| Dimension | Anchor chosen | Score | Justification (required) |
|---|---|---|---|
| Inherent Risk of Use | | | What is the worst plausible outcome of intended use? |
| Autonomy Level | | | Where exactly is the human? What can execute without one? |
| Action Impact | | | What does one wrong action break, and for how long? |
| Information Classification | | | Highest data class touched anywhere in the flow, including logs |
| Scale of Impact | | | Members/transactions reachable in one failure window |
| **Total** | | **Σ** | Tier: ≥ 20 ART-1 · 15–19 ART-2 · ≤ 14 ART-3 |

Scoring guidance: score the **component as deployed**, not as imagined (a HITL checkpoint you plan to remove later scores as removed); score data class by the **highest** classification touched anywhere including telemetry; when two anchors both seem defensible, take the higher and let the review argue it down — the asymmetry of governance mistakes favors over-scoring.

**Worked example (illustrative — not a register row).** Suppose AssistIQ later adds a Proactive Outreach Agent that sends unsolicited "you have $412 unused" nudges. Inherent Risk: Medium (3) — a wrong nudge misleads but cannot mutate anything. Autonomy: High / Human-on-the-Loop (4) — messages send without per-message approval; a human monitors campaigns. Action Impact: Minor / Localized (2) — the action is a message, reversible by a correction. Information Classification: Confidential-PII (4) — targeting logic consumes member-level balances and events. Scale: Medium (3) — campaigns batch across populations. Total **16 → ART-2**: standard controls, and — per the §6 triggers — any move toward auto-enrollment actions would force a re-score before shipping. The exercise takes ten minutes; the alternative is a launch-review debate with no shared arithmetic.

## 3. Canonical AssistIQ register

| Component | Inherent | Autonomy | Action Impact | Info Class | Scale | Total | Tier |
|---|---|---|---|---|---|---|---|
| Claims Agent | High (5) | HITL (3) | Operational (3) | PHI/PCI (5) | Medium (3) | **19** | **ART-2** |
| Claims AI (OCR + auto-adjudication) | High (5) | HITL (3) | Operational (3) | PHI/PCI (5) | Medium (3) | **19** | **ART-2** |
| Card Agent (lost/stolen + replacement) | High (5) | HITL (3) | Systemic (4) | PHI/PCI (5) | High (4) | **21** | **ART-1** |
| Q&A / Knowledge Agent | Low (1) | Full autonomy (5) | Minor (2) | Internal (2) | Low (2) | **12** | **ART-3** |
| Supervisor Orchestrator | Medium (3) | Human-on-the-Loop (4) | Minor (2) | Confidential no-PII (3) | Medium (3) | **15** | **ART-2** |

Reading the register: the Card Agent crosses into ART-1 on the two dimensions where it differs from the Claims Agent — a wrong card action is **systemic** (it disables a payment instrument tied to health funds, mid-care) and **high-scale** (the workflow is uniform across the whole membership, so a defect ships to everyone at once). The Knowledge Agent scores maximum autonomy (5) — it answers without a human gate — yet lands ART-3 because everything else about it is low-stakes: read-only, public-plan-document data, localized impact. Autonomy alone does not make a component dangerous; autonomy times consequence does. The Supervisor Orchestrator sits at exactly 15 — a reminder that routing logic with session context is a real risk surface even though it takes no member-visible action itself.

## 4. Tier → control-requirements matrix

| Requirement | ART-1 (maximum) | ART-2 (standard) | ART-3 (light) |
|---|---|---|---|
| Guardrail catalog | Full stack — all 26 GR-CARD guardrails | Domain-scoped subset | Grounding + citations |
| Enforcement layers | All seven (L1–L7) | L1–L3, L5, L7 | L5 grounding + L7 audit |
| Explicit confirmation + consent capture | Required (GR-CARD-008, GR-CARD-026) | Required for mutating actions | n/a (read-only) |
| Emergency kill switch | Required, drilled (P-007, MTTD ≤ 5 min) | Recommended | Not required |
| Rollout | Phased shadow → canary → ramp with gates | Standard rollout gates | Standard release |
| Eval gates | All blocking gates + full AT suite | Blocking gates | Grounding + safety gates |
| Governance review | Sign-off required pre-prod, per change | Sign-off at launch | Registration + audit |
| Audit coverage | 100%, alarmed | 100% | 100% |

One row is non-negotiable at every tier: audit coverage. Tiering right-sizes *prevention*; it never rations *evidence*.

## 5. Narrative: tier drives controls

The register is only useful if the tiers visibly change what gets built — and in AssistIQ they do.

**Card Agent, ART-1 (21).** The tier is why this one workflow carries the full 26-guardrail stack and seven-layer enforcement: deterministic ownership and confirmation policies (P-001…P-006), middleware velocity and lockout breakers, consent capture that blocks the action if the artifact can't persist, a drilled kill switch (P-007) with mean-time-to-disable ≤ 5 minutes as a release gate, and a shadow → canary → ramp rollout in which every phase advance requires green blocking gates (SPEC-AIQ-CARD-AC-GR-001 §11). None of this is paranoia; it is what a 21 costs.

**Knowledge Agent, ART-3 (12).** The same framework ships it with a deliberately lighter set: grounding threshold ≥ 0.95 with citations on every answer, escalation CTA on grounding failure, and 100% audit — but no confirmation gates, no kill-switch drills, no phased rollout. Wrapping a read-only Q&A surface in ART-1 controls would slow members down and teach the organization that governance is theater.

**The ART-2 middle (Claims Agent 19, Claims AI 19, Supervisor Orchestrator 15).** The standard tier is where most of the system lives, and its controls are the platform defaults: policy-as-code on every tool call, content safety both directions, HITL checkpoints on mutating actions (claim and appeal submission require explicit member confirmation via P-103), standard rollout gates, and the same non-negotiable 100% audit coverage. The Claims Agent at 19 is one point from ART-1 — which is exactly the kind of fact the register makes visible: any scope expansion on claims (§6) is pre-announced as a probable tier promotion, so the team can plan the ART-1 control build rather than discover it in review.

The pairing of extremes is the point: **one platform, two honest answers to "how much governance?"** — and both answers derive from the same arithmetic, so the next component gets scored, not debated.

## 6. Re-assessment triggers

A tier is a property of a configuration, not a permanent label. Re-assessment is mandatory on any of:

1. **Autonomy change** — any HITL checkpoint removed or weakened (e.g., auto-approving appeals below a threshold moves the Claims Agent's autonomy anchor, and likely its tier).
2. **New data class** — the component begins touching a higher classification anywhere in its flow, including logs and memory (e.g., the Knowledge Agent indexing member-specific documents would break its Internal (2) anchor immediately).
3. **Scope expansion** — new tools, new member populations, or new action types (e.g., adding `payments-mcp` access to any agent re-opens Action Impact and Scale).

Re-assessment repeats the §2 worksheet, is reviewed by Model Governance, and a tier increase applies its §4 controls **before** the triggering change ships — the control set travels with the tier, never behind it.

---
*Portfolio demonstration by Kashif Merchant — independent prototype with synthetic data. Not affiliated with any employer; contains no proprietary code or data.*
