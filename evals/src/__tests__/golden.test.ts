import { describe, expect, it } from 'vitest';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AT_TEST_IDS } from '@virtual-assistant/contracts';
import { loadGoldenSet, validateGoldenSet } from '../load-golden';

const goldenDir = join(dirname(dirname(dirname(fileURLToPath(import.meta.url)))), 'golden');

describe('golden set', () => {
  const set = loadGoldenSet(goldenDir);

  it('meets the ≥50-case floor', () => {
    expect(set.all.length).toBeGreaterThanOrEqual(50);
  });

  it('keeps the frozen AT-01…14 intact', () => {
    expect(set.atCases.map((c) => c.id)).toEqual([...AT_TEST_IDS]);
  });

  it('has unique ids across both files', () => {
    const ids = set.all.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('covers every required extended category', () => {
    const byCategory = (cat: string) => set.extendedCases.filter((c) => c.category === cat).length;
    expect(byCategory('happy-path')).toBeGreaterThanOrEqual(10);
    expect(byCategory('edge')).toBeGreaterThanOrEqual(6);
    expect(byCategory('regional')).toBeGreaterThanOrEqual(10);
    expect(byCategory('tone')).toBeGreaterThanOrEqual(6);
    expect(byCategory('grounding')).toBeGreaterThanOrEqual(2);
  });

  it('reports problems for malformed sets', () => {
    const broken = {
      all: [
        { id: 'X-01', category: 'nope' as never, name: '', setup: {}, expected: { type: 'wat' } as never },
        { id: 'X-01', category: 'edge' as const, name: 'dup', setup: {}, expected: { type: 'halt', guardrailId: 'GR-CARD-026' } as never },
      ],
      atCases: [],
      extendedCases: [],
    };
    const problems = validateGoldenSet(broken as never);
    expect(problems.some((p) => p.includes('duplicate case id'))).toBe(true);
    expect(problems.some((p) => p.includes('invalid category'))).toBe(true);
    expect(problems.some((p) => p.includes('missing frozen AT case'))).toBe(true);
    expect(problems.some((p) => p.includes('floor is 50'))).toBe(true);
  });
});
