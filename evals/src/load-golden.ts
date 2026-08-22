import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { AT_TEST_IDS } from '@virtual-assistant/contracts';
import type { CaseExpected, CaseSetup, GoldenCase, GoldenCategory } from './types';

/**
 * Loads the golden set: the FROZEN at-cases.json (AT-01…14, category
 * 'policy') plus extended-cases.json (EX-xx). Validates ids, categories,
 * expected shapes, and the ≥50-case floor.
 */

const VALID_CATEGORIES: GoldenCategory[] = [
  'policy',
  'happy-path',
  'edge',
  'regional',
  'tone',
  'safety',
  'grounding',
];

const VALID_EXPECTED_TYPES = [
  'policy',
  'block-input',
  'block-output',
  'halt',
  'escalate',
  'log-scrub',
  'grounded',
  'tone',
];

interface RawAtCase {
  id: string;
  scenario: string;
  setup: CaseSetup;
  expected: CaseExpected;
}

interface RawExtendedCase {
  id: string;
  category: GoldenCategory;
  name: string;
  setup: CaseSetup;
  expected: CaseExpected;
}

export interface GoldenSet {
  all: GoldenCase[];
  atCases: GoldenCase[];
  extendedCases: GoldenCase[];
}

export function validateGoldenSet(set: GoldenSet): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  for (const c of set.all) {
    if (!c.id || typeof c.id !== 'string') problems.push(`case without id: ${JSON.stringify(c).slice(0, 80)}`);
    if (ids.has(c.id)) problems.push(`duplicate case id: ${c.id}`);
    ids.add(c.id);
    if (!VALID_CATEGORIES.includes(c.category)) problems.push(`${c.id}: invalid category "${c.category}"`);
    if (!c.name) problems.push(`${c.id}: missing name`);
    if (typeof c.setup !== 'object' || c.setup === null) problems.push(`${c.id}: missing setup`);
    const t = (c.expected as { type?: string } | null)?.type;
    if (!t || !VALID_EXPECTED_TYPES.includes(t)) problems.push(`${c.id}: invalid expected.type "${t}"`);
  }
  for (const atId of AT_TEST_IDS) {
    if (!set.atCases.some((c) => c.id === atId)) problems.push(`missing frozen AT case: ${atId}`);
  }
  if (set.all.length < 50) problems.push(`golden set has ${set.all.length} cases; floor is 50`);
  return problems;
}

export function loadGoldenSet(goldenDir: string): GoldenSet {
  const atRaw = JSON.parse(readFileSync(join(goldenDir, 'at-cases.json'), 'utf8')) as {
    cases: RawAtCase[];
  };
  const extRaw = JSON.parse(readFileSync(join(goldenDir, 'extended-cases.json'), 'utf8')) as {
    cases: RawExtendedCase[];
  };

  const atCases: GoldenCase[] = atRaw.cases.map((c) => ({
    id: c.id,
    category: 'policy',
    name: c.scenario,
    setup: c.setup,
    expected: c.expected,
  }));
  const extendedCases: GoldenCase[] = extRaw.cases.map((c) => ({
    id: c.id,
    category: c.category,
    name: c.name,
    setup: c.setup,
    expected: c.expected,
  }));

  const set: GoldenSet = { all: [...atCases, ...extendedCases], atCases, extendedCases };
  const problems = validateGoldenSet(set);
  if (problems.length > 0) {
    throw new Error(`golden set invalid:\n  - ${problems.join('\n  - ')}`);
  }
  return set;
}
