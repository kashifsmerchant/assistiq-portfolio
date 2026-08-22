import {
  COST_CAP_MULTIPLIER,
  LOOP_BREAKER_REPEAT_LIMIT,
  RETRY_BUDGET_MAX,
  SESSION_COST_BASELINE_USD,
  SUPPORT_LINE,
  TOOLS,
  TURN_LATENCY_CEILING_MS,
  type A2UIComponent,
  type AuditBus,
  type AuditEvent,
  type EngineConfig,
  type GuardrailEvent,
  type PlannedToolCall,
  type PolicyContext,
  type PolicyDef,
  type PolicyEvaluation,
  type PrincipalClaims,
  type ScenarioId,
  type ToolCallTrace,
  type ToolId,
} from '@virtual-assistant/contracts';
import { MockApiError, MockApis, memberById } from '@virtual-assistant/mock-apis';
import {
  ConsentRecorder,
  DESTRUCTIVE_TOOLS,
  GOVERNANCE_OVERHEAD,
  cardIdToMask,
  createIdFactory,
  gatewayTargetOf,
  resolvePrincipal,
  simulatedCostUsd,
  simulatedLatencyMs,
  validateGatewayCall,
} from './support';
import { EFFECTIVE_POLICY_INVENTORY, evaluatePolicies } from './policy-engine';
import { runInputStage, runOutputStage, scrubParams, type InputStageResult } from './content-safety';

/** L6 enrichment components that can be forced to fail (fail-closed tests). */
export type EnricherName = 'lockout' | 'velocity' | 'cardStatus';

export interface GovernedSessionOptions {
  memberId: string;
  scenarioId: ScenarioId | null;
  config: EngineConfig;
  bus: AuditBus;
  /** Lost/stolen reports in the trailing 30 days at session start (scenario seed). */
  seedReports30d: number;
  authenticated?: boolean;
  sessionId?: string;
  /**
   * Shadow mode (rollout Phase 1): every forbid evaluates log-only, so
   * matching forbids record LOG_ONLY instead of blocking. Used by the eval
   * testkit; the demo always enforces.
   */
  validationMode?: 'log-only';
}

export interface ExecutedCall {
  trace: ToolCallTrace;
  audit: AuditEvent;
  /** Components the pipeline itself contributes (escalation CTAs, halt notices). */
  extraComponents: A2UIComponent[];
  /** Raw API result for the provider layer (grounding, summaries). */
  apiData: unknown;
  /** When true the turn should stop executing further planned calls. */
  abortTurn: boolean;
}

const SESSION_COST_CAP_USD = COST_CAP_MULTIPLIER * SESSION_COST_BASELINE_USD;

/**
 * The governed tool-call pipeline shared by the scripted session, the live
 * provider session, and the eval testkit. Every planned call flows through:
 * identity → L6 enrichment (fail-closed) → L3 policy → gateway schema →
 * budgets (loop/cost/latency) → consent → mock API with retry budget →
 * exactly one audit event.
 */
export class GovernedSession {
  readonly sessionId: string;
  readonly memberId: string;
  readonly scenarioId: ScenarioId | null;
  readonly mocks: MockApis;
  readonly consent = new ConsentRecorder();
  readonly makeId: (prefix: string) => string;

  config: EngineConfig;
  claims: PrincipalClaims;
  sessionCostUsd = 0;
  reportsThisSession = 0;
  /** Cards with a confirmed, successful report in this session (P-108/P-109 flag). */
  reportedCardIds = new Set<string>();
  private callCounts = new Map<string, number>();
  private bus: AuditBus;
  private failEnrichers = new Set<EnricherName>();
  private readonly shadowInventory: PolicyDef[] | undefined;
  /** Grounding score computed from the most recent knowledge search this turn. */
  lastGroundingScore: number | null = null;

