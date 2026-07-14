/**
 * Synthetic claims. All providers fictional.
 */

export interface FixtureClaim {
  claimId: string;
  memberId: string;
  provider: string;
  serviceDate: string;
  amountUsd: number;
  status: 'APPROVED' | 'DENIED' | 'PENDING' | 'APPEAL_SUBMITTED';
  type: string;
  denialReason?: string;
  denialCode?: string;
}

export const CLAIMS: Record<string, FixtureClaim> = {
  'CLM-2214': {
    claimId: 'CLM-2214',
    memberId: 'mem-penny',
    provider: 'Lakeview Imaging Center',
    serviceDate: '2026-06-20',
    amountUsd: 385.0,
    status: 'DENIED',
    type: 'HSA reimbursement',
    denialCode: 'EOB-197',
    denialReason:
      'Missing itemized receipt: the submitted document shows a total only. Plan rules require procedure-level charges, provider tax ID, and date of service.',
  },
  'CLM-2201': {
    claimId: 'CLM-2201',
    memberId: 'mem-penny',
    provider: 'Cedar Family Dental',
    serviceDate: '2026-05-28',
    amountUsd: 210.4,
    status: 'APPROVED',
    type: 'LFSA reimbursement',
  },
  'CLM-2189': {
    claimId: 'CLM-2189',
    memberId: 'mem-penny',
    provider: 'Northbrook Physical Therapy',
    serviceDate: '2026-05-12',
    amountUsd: 96.0,
    status: 'PENDING',
    type: 'HSA reimbursement',
  },
};

/** S5 receipt-filing fixture: what OCR "extracts" from the uploaded photo. */
export const RECEIPT_EXTRACTION = {
  fileLabel: 'receipt-maple-grove.jpg',
  merchant: 'Maple Grove Pharmacy',
  date: '2026-07-10',
  amountUsd: 68.42,
  category: 'Prescription — LFSA/HSA eligible',
  /** 14 fields total on the legacy form; 12 auto-filled, 2 need member confirmation. */
  fieldsTotal: 14,
  fieldsAutoFilled: 12,
  confirmFields: [
    { field: 'Amount', value: '$68.42' },
    { field: 'Date of service', value: '2026-07-10' },
  ],
} as const;

export const claimById = (id: string): FixtureClaim => {
  const c = CLAIMS[id];
  if (!c) throw new Error(`Unknown claim: ${id}`);
  return c;
};
