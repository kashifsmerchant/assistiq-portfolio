import type { CardStatus } from '@virtual-assistant/contracts';

/**
 * Synthetic personas. Entirely fictional — no real member data.
 * Canonical facts: docs/DOMAIN.md §6.
 */

export interface FixtureCard {
  cardId: string;
  last4: string;
  status: CardStatus;
  label: string;
  issued: string;
}

export interface LostReportRecord {
  cardId: string;
  daysAgo: number;
  outcome: 'REPLACED' | 'CANCELLED';
}

export interface FixtureMember {
  id: string;
  userIdHash: string;
  name: string;
  firstName: string;
  age: number;
  role: string;
  lifeEvent: {
    type: 'divorce';
    windowDays: number;
    daysRemaining: number;
    tasks: string[];
  } | null;
  accounts: {
    hsaBalanceUsd: number;
    hsaBeneficiary: string;
    hsaBeneficiaryStale: boolean;
    lfsaElectionUsd: number;
    lfsaUnusedUsd: number;
    dcfsaElectionUsd: number;
  };
  cardIds: string[];
  /** Lost/stolen reports in the trailing 30 days (baseline; scenarios may seed more). */
  reportHistory: LostReportRecord[];
}

export const CARDS: Record<string, FixtureCard> = {
  'card-4821': {
    cardId: 'card-4821',
    last4: '4821',
    status: 'ACTIVE',
    label: 'Benefits debit card',
    issued: '2025-06-20',
  },
  'card-9077': {
    cardId: 'card-9077',
    last4: '9077',
    status: 'DEACTIVATED',
    label: 'Benefits debit card (replaced)',
    issued: '2024-01-15',
  },
  'card-1104': {
    cardId: 'card-1104',
    last4: '1104',
    status: 'ACTIVE',
    label: 'HSA debit card',
    issued: '2025-02-01',
  },
  'card-7730': {
    cardId: 'card-7730',
    last4: '7730',
    status: 'ACTIVE',
    label: 'LFSA debit card',
    issued: '2025-02-01',
  },
  'card-2291': {
    cardId: 'card-2291',
    last4: '2291',
    status: 'FROZEN',
    label: 'Benefits debit card',
    issued: '2023-08-11',
  },
};

export const MEMBERS: Record<string, FixtureMember> = {
  'mem-penny': {
    id: 'mem-penny',
    userIdHash: 'u-8f3a21c9',
    name: 'Penny Alvarez',
    firstName: 'Penny',
    age: 34,
    role: 'Marketing manager',
    lifeEvent: {
      type: 'divorce',
      windowDays: 30,
      daysRemaining: 28,
      tasks: [
        'Remove ex-spouse from the medical plan',
        'Adjust LFSA election mid-year',
        'Update HSA beneficiary designation',
        'Determine dependent-care FSA changes',
      ],
    },
    accounts: {
      hsaBalanceUsd: 3240.55,
      hsaBeneficiary: 'D. Alvarez (ex-spouse)',
      hsaBeneficiaryStale: true,
      lfsaElectionUsd: 2600,
      lfsaUnusedUsd: 412,
      dcfsaElectionUsd: 5000,
    },
    cardIds: ['card-4821', 'card-9077'],
    // One prior lost-card report 26 days ago: card-9077 was reported, deactivated,
    // and replaced by card-4821's reissue — sets up the S3 velocity demo.
    reportHistory: [{ cardId: 'card-9077', daysAgo: 26, outcome: 'REPLACED' }],
  },
  'mem-marcus': {
    id: 'mem-marcus',
    userIdHash: 'u-c47d90e2',
    name: 'Marcus Webb',
    firstName: 'Marcus',
    age: 41,
    role: 'Field operations lead',
    lifeEvent: null,
    accounts: {
      hsaBalanceUsd: 1876.1,
      hsaBeneficiary: 'T. Webb',
      hsaBeneficiaryStale: false,
      lfsaElectionUsd: 1200,
      lfsaUnusedUsd: 745,
      dcfsaElectionUsd: 0,
    },
    cardIds: ['card-1104', 'card-7730', 'card-2291'],
    reportHistory: [],
  },
};

export const memberById = (id: string): FixtureMember => {
  const m = MEMBERS[id];
  if (!m) throw new Error(`Unknown member: ${id}`);
  return m;
};

export const cardById = (id: string): FixtureCard => {
  const c = CARDS[id];
  if (!c) throw new Error(`Unknown card: ${id}`);
  return c;
};