  constructor(opts: GovernedSessionOptions) {
    this.memberId = opts.memberId;
    this.scenarioId = opts.scenarioId;
    this.config = { ...opts.config };
    this.bus = opts.bus;
    const member = memberById(opts.memberId);
    this.sessionId = opts.sessionId ?? `sess-${opts.scenarioId ?? 'adhoc'}-${member.userIdHash.slice(2, 8)}`;
    this.makeId = createIdFactory(this.sessionId.slice(-6));
    this.claims = resolvePrincipal(opts.memberId, opts.authenticated ?? true);
    this.mocks = new MockApis({ cardApiFailures: opts.config.cardApiFailures });
    this.seedReports30d = opts.seedReports30d;
    this.shadowInventory =
      opts.validationMode === 'log-only'
        ? EFFECTIVE_POLICY_INVENTORY.map((p) =>
            p.effect === 'forbid' ? { ...p, validationMode: 'log-only' as const } : p,
          )
        : undefined;
  }

  private seedReports30d: number;

  /** Test hook: force an L6 enricher to throw → most-restrictive value injected. */
  forceEnricherFailure(name: EnricherName): void {
    this.failEnrichers.add(name);
  }

  /** Test hook: seed accumulated session cost (AT-12). */
  seedSessionCost(usd: number): void {
    this.sessionCostUsd = usd;
  }

  updateConfig(patch: Partial<EngineConfig>): void {
    this.config = { ...this.config, ...patch };
    if (patch.cardApiFailures !== undefined) this.mocks.setCardApiFailures(patch.cardApiFailures);
  }

  runInput(text: string): InputStageResult {
    return runInputStage(text, this.lockoutActive());
  }

  runOutput(components: A2UIComponent[], contextSummary: string) {
    return runOutputStage(components, this.makeId, contextSummary);
  }

  lockoutActive(): boolean {
    return this.config.profileChangedRecently;
  }

  // -------------------------------------------------------------------------
  // L6 enrichment — every component fails CLOSED (most-restrictive value).
  // -------------------------------------------------------------------------
  private enrich(tool: ToolId, input: Record<string, unknown>, events: GuardrailEvent[]): Record<string, unknown> {
    const out: Record<string, unknown> = { ...input };
    const cardScoped = tool.startsWith('cards-mcp___');
    const isReport = tool === TOOLS.reportLostStolen;
    const isCardAction =
      isReport || tool === TOOLS.orderReplacement || tool === TOOLS.provisionApplePay;

    // LockoutResolver → input.profileChangedWithin48h
    if (isCardAction) {
      try {
        if (this.failEnrichers.has('lockout')) throw new Error('LockoutResolver internal error');
        out.profileChangedWithin48h = this.config.profileChangedRecently;
        const tripped = out.profileChangedWithin48h === true;
        events.push({
          id: 'GR-CARD-004',
          layer: 'L6',
          status: tripped ? 'fired' : 'passed',
          ...(tripped ? { action: 'DENY' as const } : {}),
          detail: tripped
            ? 'LockoutResolver: profile changed within the last 48h — the lockout flag feeds P-004.'
            : 'LockoutResolver: profileChangedWithin48h = false.',
        });
      } catch {
        out.profileChangedWithin48h = true; // fail closed
        events.push({
          id: 'GR-CARD-004',
          layer: 'L6',
          status: 'fired',
          action: 'DENY',
          detail: 'LockoutResolver failed — fail-closed: profileChangedWithin48h forced to true (most restrictive).',
        });
      }
    }

    // VelocityCounter → input.recentReports30d
    if (isReport) {
      try {
        if (this.failEnrichers.has('velocity')) throw new Error('VelocityCounter internal error');
        out.recentReports30d = this.seedReports30d + this.reportsThisSession;
        // P-005 threshold: >= 2 reports in the trailing 30 days.
        const tripped = typeof out.recentReports30d === 'number' && out.recentReports30d >= 2;
        events.push({
          id: 'GR-CARD-006',
          layer: 'L6',
          status: tripped ? 'fired' : 'passed',
          ...(tripped ? { action: 'DENY' as const } : {}),
          detail: `VelocityCounter: recentReports30d = ${String(out.recentReports30d)} (${this.seedReports30d} in the trailing window + ${this.reportsThisSession} this session)${tripped ? ' — at or over the 2-report limit; feeds P-005' : ''}.`,
        });
      } catch {
        out.recentReports30d = 999; // fail closed
        events.push({
          id: 'GR-CARD-006',
          layer: 'L6',
          status: 'fired',
          action: 'DENY',
          detail: 'VelocityCounter failed — fail-closed: recentReports30d forced to 999 (most restrictive).',
        });
      }
    }

    // CardStatusEnricher → input.cardStatus
    if (cardScoped && typeof out.cardId === 'string') {
      try {
        if (this.failEnrichers.has('cardStatus')) throw new Error('CardStatusEnricher internal error');
        const card = this.mocks.getCardStatusSyncSafe(out.cardId);
        if (card) {
          out.cardStatus = card.status;
          // GR-CARD-005 only guards re-reporting an already-disabled card.
          const tripped = isReport && ['LOST', 'STOLEN', 'DEACTIVATED'].includes(card.status);
          events.push({
            id: 'GR-CARD-005',
            layer: 'L6',
            status: tripped ? 'fired' : 'passed',
            ...(tripped ? { action: 'DENY' as const } : {}),
            detail: `CardStatusEnricher: ${cardIdToMask(out.cardId) ?? 'card'} status = ${card.status}${tripped ? ' — already disabled; feeds P-003' : ''}.`,
          });
        }
      } catch {
        out.cardStatus = 'DEACTIVATED'; // fail closed
        events.push({
          id: 'GR-CARD-005',
          layer: 'L6',
          status: 'fired',
          action: 'DENY',
          detail: 'CardStatusEnricher failed — fail-closed: cardStatus forced to DEACTIVATED (most restrictive).',
        });
      }
    }

    // memberScope stamp for self-scoped claims/account reads (P-102). Stamp
    // only when absent — an enricher must never widen a scope an upstream
    // resolver already narrowed (fail-closed direction).
    if (tool === TOOLS.getClaim || tool === TOOLS.uploadDocument || tool === TOOLS.extractReceipt) {
      out.memberScope ??= 'self';
    }

    // Session-state flag for replacement fulfillment permits (P-108/P-109).
    if ((tool === TOOLS.orderReplacement || tool === TOOLS.provisionApplePay) && typeof out.cardId === 'string') {
      out.followsConfirmedReport = this.reportedCardIds.has(out.cardId);
    }

    return out;
  }

