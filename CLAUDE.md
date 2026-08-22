# Virtual Assistant Portfolio — project memory

Read this first, then `docs/PLAN.md` and `docs/DOMAIN.md` (canonical domain facts — never
contradict them). Log judgment calls in `docs/decisions/agent-<X>.md` (lane agents) or
`docs/DECISIONS.md` (integrator only).

## What this is
Portfolio case study by **Kashif Merchant**: Virtual Assistant, an agentic Health & Benefits concierge
on the Agentic Platform. Working prototype + governance console + evals + diagrams + specs/PDFs +
deck. **"Trust is the Product"** — governance must be visible everywhere.

## Stack (pinned — do not upgrade)
- Node 18.20 · pnpm 10 workspaces · TypeScript 5 (strict)
- `apps/web`: Next.js 14.2 App Router · React 18 · Tailwind 3.4 (preset from `@virtual-assistant/design-tokens`) · zustand · lucide-react · framer-motion
- `packages/agent-engine`, `packages/mock-apis`, `packages/contracts`, `packages/design-tokens`: pure TS, built with tsc, tested with vitest
- Tooling: tsx (scripts) · Playwright (screenshots) · Puppeteer + marked (PDFs) · @mermaid-js/mermaid-cli (diagrams) · pptxgenjs (deck) · sharp (image compose)

## Hard rules
- **Mock-first:** everything runs with `pnpm i && pnpm dev`, zero API keys, offline. Live mode (`AnthropicProvider`, model `claude-sonnet-4-6`) is optional behind the `LLMProvider` adapter and nothing may depend on it.
- **Contracts are frozen:** `packages/contracts/src/*`. Do not edit; propose changes in your decisions file and work around.
- **No `pnpm add` / `pnpm install`** in lane agents — all deps are pre-installed (see docs/PLAN.md A6). No git commands in lane agents.
- **Synthetic only:** no real member data, no real employer-internal names/endpoints, no real people except Kashif Merchant. Support line is always **1-877-555-0110**.
- **Quality bar:** no lorem ipsum, no TODO/FIXME, no broken links, no placeholder images in final artifacts, no console errors on boot.
- **Disclaimer verbatim** (app footer, README, deck footer, every PDF page footer) — import `DISCLAIMER` from `@virtual-assistant/contracts`:
  "Portfolio demonstration by Kashif Merchant — independent prototype with synthetic data. Not affiliated with any employer; contains no proprietary code or data."

## Canonical IDs (from `@virtual-assistant/contracts`)
- Scenarios: `S1`–`S6` · Policies: `P-001`–`P-007` · Guardrails: `GR-CARD-001`–`GR-CARD-026` · Layers: `L1`–`L7` · Eval tests: `AT-01`–`AT-14` · Risk tiers: `ART-1|ART-2|ART-3`
- Tool naming: `target___tool`, e.g. `cards-mcp___report_lost_card`
- Policy evaluation: forbid wins → any permit → default deny; middleware fails closed.

## Design tokens (from `@virtual-assistant/design-tokens` — never hardcode)
- Dark navy base `#0A1628` family · teal primary `#14B8A6` family · amber accent `#F59E0B` family · off-white text `#F1F5F9` · danger `#EF4444` (DENY) 
- Fonts: **Space Grotesk** (headings) · **Inter** (body) · **JetBrains Mono** (code/data/trace)
- Semantic: ALLOW=teal · DENY=red · BLOCK=amber · LOG_ONLY=slate
- Consume via: Tailwind preset (`tailwind-preset.cjs`), CSS vars (`css/tokens.css`), TS (`tokens`), Mermaid themes (`mermaid-theme.{dark,light}.json`), pptx palette (`pptx-palette`)

## Commands
- `pnpm dev` — web app (Next, port 3000) · `pnpm build` — all packages
- `pnpm typecheck` · `pnpm test` (vitest) · `pnpm lint` (next lint)
- `pnpm eval` — eval runner, writes `evals/report.json` + `evals/report.html`
- `pnpm build:artifacts` — diagrams + PDFs + deck + visuals (Phase 2+)

## Conventions
- Workspace imports: `@virtual-assistant/contracts`, `@virtual-assistant/design-tokens`, `@virtual-assistant/agent-engine`, `@virtual-assistant/mock-apis`
- Files kebab-case; React components PascalCase; named exports preferred
- Money in USD numbers, timestamps ISO-8601 strings, masked PANs render `••••1234` only
- Every engine tool call must emit exactly one `AuditEvent` (schema in contracts) — no exceptions
