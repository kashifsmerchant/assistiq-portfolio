# SPEC-AIQ-ARCH-001 — AssistIQ Architecture Specification

| Field | Value |
|---|---|
| Spec ID | SPEC-AIQ-ARCH-001 |
| Version | 0.1 (skeleton — Agent D authors v1.0) |
| Owner | Kashif Merchant, Product |
| Status | Draft |
| Last updated | 2026-07-14 |

**Reviewer matrix (roles only):** Product — Kashif Merchant · Platform Architect — (role) · Engineering Lead — (role) · Security & Privacy — (role) · Model Governance — (role)

> Canonical facts: docs/DOMAIN.md §2. Embed diagrams D3-1, D3-2, D3-3 (light theme).

## 1. Four-layer platform architecture
UI (A2UI) → Orchestration (Base Interpretation Model, Supervisor Orchestrator, Dual Routing, MCP Tools Registry, Session & Memory) → Sub-agents & memory (Claims / Account / Payments / Knowledge agents, each its own MCP server; Agentic Memory; Vector DB) → H&B APIs (mocked).

## 2. Cognitive loop
SENSE → PLAN → ACT → REFLECT, with the trace panel as its visible rendering.

## 3. Helix platform services
Runtime & gateway, identity, policy-as-code, content safety, observability, session management, eval pipeline, governance gate.

## 4. Data flows & memory model
Preferences / episodic / semantic memory; what is written at REFLECT; retention.

## 5. MCP tool surface
`target___tool` convention; gateway targets `cards-mcp`, `claims-mcp`, `payments-mcp`, `knowledge-mcp`, `enrollment-mcp`; full tool table from `@assistiq/contracts` TOOLS.

## 6. Environment separation
Mock vs production gateway routing (GR-CARD-014); key handling for optional live mode.

## 7. Security posture
Simulated-and-displayed posture per DOMAIN §2 (no training on customer data, tamper-proof audit, deterministic guardrails, HIPAA-grade isolation, anonymized reasoning, least privilege).

---
*Portfolio demonstration by Kashif Merchant — independent prototype with synthetic data. Not affiliated with any employer; contains no proprietary code or data.*