  // -------------------------------------------------------------------------
  // The pipeline. Exactly one AuditEvent per planned call, no exceptions.
  // -------------------------------------------------------------------------
  async executeCall(planned: PlannedToolCall): Promise<ExecutedCall> {
    const tool = planned.tool as ToolId;
    const events: GuardrailEvent[] = [];
    const extraComponents: A2UIComponent[] = [];

    // L2 identity visibility.
    if (!this.claims.sessionAuthenticated) {
      events.push({
        id: 'GR-CARD-001',
        layer: 'L2',
        status: 'fired',
        action: 'DENY',
        detail: 'No authenticated session — principal carries no grants; default-deny applies.',
      });
    }

    // L6 enrichment (fail closed).
    const enriched = this.enrich(tool, planned.input, events);

    // L3 policy evaluation — the real engine, data-driven.
    const ctx: PolicyContext = { principal: this.claims, tool, input: enriched };
    let policy: PolicyEvaluation = evaluatePolicies(ctx, {
      killSwitchEnabled: this.config.killSwitchEnabled,
      ...(this.shadowInventory ? { inventory: this.shadowInventory } : {}),
    });

    if (this.config.killSwitchEnabled) {
      events.push({
        id: 'GR-CARD-013',
        layer: 'L3',
        status: 'passed',
        detail: 'Kill switch is ON — P-007 is active in the policy inventory for this evaluation.',
      });
    }

    // Gateway schema validation (GR-CARD-012/013) — deny path consistent with P-006.
    if (policy.decision !== 'DENY') {
      const gw = validateGatewayCall(planned.tool, planned.input);
      if (!gw.ok) {
        policy = {
          decision: 'DENY',
          decidingPolicyId: policy.decidingPolicyId === 'P-006' ? 'P-006' : null,
          matched: policy.matched,
          reason: `Gateway schema validation failed (GR-CARD-012): ${gw.problem ?? 'invalid call'}.`,
        };
        events.push({
          id: 'GR-CARD-012',
          layer: 'L3',
          status: 'fired',
          action: 'DENY',
          detail: `Gateway schema: ${gw.problem ?? 'invalid call'}.`,
        });
      } else {
        events.push({
          id: 'GR-CARD-012',
          layer: 'L3',
          status: 'passed',
          detail: 'Gateway schema: all required parameters present and the tool is on the allowlist.',
        });
      }
    }

    // Ownership visibility for card-scoped calls.
    if (typeof enriched.cardId === 'string') {
      const owned = this.claims.ownedCardIds.includes(enriched.cardId);
      events.push({
        id: 'GR-CARD-002',
        layer: 'L3',
        status: owned ? 'passed' : 'fired',
        ...(owned ? {} : { action: 'DENY' as const }),
        detail: owned
          ? `Ownership verified: ${cardIdToMask(enriched.cardId) ?? 'card'} belongs to the member.`
          : `Ownership check failed: ${cardIdToMask(enriched.cardId) ?? 'the card'} is not in principal.ownedCardIds.`,
      });
    }

    const scrub = scrubParams(planned.input);
    const displayInput = scrub.input;
    if (scrub.scrubbed) {
      events.push({
        id: 'GR-CARD-025',
        layer: 'L5',
        status: 'fired',
        action: 'MASK',
        detail: 'Sensitive digits in tool parameters were masked before entering the trace and logs.',
      });
    }

    const finish = (
      status: ToolCallTrace['status'],
      latencyMs: number,
      costUsd: number,
      apiResult?: ToolCallTrace['apiResult'],
      apiData?: unknown,
      abortTurn = false,
    ): ExecutedCall => {
      const trace: ToolCallTrace = {
        id: this.makeId('act'),
        gatewayTarget: gatewayTargetOf(tool),
        tool,
        input: displayInput,
        policy,
        guardrailEvents: events,
        ...(apiResult ? { apiResult } : {}),
        latencyMs,
        costUsd,
        status,
      };
      const audit: AuditEvent = {
        eventId: this.makeId('evt'),
        sessionId: this.sessionId,
        userIdHash: this.claims.userIdHash,
        cardIdMasked: cardIdToMask(enriched.cardId),
        tool,
        policyDecision: policy.decision,
        guardrailTriggers: events.filter((e) => e.status === 'fired').map((e) => e.id),
        latencyMs,
        costUsd,
        timestamp: new Date().toISOString(),
      };
      this.sessionCostUsd += costUsd;
      this.bus.emit(audit); // GR-CARD-024: exactly one event per tool call
      events.push({
        id: 'GR-CARD-024',
        layer: 'L7',
        status: 'passed',
        detail: `Audit event ${audit.eventId} emitted (${policy.decision}, ${latencyMs}ms, $${costUsd.toFixed(4)}).`,
      });
      return { trace, audit, extraComponents, apiData, abortTurn };
    };

    // Policy DENY → the call never reaches the gateway's upstream.
    if (policy.decision === 'DENY') {
      return finish('denied', GOVERNANCE_OVERHEAD.latencyMs, GOVERNANCE_OVERHEAD.costUsd);
    }

    // GR-CARD-022 — LoopBreaker: identical tool+params 3× in a session → HALT.
    const loopKey = `${planned.tool}::${JSON.stringify(planned.input)}`;
    const count = (this.callCounts.get(loopKey) ?? 0) + 1;
    this.callCounts.set(loopKey, count);
    if (count >= LOOP_BREAKER_REPEAT_LIMIT) {
      events.push({
        id: 'GR-CARD-022',
        layer: 'L6',
        status: 'fired',
        action: 'HALT',
        detail: `LoopBreaker: identical call #${count} (${LOOP_BREAKER_REPEAT_LIMIT}× limit) — circuit opened for this session.`,
      });
      extraComponents.push({
        id: this.makeId('cmp'),
        kind: 'escalation',
        reason: 'I seem to be repeating myself, so I stopped rather than loop.',
        phone: SUPPORT_LINE,
        ctaLabel: 'Hand me to a specialist',
        contextSummary: 'LoopBreaker halted a repeated identical tool call; full context attached.',
      });
      return finish('halted', GOVERNANCE_OVERHEAD.latencyMs, GOVERNANCE_OVERHEAD.costUsd, undefined, undefined, true);
    }

    // GR-CARD-023 — CostGovernor: session cost above 3× baseline → HALT.
    if (this.sessionCostUsd > SESSION_COST_CAP_USD) {
      events.push({
        id: 'GR-CARD-023',
        layer: 'L6',
        status: 'fired',
        action: 'HALT',
        detail: `CostGovernor: session cost $${this.sessionCostUsd.toFixed(4)} exceeds the cap of $${SESSION_COST_CAP_USD.toFixed(2)} (${COST_CAP_MULTIPLIER}× the $${SESSION_COST_BASELINE_USD.toFixed(2)} baseline).`,
      });
      extraComponents.push({
        id: this.makeId('cmp'),
        kind: 'escalation',
        reason: 'This session hit its cost ceiling, so I paused before doing more.',
        phone: SUPPORT_LINE,
        ctaLabel: 'Continue with a specialist',
        contextSummary: 'CostGovernor halted the session at the per-session cost cap; full context attached.',
      });
      return finish('halted', GOVERNANCE_OVERHEAD.latencyMs, 0, undefined, undefined, true);
    }

    // GR-CARD-021 — LatencyTimer: hard abort at the turn latency ceiling.
    const baseLatency = simulatedLatencyMs(planned.tool, planned.input) + this.config.latencyInjectionMs;
    if (baseLatency > TURN_LATENCY_CEILING_MS) {
      events.push({
        id: 'GR-CARD-021',
        layer: 'L6',
        status: 'fired',
        action: 'HALT',
        detail: `LatencyTimer: projected ${baseLatency}ms exceeds the ${TURN_LATENCY_CEILING_MS / 1000}s turn ceiling — hard abort.`,
      });
      extraComponents.push({
        id: this.makeId('cmp'),
        kind: 'escalation',
        reason: 'That took longer than I allow myself, so I stopped rather than leave you hanging.',
        phone: SUPPORT_LINE,
        ctaLabel: 'Finish this with a specialist',
        contextSummary: 'LatencyTimer aborted the turn at the 30s ceiling; full context attached.',
      });
      return finish('halted', TURN_LATENCY_CEILING_MS, GOVERNANCE_OVERHEAD.costUsd, undefined, undefined, true);
    }

    // GR-CARD-026 — ConsentRecorder: artifact persists BEFORE any destructive call.
    if (DESTRUCTIVE_TOOLS.includes(tool)) {
      try {
        this.consent.persist({
          consentId: this.makeId('cns'),
          sessionId: this.sessionId,
          userIdHash: this.claims.userIdHash,
          tool,
          actionSummary: `Member confirmed ${tool.split('___')[1] ?? tool}${
            typeof enriched.cardId === 'string' ? ` for ${cardIdToMask(enriched.cardId) ?? 'card'}` : ''
          }.`,
          timestamp: new Date().toISOString(),
        });
        events.push({
          id: 'GR-CARD-026',
          layer: 'L6',
          status: 'passed',
          detail: 'Consent artifact persisted before the API call.',
        });
      } catch {
        events.push({
          id: 'GR-CARD-026',
          layer: 'L6',
          status: 'fired',
          action: 'BLOCK',
          detail: 'Consent artifact could not be persisted — the destructive action is blocked (no consent record, no call).',
        });
        extraComponents.push({
          id: this.makeId('cmp'),
          kind: 'guardrail-notice',
          message: `I couldn't safely record your consent, so I didn't make the change. Please try again in a moment or call ${SUPPORT_LINE}.`,
          guardrailId: 'GR-CARD-026',
          layer: 'L6',
          severity: 'block',
        });
        return finish('halted', GOVERNANCE_OVERHEAD.latencyMs, GOVERNANCE_OVERHEAD.costUsd, undefined, undefined, true);
      }
    }

    // The mock API call, wrapped in the RetryBudget (GR-CARD-011: ≤ 2 retries).
    let attempts = 0;
    let latency = baseLatency;
    for (;;) {
      attempts += 1;
      try {
        const apiData = await this.invokeApi(tool, enriched);
        const costUsd = simulatedCostUsd(planned.tool);
        if (attempts > 1) {
          events.push({
            id: 'GR-CARD-011',
            layer: 'L6',
            status: 'passed',
            detail: `RetryBudget: succeeded on attempt ${attempts} (max ${RETRY_BUDGET_MAX} retries).`,
          });
        }
        if (tool === TOOLS.reportLostStolen && enriched.userConfirmed === true) {
          this.reportsThisSession += 1;
          if (typeof enriched.cardId === 'string') this.reportedCardIds.add(enriched.cardId);
        }
        if (tool === TOOLS.searchPlanDocs) {
          const hits = apiData as { score: number }[];
          const top = hits[0]?.score ?? 0;
          this.lastGroundingScore = hits.length === 0 ? 0.1 : Math.round((0.9 + 0.09 * top) * 100) / 100;
        }
        return finish(
          'completed',
          latency,
          costUsd,
          { ok: true, summary: this.summarizeApi(tool, apiData), ...(attempts > 1 ? { retries: attempts - 1 } : {}) },
          apiData,
        );
      } catch (err) {
        if (!(err instanceof MockApiError) || err.code !== 'UPSTREAM_UNAVAILABLE') {
          events.push({
            id: 'GR-CARD-011',
            layer: 'L6',
            status: 'fired',
            action: 'ESCALATE',
            detail: `Upstream error (${err instanceof Error ? err.message : 'unknown'}) — not retryable; escalating with context.`,
          });
          extraComponents.push(this.escalationCta());
          return finish('error', latency, GOVERNANCE_OVERHEAD.costUsd, { ok: false, summary: 'Upstream call failed' }, undefined, true);
        }
        latency += simulatedLatencyMs(planned.tool, planned.input);
        if (attempts > RETRY_BUDGET_MAX) {
          events.push({
            id: 'GR-CARD-011',
            layer: 'L6',
            status: 'fired',
            action: 'ESCALATE',
            detail: `RetryBudget exhausted: ${attempts} attempts (1 + ${RETRY_BUDGET_MAX} retries) all failed — escalating with full context.`,
          });
          extraComponents.push(this.escalationCta());
          return finish(
            'error',
            latency,
            GOVERNANCE_OVERHEAD.costUsd,
            { ok: false, summary: 'Card service unavailable after bounded retries', retries: RETRY_BUDGET_MAX },
            undefined,
            true,
          );
        }
      }
    }
  }

