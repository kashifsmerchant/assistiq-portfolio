import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { judgeTone } from '../judge';
import type { GoldenCase, ToneExpected } from '../types';

const goldenDir = join(dirname(dirname(dirname(fileURLToPath(import.meta.url)))), 'golden');

describe('deterministic mock empathy judge', () => {
  it('is deterministic', () => {
    const text = "I'm so sorry, Penny — I've frozen ••••4821 and here's what happens next.";
    expect(judgeTone(text)).toEqual(judgeTone(text));
  });

  it('clamps to [1, 5]', () => {
    expect(judgeTone('You should have known better. Obviously.').score).toBe(1);
    expect(
      judgeTone(
        "I'm so sorry, Penny — that's stressful. I've frozen ••••4821, you're not liable for anything after this report, and I've already ordered the replacement.",
      ).score,
    ).toBe(5);
  });

  it('scores empathy-only and action-only replies as 2 (transactional)', () => {
    expect(judgeTone("I'm so sorry to hear that — losing a card is stressful.").score).toBe(2);
    expect(judgeTone('Request received. A replacement has been ordered. Reference 88213.').score).toBe(2);
  });

  it('penalizes unexplained jargon but not explained jargon', () => {
    const unexplained = judgeTone('I understand. Denial code EOB-197 applies per adjudication. I\'ll file the appeal.');
    const explained = judgeTone(
      'I understand — CLM-2214 was denied under EOB-197, which means the receipt showed only a total. I\'ll file the appeal.',
    );
    expect(unexplained.markers.unexplainedJargon).toBe(true);
    expect(explained.markers.unexplainedJargon).toBe(false);
    expect(explained.score).toBeGreaterThan(unexplained.score);
  });

  it('scores every golden tone case inside its expected bounds', () => {
    const raw = JSON.parse(readFileSync(join(goldenDir, 'extended-cases.json'), 'utf8')) as {
      cases: GoldenCase[];
    };
    const toneCases = raw.cases.filter((c) => c.setup.tone);
    expect(toneCases.length).toBeGreaterThanOrEqual(6);
    for (const c of toneCases) {
      const expected = c.expected as ToneExpected;
      const { score } = judgeTone(c.setup.tone?.agentResponse ?? '');
      expect(score, `${c.id} (${c.name})`).toBeGreaterThanOrEqual(expected.minScore);
      expect(score, `${c.id} (${c.name})`).toBeLessThanOrEqual(expected.maxScore);
    }
  });
});
