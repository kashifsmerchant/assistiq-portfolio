# AssistIQ

**When should an AI assistant act on someone’s behalf?** A studio booking makes the tradeoff concrete. Checking an available time takes one read. Moving a session needs fresh evidence, permission and approval for that exact change.

[Open the interactive demo](https://kashifsmerchant.github.io/assistiq-portfolio/) · [Download for offline use](https://github.com/kashifsmerchant/assistiq-portfolio/archive/refs/heads/main.zip) · [Explore the decision engine](engine.js)

[![AssistIQ showing a proposed move from Thursday at 14:00 to Friday at 10:00, awaiting approval with zero tool calls](simulator.png)](https://kashifsmerchant.github.io/assistiq-portfolio/)

## Try three decisions

| In the simulator | What to watch |
| --- | --- |
| Approve **Move a booking** | The trace goes from zero calls to one. The audit records both the preview and the move. |
| Approve **Changed request** | The submitted time shifts to 16:00 after review. The original approval no longer applies, so the booking stays put. |
| Turn on **Pause writes**, then try **Check a time** | A move is blocked. The read still works. Operators can stop risky changes while keeping useful lookups available. |

Each case starts with a fresh synthetic reservation. **Context** shows the evidence behind a decision. **Audit** exports a compact JSON event log with no request text.

## Architecture

A deterministic proposal stands in for a model. The policy engine checks its scope and arguments before a simulated tool can run. The approval path repeats those checks with the latest context.

```mermaid
flowchart LR
  A[Proposal] --> B[Tool contract]
  B --> C[Scope and evidence]
  C --> D{Policy}
  D -->|Read| E[Lookup]
  D -->|Move| F[Human review]
  F -->|Approve| G[Recheck and match]
  G -->|Exact match| H[Move once]
  D -->|Deny| I[No action]
  F -->|Decline| I
  G -->|Changed| I
  E --> J[Audit]
  H --> J
  I --> J
  F -->|Preview| J
```

- **Context.** The session supplies the role and workspace. Only calendar evidence up to five minutes old qualifies. A shared attachment cannot authorize a change.
- **Guardrails.** Unknown fields, stale evidence, missing policy state and cross-workspace requests stop before a tool call. A single-use approval binds the request, actor, workspace, action, target, slot and versions.
- **Governance.** Each decision carries a reason code, policy revision and action count. A write pause preserves authorized reads. The simulator keeps its log in page memory until reload or explicit export.

## Verify the release gate

Open **Evaluations** and choose **Inject duplicate call**. The expected move still appears, but an extra call invalidates the sequence and the audit count. The suite reports **Hold**. Restoring the baseline reruns the same cases.

The browser and CLI share [73 deterministic cases](evaluations.js). Each case checks the decision and reason, exact tool calls and arguments, resulting time, audit record and output shape. Selected cases also seed a marker in excluded fields to detect leakage. Every check must pass.

```sh
node evaluations.js
node evaluations.js --json
node --test engine.test.js
```

The negative control, `node evaluations.js --duplicate`, changes one detached test result. It should exit with status 1 and report 72 of 73 cases passing.

## Run locally

Unzip the download and open `index.html` in a modern browser. The demo has no runtime dependencies, remote model, account or configuration step. Node.js 20 or newer runs the optional command-line checks.

**Scope.** All identities, bookings and approvals are simulated. These tests measure the policy logic on fixed inputs. They do not measure a language model, real-world reliability or production security. A deployed system would need authenticated identity, server-side authorization, durable single-use approvals and atomic booking and audit writes.

Built by **Kashif Merchant**.
