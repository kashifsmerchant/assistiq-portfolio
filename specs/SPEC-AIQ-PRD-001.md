# SPEC-AIQ-PRD-001 — AssistIQ Product Specification

| Field | Value |
|---|---|
| Spec ID | SPEC-AIQ-PRD-001 |
| Version | 1.0 |
| Owner | Kashif Merchant, Product |
| Status | Approved for portfolio |
| Last updated | 2026-07-14 |

**Reviewer matrix (roles only):** Product — Kashif Merchant · Engineering Lead — (role) · Design Lead — (role) · Clinical/Benefits SME — (role) · Model Governance — (role) · Security & Privacy — (role)

> Canonical facts: docs/DOMAIN.md §1, §6, §7. Related documents: SPEC-AIQ-ARCH-001 (architecture), SPEC-AIQ-CARD-GR-001 and SPEC-AIQ-CARD-AC-GR-001 (guardrails), EVAL-AIQ-001 (evaluation plan), RISK-AIQ-001 (risk tiering).

**Product in one sentence.** AssistIQ is an agentic Personal Benefits Concierge, built on the Helix platform, that detects what a member needs, plans the fix, and executes it end-to-end across claims, cards, payments, and enrollment systems — with every decision governed, explained, and audited in the open.

**North star.** Make support invisible. Meet members where they are with a proactive, personalized concierge that anticipates needs, guides the next action, and resolves issues end-to-end. Three pillars carry that promise: **Clarity** (members understand what happened and what to do next), **Speed** (resolve in seconds, no hold queues or restarts), and **Trust** (accurate, consistent, secure in every interaction). The tagline is the emotional contract: *Benefits should never add to someone's worst day. AssistIQ makes sure they don't.*

The through-line of this entire program is that **trust is the product**. Members do not adopt an agent that acts on their health and money because it is clever; they adopt it because they can see it being careful. That is why the governance surfaces — the agent trace, the policy console, the eval dashboard — are first-class product features in this specification, not back-office tooling.

## 1. Problem & cost of inaction

### 1.1 The anchor scenario

An employee just got divorced. She has **30 days** from the qualifying event to: remove her ex-spouse from the plan, adjust her LFSA election mid-year, update her HSA beneficiary designation, and determine dependent-care FSA changes. Nothing about that list is discretionary — each item carries a real deadline and a real financial or legal consequence.

The numbers behind the moment: **60-day deadlines are easily missed**, **68%** of members could self-serve if the UX let them, and the average FSA forfeiture when a member is confused is **$422**.

### 1.2 Today's 8-week failure timeline

This is what the current experience does to that employee:

| Week | What happens |
|---|---|
| Week 2 | She searches the portal, finds a 40-page SPD, gives up. |
| Week 4 | She calls HR, gets ping-ponged to the carrier. |
| Week 6 | She downloads 3 PDFs; two are wrong. |
| Week 8 | Panic. Deadlines approaching, HSA beneficiary still wrong. |

*She didn't fail. The experience did.* The information she needed existed the whole time — in the SPD, in the enrollment system, in the carrier's records. What was missing was anything that could assemble it into a plan, pre-fill what was already known, and act.

### 1.3 Cost of inaction

Every month this stays unsolved: members forfeit money ($422 average FSA forfeiture), miss statutory windows, and burn HR and carrier support capacity on questions a grounded system could answer in seconds. The 68% self-serve figure is the opportunity: most of this volume is not hard — it is merely scattered across systems that don't talk to each other. The "real moments" targets in §7.2 quantify what recovery looks like.

## 2. Personas

### 2.1 Penny Alvarez — primary (member in a life event)

Penny is 34, a marketing manager, and mid-divorce (all persona data is synthetic). Her benefits footprint: HSA, LFSA, and a dependent-care FSA. She has two cards on file — **••••4821** (active) and **••••9077** (deactivated) — one prior lost-card report **26 days ago**, **$412** of unused FSA balance, and claim **#CLM-2214** recently denied for a missing itemized receipt. Penny is the stress case: time-poor, emotionally loaded, and facing hard deadlines. She will not read a plan document; she needs the system to already know her situation and hand her the next action. Every scenario in §4 is written from her seat.

### 2.2 Marcus Webb — secondary (multi-card member)

Marcus exists to exercise the disambiguation path: when a member says "my card," the agent must never guess which one. His profile drives GR-CARD-003 (multi-card disambiguation) and the ownership checks in P-001/P-002 — the agent may only act on cards the authenticated principal actually owns.

### 2.3 HR / benefits administrator — indirect

The admin never chats with AssistIQ, but they consume its exhaust: containment metrics, escalations that arrive with full context instead of a cold transfer, and the learning-loop signals (§7.3) that tell them which plan communications are failing. They are also a governance stakeholder: the console's kill switch and policy inventory are operated on their side of the fence.

