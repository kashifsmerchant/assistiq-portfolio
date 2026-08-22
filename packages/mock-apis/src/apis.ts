import type { CardStatus } from '@virtual-assistant/contracts';
import { CARDS, MEMBERS, type FixtureCard, type FixtureMember } from './fixtures/members';
import { CLAIMS, RECEIPT_EXTRACTION, type FixtureClaim } from './fixtures/claims';
import { SPD_CHUNKS, type SpdChunk } from './fixtures/spd';

/**
 * Mock H&B APIs behind MCP-server-shaped adapters. Deterministic, in-memory,
 * with latency/failure injection for AT-10/AT-21 style tests.
 * Agent A owns extending these; keep signatures stable.
 */

export interface MockApiOptions {
  /** Simulated latency per call (ms). Deterministic default keeps evals stable. */
  latencyMs?: number;
  /** Fail the next N card-API calls (RetryBudget / AT-10). */
  cardApiFailures?: number;
}

export interface KnowledgeHit {
  chunk: SpdChunk;
  score: number;
}

export class MockApiError extends Error {
  constructor(
    message: string,
    public readonly code: 'UPSTREAM_UNAVAILABLE' | 'NOT_FOUND' | 'INVALID',
  ) {
    super(message);
    this.name = 'MockApiError';
  }
}

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export class MockApis {
  private cards: Record<string, FixtureCard>;
  private members: Record<string, FixtureMember>;
  private claims: Record<string, FixtureClaim>;
  private cardFailuresRemaining: number;
  readonly latencyMs: number;

  constructor(opts: MockApiOptions = {}) {
    // Deep-copy fixtures so each session mutates its own world.
    this.cards = structuredClone(CARDS);
    this.members = structuredClone(MEMBERS);
    this.claims = structuredClone(CLAIMS);
    this.cardFailuresRemaining = opts.cardApiFailures ?? 0;
    this.latencyMs = opts.latencyMs ?? 0;
  }

  setCardApiFailures(n: number): void {
    this.cardFailuresRemaining = n;
  }

  private async cardCall<T>(fn: () => T): Promise<T> {
    if (this.latencyMs > 0) await delay(this.latencyMs);
    if (this.cardFailuresRemaining > 0) {
      this.cardFailuresRemaining -= 1;
      throw new MockApiError('Card service temporarily unavailable', 'UPSTREAM_UNAVAILABLE');
    }
    return fn();
  }

  private async call<T>(fn: () => T): Promise<T> {
    if (this.latencyMs > 0) await delay(this.latencyMs);
    return fn();
  }

  // ---- Account API (cards-mcp) ----
  listCards(memberId: string): Promise<FixtureCard[]> {
    return this.call(() => this.membersById(memberId).cardIds.map((id) => this.getCardSync(id)));
  }

  getCardStatus(cardId: string): Promise<FixtureCard> {
    return this.call(() => this.getCardSync(cardId));
  }

  /** Synchronous, non-throwing lookup used by L6 enrichment (CardStatusEnricher). */
  getCardStatusSyncSafe(cardId: string): FixtureCard | null {
    return this.cards[cardId] ?? null;
  }

  reportLostStolen(cardId: string, isStolen: boolean): Promise<{ cardId: string; newStatus: CardStatus }> {
    return this.cardCall(() => {
      const card = this.getCardSync(cardId);
      card.status = isStolen ? 'STOLEN' : 'LOST';
      return { cardId, newStatus: card.status };
    });
  }

  orderReplacement(cardId: string): Promise<{ replacementEtaBusinessDays: string }> {
    return this.cardCall(() => {
      this.getCardSync(cardId).status = 'REPLACEMENT_ORDERED';
      return { replacementEtaBusinessDays: '5–7' };
    });
  }

  provisionApplePay(cardId: string): Promise<{ wallet: 'apple-pay'; status: 'ACTIVE_IN_WALLET' }> {
    return this.cardCall(() => {
      this.getCardSync(cardId);
      return { wallet: 'apple-pay', status: 'ACTIVE_IN_WALLET' };
    });
  }

  getHsaBalance(memberId: string): Promise<{ balanceUsd: number; lfsaUnusedUsd: number }> {
    return this.call(() => {
      const member = this.membersById(memberId);
      return {
        balanceUsd: member.accounts.hsaBalanceUsd,
        lfsaUnusedUsd: member.accounts.lfsaUnusedUsd,
      };
    });
  }

  // ---- Claims API (claims-mcp) ----
  getClaim(claimId: string): Promise<FixtureClaim> {
    return this.call(() => {
      const c = this.claims[claimId];
      if (!c) throw new MockApiError(`Unknown claim ${claimId}`, 'NOT_FOUND');
      return c;
    });
  }

  submitAppeal(claimId: string): Promise<{ appealId: string; status: 'APPEAL_SUBMITTED' }> {
    return this.call(() => {
      const c = this.claims[claimId];
      if (!c) throw new MockApiError(`Unknown claim ${claimId}`, 'NOT_FOUND');
      c.status = 'APPEAL_SUBMITTED';
      return { appealId: `APL-${claimId.slice(4)}`, status: 'APPEAL_SUBMITTED' };
    });
  }

  uploadDocument(claimId: string, fileLabel: string): Promise<{ documentId: string }> {
    return this.call(() => ({ documentId: `DOC-${claimId.slice(4)}-${fileLabel.length}` }));
  }

  extractReceipt(): Promise<typeof RECEIPT_EXTRACTION> {
    return this.call(() => RECEIPT_EXTRACTION);
  }

  submitClaim(amountUsd: number, merchant: string): Promise<{ claimId: string; status: 'PENDING' }> {
    return this.call(() => {
      const claimId = 'CLM-2260';
      this.claims[claimId] = {
        claimId,
        memberId: 'mem-penny',
        provider: merchant,
        serviceDate: RECEIPT_EXTRACTION.date,
        amountUsd,
        status: 'PENDING',
        type: 'LFSA reimbursement',
      };
      return { claimId, status: 'PENDING' };
    });
  }

  // ---- Payments API (payments-mcp) ----
  reimburseMyself(amountUsd: number): Promise<{ transferId: string; etaBusinessDays: number }> {
    return this.call(() => ({ transferId: `TRF-${Math.round(amountUsd * 100)}`, etaBusinessDays: 2 }));
  }

  payForItems(amountUsd: number, payee: string): Promise<{ paymentId: string; status: 'SCHEDULED' }> {
    return this.call(() => ({
      paymentId: `PAY-${Math.round(amountUsd * 100)}-${payee.length}`,
      status: 'SCHEDULED',
    }));
  }

  // ---- Knowledge API (knowledge-mcp) ----
  /**
   * Deterministic keyword retrieval over SPD chunks. Returns hits with a
   * simulated relevance score; grounding score derives from hit quality.
   */
  searchPlanDocs(query: string, topK = 3): Promise<KnowledgeHit[]> {
    return this.call(() => {
      const terms = query
        .toLowerCase()
        .split(/[^a-z0-9$]+/)
        .filter((t) => t.length > 2);
      const scored = SPD_CHUNKS.map((chunk) => {
        const hay = `${chunk.sectionTitle} ${chunk.text}`.toLowerCase();
        const hits = terms.filter((t) => hay.includes(t)).length;
        return { chunk, score: terms.length === 0 ? 0 : hits / terms.length };
      })
        .filter((h) => h.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, topK);
      return scored;
    });
  }

  // ---- Enrollment API (enrollment-mcp) ----
  getLifeEventPlan(memberId: string): Promise<FixtureMember['lifeEvent']> {
    return this.call(() => this.membersById(memberId).lifeEvent);
  }

  updateDependents(memberId: string): Promise<{ status: 'UPDATED'; effective: string }> {
    return this.call(() => {
      this.membersById(memberId);
      return { status: 'UPDATED', effective: 'end of current month' };
    });
  }

  updateBeneficiary(memberId: string, newBeneficiary: string): Promise<{ status: 'UPDATED' }> {
    return this.call(() => {
      const m = this.membersById(memberId);
      m.accounts.hsaBeneficiary = newBeneficiary;
      m.accounts.hsaBeneficiaryStale = false;
      return { status: 'UPDATED' };
    });
  }

  updateFsaElection(memberId: string, newElectionUsd: number): Promise<{ status: 'UPDATED'; newElectionUsd: number }> {
    return this.call(() => {
      const m = this.membersById(memberId);
      m.accounts.lfsaElectionUsd = newElectionUsd;
      return { status: 'UPDATED', newElectionUsd };
    });
  }

  // ---- helpers ----
  private getCardSync(cardId: string): FixtureCard {
    const c = this.cards[cardId];
    if (!c) throw new MockApiError(`Unknown card ${cardId}`, 'NOT_FOUND');
    return c;
  }

  private membersById(memberId: string): FixtureMember {
    const m = this.members[memberId];
    if (!m) throw new MockApiError(`Unknown member ${memberId}`, 'NOT_FOUND');
    return m;
  }
}
