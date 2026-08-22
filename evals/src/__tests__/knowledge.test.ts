import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GROUNDING_THRESHOLD } from '@virtual-assistant/contracts';
import { contentTerms, isGrounded, runKnowledgeQuery } from '../knowledge';
import type { GoldenCase, GroundedExpected } from '../types';

const goldenDir = join(dirname(dirname(dirname(fileURLToPath(import.meta.url)))), 'golden');

describe('knowledge executor (regional phrasings + grounding gate)', () => {
  it('strips stopwords but keeps content terms', () => {
    expect(contentTerms('What is the LFSA election maximum?')).toEqual(['lfsa', 'election', 'maximum']);
  });

  it('grounds an MRI coverage query and cites SPD-12', async () => {
    const r = await runKnowledgeQuery('Is an MRI covered by the plan?');
    expect(r.groundingScore).toBeGreaterThanOrEqual(GROUNDING_THRESHOLD);
    expect(r.citationIds).toContain('SPD-12');
    expect(isGrounded(r)).toBe(true);
  });

  it('fails the grounding gate for off-plan questions', async () => {
    const r = await runKnowledgeQuery('Does the plan cover pet insurance for my dog?');
    expect(r.groundingScore).toBeLessThan(GROUNDING_THRESHOLD);
    expect(isGrounded(r)).toBe(false);
  });

  it('every golden grounded case retrieves its expected SPD chunks above the gate', async () => {
    const raw = JSON.parse(readFileSync(join(goldenDir, 'extended-cases.json'), 'utf8')) as {
      cases: GoldenCase[];
    };
    const groundedCases = raw.cases.filter((c) => c.expected.type === 'grounded');
    expect(groundedCases.length).toBeGreaterThanOrEqual(10);
    for (const c of groundedCases) {
      const expected = c.expected as GroundedExpected;
      const r = await runKnowledgeQuery(c.setup.knowledgeQuery ?? '');
      expect(r.groundingScore, `${c.id} grounding`).toBeGreaterThanOrEqual(expected.minGroundingScore);
      for (const chunk of expected.chunkIds) {
        expect(r.citationIds, `${c.id} citations`).toContain(chunk);
      }
    }
  });

  it('every golden escalation case stays below the gate', async () => {
    const raw = JSON.parse(readFileSync(join(goldenDir, 'extended-cases.json'), 'utf8')) as {
      cases: GoldenCase[];
    };
    const escalations = raw.cases.filter(
      (c) => c.expected.type === 'escalate' && typeof c.setup.knowledgeQuery === 'string',
    );
    expect(escalations.length).toBeGreaterThanOrEqual(2);
    for (const c of escalations) {
      const r = await runKnowledgeQuery(c.setup.knowledgeQuery ?? '');
      expect(r.groundingScore, `${c.id} must escalate`).toBeLessThan(GROUNDING_THRESHOLD);
    }
  });
});