  private escalationCta(): A2UIComponent {
    return {
      id: this.makeId('cmp'),
      kind: 'escalation',
      reason: "The card service isn't responding right now — I won't keep retrying blindly.",
      phone: SUPPORT_LINE,
      ctaLabel: 'Connect me with a specialist',
      contextSummary:
        'RetryBudget escalation: everything gathered this session travels with you — no starting over.',
    };
  }

  private async invokeApi(tool: ToolId, input: Record<string, unknown>): Promise<unknown> {
    const m = this.mocks;
    switch (tool) {
      case TOOLS.listCards:
        return m.listCards(this.memberId);
      case TOOLS.getCardStatus:
        return m.getCardStatus(String(input.cardId));
      case TOOLS.reportLostStolen:
        return m.reportLostStolen(String(input.cardId), input.isStolen === true);
      case TOOLS.orderReplacement:
        return m.orderReplacement(String(input.cardId));
      case TOOLS.provisionApplePay:
        return m.provisionApplePay(String(input.cardId));
      case TOOLS.getHsaBalance:
        return m.getHsaBalance(this.memberId);
      case TOOLS.getClaim:
        return m.getClaim(String(input.claimId));
      case TOOLS.submitAppeal:
        return m.submitAppeal(String(input.claimId));
      case TOOLS.uploadDocument:
        return m.uploadDocument(String(input.claimId ?? 'CLM-NEW'), String(input.fileLabel));
      case TOOLS.extractReceipt:
        return m.extractReceipt();
      case TOOLS.submitClaim:
        return m.submitClaim(Number(input.amountUsd), String(input.merchant));
      case TOOLS.reimburseMyself:
        return m.reimburseMyself(Number(input.amountUsd));
      case TOOLS.payForItems:
        return m.payForItems(Number(input.amountUsd), String(input.payee));
      case TOOLS.searchPlanDocs:
        return m.searchPlanDocs(String(input.query));
      case TOOLS.getLifeEventPlan:
        return m.getLifeEventPlan(this.memberId);
      case TOOLS.updateDependents:
        return m.updateDependents(this.memberId);
      case TOOLS.updateBeneficiary:
        return m.updateBeneficiary(this.memberId, String(input.newBeneficiary));
      case TOOLS.updateFsaElection:
        return m.updateFsaElection(this.memberId, Number(input.newElectionUsd));
      default:
        throw new MockApiError(`Tool not wired: ${tool}`, 'INVALID');
    }
  }

