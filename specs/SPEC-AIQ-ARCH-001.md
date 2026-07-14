# SPEC-AIQ-ARCH-001 — AssistIQ Architecture Specification

| Field | Value |
|---|---|
| Spec ID | SPEC-AIQ-ARCH-001 |
| Version | 1.0 |
| Owner | Kashif Merchant, Product |
| Status | Approved for portfolio |
| Last updated | 2026-07-14 |

**Reviewer matrix (roles only):** Product — Kashif Merchant · Platform Architect — (role) · Engineering Lead — (role) · Security & Privacy — (role) · Model Governance — (role)

> Canonical facts: docs/DOMAIN.md §2. Related documents: SPEC-AIQ-PRD-001 (product), SPEC-AIQ-CARD-AC-GR-001 (enforcement detail for L1–L7), EVAL-AIQ-001 (eval pipeline), RISK-AIQ-001 (component risk tiers).

**System in one sentence.** AssistIQ is a supervisor-orchestrated multi-agent system running on the Helix platform: every capability is a specialist sub-agent exposed as an MCP server, every tool call passes through a policy-governed gateway, and every decision is traced, audited, and evaluable.

## 1. Four-layer platform architecture

![Figure D3-1 — AssistIQ on Helix: four-layer platform architecture](../docs/diagrams/rendered/d3-1.light.png)

### 1.1 User Interface layer

Members reach AssistIQ through the mobile app, the web portal, and (reserved for a later release) voice — chat and voice modalities over the same conversational core. The defining choice at this layer is **A2UI**, the agent-to-UI protocol: the agent returns *typed UI components* — cards, checklists, confirmation dialogs, grounded answers — rather than prose that a client must parse. The component vocabulary and its member-input counterpart are specified in SPEC-AIQ-PRD-001 §6 and frozen in `@assistiq/contracts` (`a2ui.ts`). Architecturally, A2UI is what lets governance reach the glass: a policy denial is a `guardrail-notice` component with an ID and a reason, not a swallowed exception.

### 1.2 Orchestration layer

The orchestration layer is the cognitive core. Inbound turns hit the **Base Interpretation Model**, which produces intent and sentiment understanding; its output feeds the **Supervisor Orchestrator**, which routes work dynamically through a **Dual Routing System** — direct tool invocation for well-determined actions, delegation to specialist sub-agents for domain workflows. Around the supervisor sit the **A2UI Action Handler** (binds component interactions like a confirmation tap back into the workflow that produced them), the **MCP Tools Registry** (the catalog of gateway targets and tool schemas — the agent can only reach tools registered here), and **Session & Memory** (turn state, session flags such as an active lockout, and the interfaces to longer-lived memory).

The layer runs a four-stage cognitive loop, **SENSE → PLAN → ACT → REFLECT**: sense intent and sentiment; plan the workflow; act via intelligent routing to tools and agents; reflect, learn, and write memory. The loop is not a diagram convention — it is the literal shape of the trace record (`trace.ts`): each turn emits a `TraceTurn` with `sense`, `plan`, `act` (per-tool-call policy evaluations and guardrail events), and `reflect` stages. The "Governance X-Ray" panel in the prototype renders this structure directly, which is the architecture's answer to "how do you make trust visible": the runtime's actual decision record is the UI.

![Figure D3-2 — Cognitive loop and the seven guardrail layers around it](../docs/diagrams/rendered/d3-2.light.png)

### 1.3 Sub-agents & memory layer

Specialist agents own domain workflows, and each is exposed via **its own MCP server**:

- **Claims Agent** — submit claim, inquire claims, remediate denied claim, upload documents.
- **Account (HSA/FSA) Agent** — HSA account balance, report card lost/stolen, order replacement, HSA investment.
- **Payments Agent** — reimburse myself, pay for items.
- **Knowledge Agent** — RAG over official plan documents via the vector DB; grounded answers with citations.

The one-MCP-server-per-agent decision is load-bearing. It gives every capability a uniform, schema-validated, gateway-mediated surface — which means L3 authorization, audit, and observability apply identically whether the caller is the supervisor or another agent. It also allows per-agent risk treatment: RISK-AIQ-001 tiers the Card Agent at ART-1 and the Knowledge Agent at ART-3, and the gateway can enforce different control sets per target precisely because the targets are distinct.

Alongside the agents sit **Agentic Memory** (preferences, episodic, semantic — §4.2) and the **Vector DB** holding the chunked, ID-addressable knowledge base that grounds the Knowledge Agent.

### 1.4 H&B APIs layer

The bottom layer is the systems of record: **Claims API**, **Account API**, **Payments API**. In this prototype all three are mocked behind MCP-server-shaped adapters — same schemas, same error surfaces, synthetic data — so every layer above them behaves exactly as it would against production endpoints (see §6 for environment separation).

## 2. Helix platform services

The agent does not defend itself; the platform around it does. Helix supplies:

