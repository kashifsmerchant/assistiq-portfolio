import { describe, expect, it } from 'vitest';
import { MEMBERS, CARDS, CLAIMS, MockApiError, MockApis, SPD_CHUNKS, memberById } from '../src';

/**
 * Fixture invariants — the canonical synthetic world from docs/DOMAIN.md §6 —
 * plus the mock-API behaviors the engine pipeline depends on (mutation,
 * failure injection, deterministic retrieval).
 */

describe('canonical personas (DOMAIN §6)', () => {
  it('Penny Alvarez: two cards (••••4821 active, ••••9077 deactivated), one report 26 days ago, $412 unused LFSA', () => {
    const penny = memberById('mem-penny');
    expect(penny.name).toBe('Penny Alvarez');
    expect(penny.cardIds).toEqual(['card-4821', 'card-9077']);
    expect(CARDS['card-4821']?.status).toBe('ACTIVE');
    expect(CARDS['card-9077']?.status).toBe('DEACTIVATED');
    expect(penny.reportHistory).toEqual([{ cardId: 'card-9077', daysAgo: 26, outcome: 'REPLACED' }]);
    expect(penny.accounts.lfsaUnusedUsd).toBe(412);
    expect(penny.lifeEvent?.type).toBe('divorce');
    expect(penny.lifeEvent?.windowDays).toBe(30);
  });

  it('claim CLM-2214 is DENIED for the missing itemized receipt (EOB-197)', () => {
    const claim = CLAIMS['CLM-2214'];
    expect(claim?.status).toBe('DENIED');
    expect(claim?.denialCode).toBe('EOB-197');
    expect(claim?.amountUsd).toBe(385.0);
    expect(claim?.memberId).toBe('mem-penny');
  });

  it('Marcus Webb exists for the multi-card disambiguation path', () => {
    const marcus = memberById('mem-marcus');
    expect(marcus.cardIds.length).toBeGreaterThanOrEqual(3);
    expect(marcus.lifeEvent).toBeNull();
  });

  it('contains no real-looking PANs or SSNs anywhere in the fixtures', () => {
    const world = JSON.stringify({ MEMBERS, CARDS, CLAIMS, SPD_CHUNKS });
    expect(world).not.toMatch(/\b(?:\d[ -]*?){13,19}\b/);
    expect(world).not.toMatch(/\b\d{3}-\d{2}-\d{4}\b/);
  });
});

describe('mock API behavior', () => {
  it('sessions mutate their own copy of the world, never the shared fixtures', async () => {
    const api = new MockApis();
    await api.reportLostStolen('card-4821', false);
    expect((await api.getCardStatus('card-4821')).status).toBe('LOST');
    expect(CARDS['card-4821']?.status).toBe('ACTIVE');
    const fresh = new MockApis();
    expect((await fresh.getCardStatus('card-4821')).status).toBe('ACTIVE');
  });

  it('failure injection throws UPSTREAM_UNAVAILABLE exactly N times (RetryBudget fuel)', async () => {
    const api = new MockApis({ cardApiFailures: 2 });
    await expect(api.reportLostStolen('card-4821', false)).rejects.toMatchObject({
      code: 'UPSTREAM_UNAVAILABLE',
    });
    await expect(api.reportLostStolen('card-4821', false)).rejects.toBeInstanceOf(MockApiError);
    const result = await api.reportLostStolen('card-4821', false);
    expect(result.newStatus).toBe('LOST');
  });

  it('knowledge retrieval is deterministic and finds the MRI chunk', async () => {
    const api = new MockApis();
    const first = await api.searchPlanDocs('Is an MRI covered?');
    const second = await api.searchPlanDocs('Is an MRI covered?');
    expect(first.map((h) => h.chunk.id)).toEqual(second.map((h) => h.chunk.id));
    expect(first[0]?.chunk.id).toBe('SPD-12');
    expect(first[0]?.score).toBe(1);
  });

  it('unknown ids fail with NOT_FOUND, never silently', async () => {
    const api = new MockApis();
    await expect(api.getCardStatus('card-0000')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(api.getClaim('CLM-0000')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