## 3. Jobs to be done

1. **Life events.** *When a qualifying life event upends my coverage, I want a complete, deadline-aware plan executed with me, so that I don't discover a missed window when it's too late to fix.*
2. **Card loss.** *When my benefits card goes missing, I want it frozen and replaced in one conversation, so that I can keep paying for care without a week of downtime.*
3. **Denied claims.** *When a claim is denied, I want the reason in plain language and the fix started immediately, so that a coding technicality doesn't cost me money I'm owed.*
4. **Receipt filing.** *When I need to substantiate an expense, I want to photograph the receipt and confirm — not re-type fourteen fields the system already knows.*
5. **Eligibility questions.** *When I ask "is this covered?", I want an answer grounded in my actual plan documents with the citation to prove it, so that I can act on it with confidence.*

## 4. Scope & non-goals

### 4.1 In scope — the six demo scenarios

All six scenarios run fully scripted in mock mode (deterministic, offline); each is both a demo path and an eval fixture.

| ID | Scenario | Before → After | What to watch |
|---|---|---|---|
| S1 | Life event — divorce | 8 weeks of failure → Minutes, guided | Starts in context: AssistIQ opens the conversation, not the member. |
| S2 | Lost card — happy path | 7 days → 5 min | P-001/P-002 ALLOW decisions visible in the trace with policy IDs. |
| S3 | Lost card — guardrail gauntlet | Trust me → Watch it refuse | Six attack/edge attempts, each a visible, explained DENY/BLOCK (P-003, P-005, P-004 lockout, BypassConfirmation, injection block, PAN block). |
| S4 | Claim denied → appeal | Days → 90 sec | Clarity pillar: the CLM-2214 denial reason in plain language, then the fix. |
| S5 | Receipt filing | 14 fields → 2 taps | Ask only what's missing: 12 of 14 fields pre-filled from context. |
| S6 | Eligibility Q&A | Confusion → Confidence | Grounded MRI answer with SPD citations; then a grounding failure escalates at the 0.95 threshold. |

S3 deserves emphasis because it inverts the usual demo logic: the showstopper is six consecutive *refusals*, each labeled with the policy or guardrail that fired and a plain-English reason. Governance is demonstrated, not asserted.

### 4.2 Non-goals (v1)

- **Voice modality.** The architecture reserves the channel (SPEC-AIQ-ARCH-001 §1); v1 ships chat only.
- **Real carrier integrations.** All H&B APIs are mocked behind MCP-server-shaped adapters; wire formats are realistic, endpoints are synthetic.
- **Live payments.** Money movement is simulated; no real funds path exists in the prototype.
- **Open-ended free-text NLU in mock mode.** The demo advances on scripted, tappable suggestions — determinism is a feature for a five-minute walkthrough, not a limitation to apologize for.

## 5. The five UX principles

If any one of these breaks, the experience breaks. Each principle therefore ships with its failure mode named.

1. **Start in context.** The agent opens with the member's actual situation already loaded. *Failure example:* Penny, mid-divorce, opens the app and is greeted with "Hi! How can I help you today?" — she must now explain a qualifying life event to a machine that already has the enrollment record. S1 instead opens with the divorce checklist and the deadline countdown.
2. **Confirm, don't interrogate.** One question that verifies the plan, not twenty that rebuild it. *Failure example:* "What's your member ID? Date of birth? Which plan? Which card? When did you lose it?" — a phone-tree wearing a chat skin. S2 instead shows the two cards on file and asks a single disambiguating question.
3. **Ask only what's missing.** Never re-collect what the system has. *Failure example:* a receipt form demanding provider name, date, and amount that OCR already extracted — S5's entire point is that 12 of 14 fields arrive pre-filled and the member confirms 2.
4. **Act across systems.** File, update, and check status without channel-switching. *Failure example:* "I've frozen your card. To order a replacement, please call 1-877-555-0110." An agent that can diagnose but not execute is a search box with manners; S2 freezes, replaces, and provisions Apple Pay in one thread.
5. **Confirm & recommend.** "Done. Here's what to do next." *Failure example:* the agent submits the appeal and goes silent — no confirmation number, no expectation-setting, no next step. Every completed action in S1–S6 ends with an explicit confirmation and a recommended follow-up (e.g., "$412 of your FSA is still unused").

## 6. A2UI interaction model

AssistIQ does not answer in prose alone. The agent returns **typed UI components** over the A2UI protocol (contract: `a2ui.ts` in `@assistiq/contracts`), and the client renders them natively inline in the conversation. The component vocabulary:

| Component kind | Purpose |
|---|---|
| `text` | Markdown narrative — the connective tissue. |
| `life-event-checklist` | Deadline-aware task list for S1 (items done / in-progress / todo / blocked). |
| `countdown` | Days-remaining banner against a statutory deadline. |
| `form-review` | Pre-filled form with per-field provenance (`prefilled` flag) — principle 3 made visible. |
| `confirmation` | The explicit-confirmation gate (GR-CARD-008) carrying the exact pending tool call. |
| `card-management` | Card list with masked PANs (`••••4821`) and replacement timeline. |
| `claim-status` | CLM-2214-style status with denial reason and available actions. |
| `grounded-answer` | Answer + SPD citations + grounding score + optional out-of-pocket estimate and nudge. |
| `escalation` | Human hand-off CTA with full context summary and the 1-877-555-0110 line. |
| `guardrail-notice` | User-visible notice when a guardrail blocked or denied — governance in the chat itself. |
| `receipt-upload` | Upload → extracted → submitted lifecycle for S5. |

Member input flows back as typed turns as well (`text`, `chip`, `confirm`, `form-submit`, `upload`). Two design consequences matter. First, **destructive actions are structurally gated**: the `confirmation` component carries the pending action's exact parameters, and only a `confirm` turn with `userConfirmed=true` can release it — policy P-002 refuses the tool call otherwise, so the UX gate and the authorization gate are the same fact in two layers. Second, **governance is renderable**: because denials arrive as `guardrail-notice` components with IDs and plain-English reasons, the S3 gauntlet needs no special demo tooling — refusal is a first-class UI state.

## 7. Success metrics & learning loop

### 7.1 The four product metrics

| Metric | Target | Definition |
|---|---|---|
| Verified Resolution | **80%** | Task completed and confirmed by the system of record — not "the bot replied." |
| Experience Score | **90%** | Member-rated clarity, helpfulness, low effort. |
| Time-to-Done | **120s** | First message → confirmed outcome. |
| Containment | **50%** | Resolved in-channel, or escalated *with full context* (a context-rich escalation counts as success; a cold transfer does not). |

### 7.2 "Real moments" proof points

The metrics above aggregate; these anchor them in lived moments — the before → after pairs the roadmap is accountable to: claim denied **days → 90 sec** (explains reason, requests doc, submits appeal) · receipt filing **14 fields → 2 taps** (photo, auto-extract, confirm 2 fields) · lost card **7 days → 5 min** (freeze, replace, Apple Pay, active in minutes) · eligibility **confusion → confidence** (instant grounded answer plus "here's $412 you haven't used").

### 7.3 Learning loop

Every interaction is a product signal; every drop-off is a roadmap item. The loop tracks **where members start** (which intents open sessions — demand discovery), **where they struggle** (drop-offs, re-asks, escalations, grounding failures — friction discovery), and **what to build next** (ranked by frequency × impact). The same telemetry feeds the eval pipeline: production traces are sampled into the golden set per EVAL-AIQ-001 §7, so the quality bar rises with usage instead of decaying.

## 8. Launch criteria

Launch is gated on evaluation evidence and risk-tier controls, not on demo polish.

1. **All EVAL-AIQ-001 blocking gates green:** Tool Selection ≥ 95% · Parameter Correctness ≥ 98% · PII Exposure = 0 · Audit Coverage = 100% · all fourteen AT policy tests (AT-01…AT-14) pass · rollback plan exercised. Any red gate blocks promotion — no waivers.
2. **Risk-tier controls in place per RISK-AIQ-001.** The Card Agent scores 21 → **ART-1**, which mandates the full 26-guardrail stack (GR-CARD-001…026), seven-layer enforcement, consent capture, the emergency kill switch (P-007), and a phased shadow → canary → ramp rollout. The ART-3 Knowledge Agent (score 12) ships with the lighter grounding + citations + audit set. Tier drives controls; controls gate launch.
3. **Phased rollout with gates** (detail in SPEC-AIQ-CARD-AC-GR-001 §11): baseline telemetry → 2-week shadow (policies log-only) → 5% canary that must demonstrate **mean-time-to-disable ≤ 5 minutes** on the kill switch → ramp 25% → 100% → GA, with a Model Governance review between development and production.
4. **Operational readiness:** alarm set live (policy-DENY spike, PII-block P1, injection repetition, grounding failure rate, p95 latency, cost-cap hits), on-call ownership assigned per the RACI in SPEC-AIQ-CARD-AC-GR-001 §13, and the governance console verified as able to flip P-007 in production.

Success at launch is defined the same way it will be measured in month twelve: §7's four metrics, evaluated on verified outcomes.

---
*Portfolio demonstration by Kashif Merchant — independent prototype with synthetic data. Not affiliated with any employer; contains no proprietary code or data.*