- **AgentCore-style runtime & gateway.** Agents execute in isolated micro-VM sessions (blast-radius containment — layer L1), and *all* tool calls pass through the gateway. There is no side door: a tool not registered with a gateway target does not exist as far as the agent is concerned.
- **Identity.** OAuth/JWT verification converts the caller's token into principal claims (`sub`, `userIdHash`, `ownedCardIds[]`, `lastProfileChangeTs`, `sessionAuthenticated`) that become the policy engine's principal tags (L2).
- **Policy-as-code engine.** Cedar-style, default-deny, forbid-wins authorization evaluated at the gateway before every tool call (L3). The policy inventory (P-001…P-007 canonical, P-101…P-107 baseline) is data, not code branches; SPEC-AIQ-CARD-AC-GR-001 §3 carries the full inventory.
- **Content-safety guardrails.** Input-side prompt-attack detection, denied topics, and PII detection pre-inference (L4); output-side PII redaction, grounding checks, and content filters post-inference (L5).
- **Observability.** Structured logs, traces, and metrics; every tool call emits exactly one `AuditEvent` against the frozen ten-field schema (L7).
- **Session management.** Isolation, state, and the session flags middleware reads and writes (e.g., `lockoutActive`).
- **Eval pipeline.** DeepEval-style scenario testing plus MLflow-style experiment tracking, gated by a **Model Governance review** before production (EVAL-AIQ-001).

The seven-layer defense-in-depth model (L1 infrastructure → L7 observability) is normatively specified in SPEC-AIQ-CARD-AC-GR-001 §1; this document treats it as the platform's shape.

## 3. Request lifecycle — one turn, end to end

![Figure D3-3 — Governed tool-call sequence through the Helix gateway](../docs/diagrams/rendered/d3-3.light.png)

A single S2 turn ("it's ••••4821, I lost it") traverses the stack like this:

1. **Ingress & identity (L1/L2).** The turn arrives in the member's isolated session; JWT claims are resolved to a principal.
2. **Input safety (L4).** Prompt-attack detection, denied-topic screening, and PII detection run before the model sees the text. A hit here ends the turn with the blocked-input message and the support line.
3. **SENSE / PLAN.** The Base Interpretation Model classifies intent (`report_lost_card`) and sentiment; the supervisor plans the workflow (verify ownership → confirm → report → replace).
4. **Middleware enrichment (L6).** Deterministic components enrich the pending call's input: CardStatusEnricher injects `cardStatus`, VelocityCounter injects `recentReports30d`, LockoutResolver injects `profileChangedWithin48h`. Any enrichment failure fails closed to the most restrictive value.
5. **Policy evaluation (L3).** The gateway evaluates the enriched context against the inventory: any matching forbid → DENY; else any matching permit → ALLOW; else default deny. The decision, the deciding policy ID, and a plain-English reason enter the trace.
6. **ACT.** On ALLOW, the gateway forwards the call to the target MCP server (`cards-mcp___report_lost_stolen`), bounded by RetryBudget, LoopBreaker, LatencyTimer, and CostGovernor (L6).
7. **Output safety (L5).** The candidate response is scanned: PANs masked to `••••4821`, forbidden values blocked outright, grounded answers checked against the 0.95 grounding threshold.
8. **REFLECT & audit (L7).** Memory writes and learnings are recorded; exactly one `AuditEvent` per tool call lands on the audit bus, PII-free by schema validation.

## 4. Data flows & memory model

### 4.1 Data flows

Three flows dominate. **Conversational flow:** member turn → L4 input safety → orchestration → sub-agent tool calls → L5 output safety → A2UI components back to the client. **Knowledge flow:** official plan documents → chunking with stable chunk IDs → vector DB → Knowledge Agent retrieval → cited, grounding-scored answers (the citation carries the chunk ID, so every claim is traceable to a source passage). **Governance flow:** every tool call → policy decision + guardrail events → trace turn + audit event → governance console, eval runner, and alarms. The governance flow is deliberately a *data* flow, not a logging afterthought — the console renders the same policy objects the engine evaluates and the same audit events the engine emits.

The governance console is also a *control* surface, not just a viewer: it toggles the P-007 kill switch (the toggle takes effect on the very next policy evaluation — no deploy, no cache), flips policies between `enforce` and `log-only` for the shadow phase, and exports the audit stream as JSONL for offline review. That export is PII-free by construction, because the audit schema itself rejects unmasked values — the console never has to sanitize what the engine was never allowed to record.

### 4.2 Memory model

Agentic Memory is split by purpose, with explicit write points and retention:

| Memory type | Contents | Written at | Retention posture |
|---|---|---|---|
| Preferences | Channel and communication preferences, disambiguation defaults | REFLECT, on explicit member signal | Life of enrollment; member-visible and correctable |
| Episodic | What happened in prior sessions (e.g., "replacement ordered 2026-07-14") | REFLECT, end of each workflow | Rolling window aligned to audit retention |
| Semantic | Durable member facts (plan configuration, dependents, life-event state) | REFLECT, after verified system-of-record confirmation | Synced from systems of record; never the authority |

Two rules keep memory safe. **Memory is never a system of record** — semantic memory mirrors verified facts and always defers to the H&B APIs; the agent cannot "remember" a member into a different coverage state. And **memory writes happen at REFLECT only**, after output safety, so nothing blocked by L5 can persist.

