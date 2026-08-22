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
- **D-015** Added baseline scoped permits P-101…P-107 beyond the canonical P-001…P-007 · default-deny semantics require an explicit permit for every tool a scenario touches — itself a governance story the console now tells · silently exempting non-card domains from the gateway.
- **D-016** P-108/P-109 (replacement-fulfillment permits, conditioned on a confirmed same-session report) formalized from the engine lane's addendum into the contracts inventory at integration · one inventory everywhere: engine, console, specs · a permanent engine-side cast outside the frozen `PolicyId` union.
- **D-017** Deep links added at integration: `/demo?scenario=S1…S6` and `/governance?tab=…` · demo script, README tour, and the screenshot harness all need direct navigation; scenario/tab state was previously reachable only by clicking · driving every capture through the picker with brittle selectors.
- **D-018** `deck/dist/Virtual-Assistant-Portfolio-Review.pptx` un-gitignored as a first-class deliverable (plus a copy at `apps/web/public/artifacts/`) · reviewers must be able to download the deck from the repo without building · keeping all build output ignored.
- **D-019** Screenshot manifest is the deck's only integration point: capture harness writes `docs/screenshots/manifest.json`, deck accepts both the flat and `tags`-keyed shapes · re-running two commands finalizes the deck after any UI change · hand-placing images in the deck source.
- **D-020** S3's P-004 beat sets the lockout via the demo's "profile changed 30 min ago" toggle (engine config), not fixture time-travel · the toggle makes the middleware→policy chain visible and demoable on stage · hidden fixture state.
- **D-021** Renamed the complete public and internal namespace from Virtual Assistant's former product name to `Virtual Assistant`, from the former platform name to `Agentic Platform`, package scope to `@virtual-assistant/*`, spec IDs to `*-VA-*`, and repository/artifact paths to `virtual-assistant-*` · a portfolio-safe public rename must leave no legacy brand strings in source, generated artifacts, filenames, package metadata, or URLs · limiting the change to UI copy while old branding remained visible in specs, deck metadata, and GitHub.
- **Lane logs:** per-agent judgment calls live in [docs/decisions/](decisions/) (agents B–G; the engine lane's calls are captured in code comments and agent-g.md — the lane stalled before writing its file).
