# Decision log

One line each: decision · why · alternative rejected. Lane agents append to
`docs/decisions/agent-<X>.md`; merged here at integration.

- **D-001** Added `packages/contracts` beyond the brief's layout · six parallel lanes need one frozen type surface · scattering types per package.
- **D-002** Stack pinned to Next 14.2 / React 18 / Tailwind 3.4 / TS 5 · host runs Node 18.20; maximal stability · Next 15 + React 19.
- **D-003** Agent engine runs client-side in the browser; audit bus + zustand store shared across routes · deterministic, offline, kill-switch flips live without server state · server engine + SSE.
- **D-004** Live mode routed through `/api/agent` (server-side key) behind the same `LLMProvider` interface · keys never reach the client; mock stays the default · client-held key.
- **D-005** Policies P-001…P-007 expressed as condition-AST data evaluated generically (forbid → permit → default-deny) · console displays the same objects the engine runs · hardcoded branches.
- **D-006** All npm dependencies pre-declared and installed in Phase 0; lane agents may not run installs · one lockfile, six concurrent writers · per-agent `pnpm add`.
- **D-007** Fonts self-hosted via `@fontsource/*` · offline boot requirement; consistent rendering in Playwright/Puppeteer · next/font/google.
- **D-008** S3 seeds Penny with `recentReports30d = 2` (26 days ago + "earlier today" in the narrative) so the gauntlet's repeat-report beat fires P-005 (`>= 2`) as written and stays consistent with AT-06 (3rd report denied) · keeping canonical policy semantics · weakening P-005 to `>= 1`.
- **D-009** `evals/report.json` committed so `/evals` renders on clean checkout; dev-only API route re-runs the live runner · boot-clean acceptance requirement · runtime-only report.
- **D-010** Journey visuals, stat cards, and phone mockups are token-styled hidden routes screenshotted by Playwright at 3× · single design system everywhere; reproducible · hand-authored images.
- **D-011** PDF pipeline = markdown → marked → HTML + token stylesheet → Puppeteer print; diagrams via @mermaid-js/mermaid-cli themed from tokens (dark + light) · one styled pipeline · pandoc/LaTeX.
- **D-012** Repo lint = `next lint` (web) + `tsc --noEmit` everywhere · honest, low-friction CI signal · repo-wide eslint flat-config churn across six agents.
- **D-013** Scenario scripts double as demo driver and eval fixtures; chat advances via tappable scripted suggestions · deterministic 5-minute demo, no fake NLU · free-text intent matching.
- **D-014** Attachments referenced in the kickoff message (risk-tiering xlsx, PDFs) were not materialized to disk; DOMAIN.md §2.4 values from the brief are treated as canonical · brief says domain pack is single source of truth · blocking on unavailable files.