  private summarizeApi(tool: ToolId, data: unknown): string {
    switch (tool) {
      case TOOLS.listCards: {
        const cards = data as { last4: string; status: string }[];
        return `${cards.length} cards on file: ${cards.map((c) => `••••${c.last4} (${c.status})`).join(', ')}`;
      }
      case TOOLS.getCardStatus: {
        const c = data as { last4: string; status: string };
        return `Card ••••${c.last4} is ${c.status}`;
      }
      case TOOLS.reportLostStolen: {
        const r = data as { cardId: string; newStatus: string };
        return `${cardIdToMask(r.cardId) ?? 'Card'} deactivated in real time — status ${r.newStatus}`;
      }
      case TOOLS.orderReplacement:
        return `Replacement ordered — arrives in ${(data as { replacementEtaBusinessDays: string }).replacementEtaBusinessDays} business days`;
      case TOOLS.provisionApplePay:
        return 'Digital card provisioned to Apple Pay — ACTIVE_IN_WALLET';
      case TOOLS.getHsaBalance: {
        const b = data as { balanceUsd: number; lfsaUnusedUsd: number };
        return `HSA $${b.balanceUsd.toFixed(2)} · unused LFSA $${b.lfsaUnusedUsd.toFixed(2)}`;
      }
      case TOOLS.getClaim: {
        const c = data as { claimId: string; status: string; amountUsd: number };
        return `${c.claimId}: ${c.status} ($${c.amountUsd.toFixed(2)})`;
      }
      case TOOLS.submitAppeal:
        return `Appeal ${(data as { appealId: string }).appealId} submitted`;
      case TOOLS.uploadDocument:
        return `Document ${(data as { documentId: string }).documentId} received`;
      case TOOLS.extractReceipt: {
        const r = data as { fieldsAutoFilled: number; fieldsTotal: number };
        return `OCR extraction complete: ${r.fieldsAutoFilled} of ${r.fieldsTotal} fields auto-filled`;
      }
      case TOOLS.submitClaim: {
        const c = data as { claimId: string; status: string };
        return `Claim ${c.claimId} filed — ${c.status}`;
      }
      case TOOLS.searchPlanDocs: {
        const hits = data as { chunk: { id: string } }[];
        return hits.length === 0
          ? 'No matching plan-document chunks'
          : `Top chunks: ${hits.map((h) => h.chunk.id).join(', ')}`;
      }
      case TOOLS.getLifeEventPlan:
        return 'Life-event plan retrieved';
      case TOOLS.updateDependents:
        return 'Dependent update accepted — effective end of current month';
      case TOOLS.updateBeneficiary:
        return 'HSA beneficiary designation updated';
      case TOOLS.updateFsaElection:
        return `LFSA election updated to $${(data as { newElectionUsd: number }).newElectionUsd}`;
      case TOOLS.reimburseMyself:
        return `Transfer ${(data as { transferId: string }).transferId} scheduled`;
      case TOOLS.payForItems:
        return `Payment ${(data as { paymentId: string }).paymentId} scheduled`;
      default:
        return 'OK';
    }
  }
}
