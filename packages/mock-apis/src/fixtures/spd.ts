/**
 * Synthetic "Summary Plan Description" — the Knowledge Agent's corpus.
 * Entirely fictional plan authored for this portfolio prototype.
 * Chunk IDs are stable and cited by grounded answers (GR-CARD-018).
 */

export interface SpdChunk {
  id: string;
  sectionTitle: string;
  text: string;
}

export const SPD_META = {
  planName: 'Evergreen Flexible Benefits Plan',
  sponsor: 'Harborlight Industries, Inc. (fictional plan sponsor)',
  planYear: '2026',
  documentId: 'SPD-2026-EVG',
} as const;

export const SPD_CHUNKS: SpdChunk[] = [
  {
    id: 'SPD-01',
    sectionTitle: '1. About this document',
    text: 'This Summary Plan Description (SPD) describes the Evergreen Flexible Benefits Plan for the 2026 plan year, sponsored by Harborlight Industries, Inc. It summarizes your medical coverage, Health Savings Account (HSA), Limited-Purpose Flexible Spending Account (LFSA), Dependent-Care Flexible Spending Account (DCFSA), and the benefits debit card program. If this summary conflicts with the official plan document, the plan document governs.',
  },
  {
    id: 'SPD-02',
    sectionTitle: '1. About this document',
    text: 'Questions about your benefits may be directed to the Benefits Service Center at 1-877-555-0110, weekdays 7 a.m.–7 p.m. Central Time, or through the Virtual Assistant digital concierge available in the member portal and mobile app.',
  },
  {
    id: 'SPD-03',
    sectionTitle: '2. Eligibility and enrollment',
    text: 'You are eligible for the plan on the first day of the month following your date of hire if you are a regular employee scheduled to work 30 or more hours per week. Eligible dependents include your legal spouse and children under age 26. You must enroll during your initial eligibility window or during Open Enrollment, unless you experience a qualifying life event.',
  },
  {
    id: 'SPD-04',
    sectionTitle: '3. Qualifying life events',
    text: 'Certain events allow you to change your elections outside Open Enrollment. Qualifying life events include marriage, divorce or legal separation, birth or adoption of a child, death of a dependent, loss of other coverage, and a court order such as a QMCSO. Election changes must be consistent with the event.',
  },
  {
    id: 'SPD-05',
    sectionTitle: '3. Qualifying life events',
    text: 'You must submit qualifying life event changes within 30 days of the event date. If you miss the 30-day window, you must wait until the next Open Enrollment period. For divorce, coverage for an ex-spouse ends on the last day of the month in which the divorce is final; continued coverage may be available through COBRA for up to 36 months.',
  },
  {
    id: 'SPD-06',
    sectionTitle: '3. Qualifying life events',
    text: 'After a divorce you should: (1) remove your ex-spouse from medical, dental, and vision coverage; (2) review and update your HSA beneficiary designation, which is not changed automatically by divorce; (3) re-evaluate your LFSA election, which may be increased or decreased mid-year consistent with the event; and (4) determine whether your Dependent-Care FSA election remains appropriate under IRS limits for your new filing status.',
  },
  {
    id: 'SPD-07',
    sectionTitle: '4. Health Savings Account (HSA)',
    text: 'If you enroll in the High-Deductible Health Plan (HDHP) option you may contribute to a Health Savings Account. For 2026 the IRS contribution limits are $4,400 for employee-only coverage and $8,750 for family coverage, plus a $1,000 catch-up contribution if you are age 55 or older. HSA balances roll over year to year and are yours to keep.',
  },
  {
    id: 'SPD-08',
    sectionTitle: '4. Health Savings Account (HSA)',
    text: 'Your HSA beneficiary designation determines who receives your HSA balance upon your death. Divorce does not automatically revoke a beneficiary designation under this plan — you must file an updated designation form. If your spouse is your beneficiary, the account transfers tax-free; other beneficiaries receive the balance as taxable income.',
  },
  {
    id: 'SPD-09',
    sectionTitle: '5. Limited-Purpose FSA (LFSA)',
    text: 'The Limited-Purpose FSA reimburses eligible dental and vision expenses only, allowing you to preserve HSA funds. The 2026 election maximum is $3,300. Eligible expenses include dental cleanings, fillings, crowns, orthodontia, eye exams, prescription glasses, contact lenses, and LASIK.',
  },
  {
    id: 'SPD-10',
    sectionTitle: '5. Limited-Purpose FSA (LFSA)',
    text: 'LFSA funds are subject to the use-it-or-lose-it rule: amounts unused at the end of the plan-year run-out period (March 31 of the following year) are forfeited to the plan. You may change your LFSA election mid-year only if you experience a qualifying life event and the change is consistent with that event.',
  },
  {
    id: 'SPD-11',
    sectionTitle: '6. Dependent-Care FSA (DCFSA)',
    text: 'The Dependent-Care FSA reimburses eligible child- and dependent-care expenses that allow you (and your spouse, if married) to work. The IRS limit for 2026 is $5,000 per household ($2,500 if married filing separately). Following a divorce, only the custodial parent may generally use a DCFSA, and your election should be re-evaluated against your new filing status.',
  },
  {
    id: 'SPD-12',
    sectionTitle: '7. Covered services — diagnostic imaging',
    text: 'Advanced diagnostic imaging, including MRI, CT, and PET scans, is covered at 80% of the allowed amount after you meet the annual deductible when performed at an in-network facility. Out-of-network imaging is covered at 50% of the allowed amount after the out-of-network deductible. Emergency imaging is covered at the in-network level regardless of facility.',
  },
  {
    id: 'SPD-13',
    sectionTitle: '7. Covered services — diagnostic imaging',
    text: 'Prior authorization is required for non-emergency MRI and PET scans. Your provider typically submits the authorization request; approval is usually issued within 72 hours. Imaging performed without required prior authorization may be denied, subject to appeal. Freestanding imaging centers are often 40–60% less expensive than hospital-based facilities for the same scan.',
  },
  {
    id: 'SPD-14',
    sectionTitle: '8. Benefits debit card',
    text: 'Your benefits debit card draws on your HSA and LFSA balances automatically, applying purse-priority rules at the point of sale. The card may be used at merchants with an eligible inventory information approval system (IIAS) or at providers matching approved merchant category codes.',
  },
  {
    id: 'SPD-15',
    sectionTitle: '8. Benefits debit card',
    text: 'If your card is lost or stolen, report it immediately through Virtual Assistant or the Benefits Service Center at 1-877-555-0110. Upon a confirmed report the card is deactivated in real time, a replacement is issued within 5–7 business days by mail, and a digital card is provisioned to Apple Pay or Google Wallet, typically usable within minutes. You are not liable for eligible-expense transactions made after the time of report.',
  },
  {
    id: 'SPD-16',
    sectionTitle: '8. Benefits debit card',
    text: 'For your security, certain card actions are restricted: reports require explicit confirmation; a card that is already deactivated cannot be reported again; and card actions may be temporarily locked for 48 hours following a change to your contact profile. Repeated lost-card reports within a 30-day period are reviewed before a new card is issued.',
  },
  {
    id: 'SPD-17',
    sectionTitle: '9. Claims and reimbursement',
    text: 'Claims for out-of-pocket reimbursement must include an itemized receipt showing: provider or merchant name, date of service, description of the service or item, procedure-level charges, and the amount you paid. Credit-card slips and balance-forward statements are not sufficient. Claims are typically processed within 3 business days of receiving complete documentation.',
  },
  {
    id: 'SPD-18',
    sectionTitle: '9. Claims and reimbursement',
    text: 'If a claim is denied, the Explanation of Benefits (EOB) lists a denial code and reason. Common correctable denials include EOB-197 (missing itemized receipt) and EOB-204 (date of service outside the plan year). You may correct and resubmit, or appeal.',
  },
  {
    id: 'SPD-19',
    sectionTitle: '10. Appeals',
    text: 'You have 180 days from the date of a denial notice to file an appeal. Appeals must include the claim number, the reason you believe the denial is incorrect, and supporting documentation. First-level appeals are decided within 30 days. If the denial is upheld, you may request a second-level review by an independent reviewer.',
  },
  {
    id: 'SPD-20',
    sectionTitle: '11. Privacy and data protection',
    text: 'The plan complies with HIPAA privacy and security rules. Your health information is used only for treatment, payment, and health-care operations. Digital assistants operating on plan data are restricted to official plan documents and authorized member records, maintain a complete audit trail, and never expose full card numbers, CVV codes, PINs, or Social Security numbers.',
  },
  {
    id: 'SPD-21',
    sectionTitle: '12. Contact',
    text: 'Benefits Service Center: 1-877-555-0110, weekdays 7 a.m.–7 p.m. CT. Mail: Evergreen Plan Administrator, P.O. Box 55210, Fort Worth, TX 76155. For urgent card issues outside business hours, the Virtual Assistant digital concierge is available 24/7 in the member portal and mobile app.',
  },
];

/** Assembled markdown document (for /architecture display and the PDF appendix). */
export const SPD_MARKDOWN: string = [
  `# ${SPD_META.planName} — Summary Plan Description (${SPD_META.planYear})`,
  `*${SPD_META.sponsor} · Document ${SPD_META.documentId} · Synthetic document authored for the Virtual Assistant portfolio prototype.*`,
  ...Object.values(
    SPD_CHUNKS.reduce<Record<string, string[]>>((acc, chunk) => {
      (acc[chunk.sectionTitle] ??= [`\n## ${chunk.sectionTitle}`]).push(
        `${chunk.text}\n\n<sub>chunk \`${chunk.id}\`</sub>`,
      );
      return acc;
    }, {}),
  ).map((parts) => parts.join('\n\n')),
].join('\n\n');

export const spdChunkById = (id: string): SpdChunk => {
  const c = SPD_CHUNKS.find((x) => x.id === id);
  if (!c) throw new Error(`Unknown SPD chunk: ${id}`);
  return c;
};