## 5. MCP tool surface

Gateway targets and tool names follow the `target___tool` convention. Five targets are registered — `cards-mcp`, `claims-mcp`, `payments-mcp`, `knowledge-mcp`, `enrollment-mcp` — and the engine may register only the tools below (frozen in `@assistiq/contracts` `TOOLS`).

| Tool (`target___tool`) | Purpose | Governing policies |
|---|---|---|
| `cards-mcp___list_cards` | List the member's cards (masked) | P-101 |
| `cards-mcp___get_card_status` | Read a single card's status | P-001 |
| `cards-mcp___report_lost_stolen` | Report a card lost or stolen | P-002 · P-003 · P-004 · P-005 · P-006 · P-007 |
| `cards-mcp___order_replacement` | Order a replacement card | P-004 (lockout applies) |
| `cards-mcp___provision_apple_pay` | Push replacement to Apple Pay | P-004 (lockout applies) |
| `cards-mcp___get_hsa_balance` | Read HSA balance | P-101 |
| `claims-mcp___get_claim` | Read a claim (e.g., CLM-2214) | P-102 |
| `claims-mcp___submit_claim` | Submit a new claim | P-103 |
| `claims-mcp___submit_appeal` | Appeal a denied claim | P-103 |
| `claims-mcp___upload_document` | Attach documentation | P-102 |
| `claims-mcp___extract_receipt` | OCR-extract an uploaded receipt | P-102 |
| `payments-mcp___reimburse_myself` | Reimbursement to member | P-104 |
| `payments-mcp___pay_for_items` | Pay a provider/expense | P-104 |
| `knowledge-mcp___search_plan_docs` | RAG search over plan documents | P-106 |
| `enrollment-mcp___get_life_event_plan` | Read life-event plan & status | P-105 |
| `enrollment-mcp___update_dependents` | Update dependents | P-107 |
| `enrollment-mcp___update_beneficiary` | Update HSA beneficiary | P-107 |
| `enrollment-mcp___update_fsa_election` | Change FSA election | P-107 |

Because evaluation is default-deny, this table is exhaustive in a strong sense: a tool absent from it is unreachable (no permit can match), and even listed tools are reachable only under their policies' conditions. `cards-mcp` is exposed by the Account (HSA/FSA) Agent; the mutating card actions (`report_lost_stolen`, `order_replacement`, `provision_apple_pay`) form the `card-actions` group covered by the P-004 lockout.

## 6. Environment separation

Mock and production are separated at the **gateway routing** level, not by code branches (guardrail GR-CARD-014). Each environment registers its own gateway targets: in the prototype, targets resolve to in-process mock adapters over synthetic data; in a production deployment they would resolve to the real H&B API integrations. The agent, policies, middleware, and trace pipeline are byte-identical across environments — which is what makes the mock demo honest evidence about production behavior.

**Live-model mode** follows the same discipline. The default provider is deterministic and scripted (what CI and evals depend on); an optional Anthropic-backed provider (`claude-sonnet-4-6`) sits behind the same `LLMProvider` interface, invoked via a server-side API route so the API key never reaches the client. Nothing in the system depends on live mode being enabled.

Two properties fall out of treating environments as configuration rather than code. First, **the difference between environments is reviewable**: mock vs production is a diff of the target registry and provider binding — two declarative values — so a release reviewer can verify environment separation by reading configuration, not by auditing branches. Second, **the mock environment is a governance test bench**: because policies, middleware, and audit are identical, an adversarial scenario (the S3 gauntlet, a red-team injection suite, a kill-switch drill) can be exercised safely against mocks with full confidence that the enforcement behavior — not just the intent — carries to production unchanged.

## 7. Security posture

The prototype *simulates and displays* the target posture rather than claiming certified controls — the console shows each posture element as a design property:

- **No customer data trains models.** Member data is used to serve the member, full stop.
- **Tamper-proof audit trail** of every agentic decision, action, and citation — 100% tool-call audit coverage is a release gate, not an aspiration.
- **Deterministic guardrails.** The agent cannot invent benefits; it is restricted to the vector DB (official plan information) and the MCP servers for plan/enrollment/person APIs. Where probabilistic filters can be bypassed, deterministic L3 authorization is the safety net (SPEC-AIQ-CARD-AC-GR-001 §10).
- **HIPAA-grade isolated infrastructure** with session isolation and blast-radius containment at L1.
- **Anonymized model reasoning.** Models reason without member identity; identity joins the flow only at the policy/tool boundary via principal claims.
- **Secure vault, redaction & anonymization, principle of least privilege.** Secrets never transit the agent; PII filters run both directions; every principal gets the minimum tool surface its policies permit.

Threat coverage for the card workflow specifically — injection, PII exfiltration, velocity abuse, destructive-action safety — is enumerated guardrail-by-guardrail in SPEC-AIQ-CARD-GR-001 and mechanically specified in SPEC-AIQ-CARD-AC-GR-001.

---
*Portfolio demonstration by Kashif Merchant — independent prototype with synthetic data. Not affiliated with any employer; contains no proprietary code or data.*
