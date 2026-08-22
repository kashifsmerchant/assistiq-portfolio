# Virtual Assistant Portfolio — Build Plan

**Status:** Phase 3 local QA complete — public repository rename pending GitHub authentication · **Owner:** Kashif Merchant · **Last updated:** 2026-08-21

> Phase-1 note: lanes C/D/E returned clean; lanes A/B/F landed their work but stalled before
> reporting; a post-barrier alignment agent (G) wired the seams and drove the repo green
> (76 unit tests, all eval gates, browser smoke incl. kill switch). Integration then formalized
> P-108/P-109 into contracts, added `?scenario=`/`?tab=` deep links + testids, captured all 20
> screenshots, and rebuilt deck/PDFs/one-pager with real assets.
>
> 2026-08-21 brand migration: the product, platform, package scope, spec IDs, artifact names,
> metadata, and intended repository slug were renamed end-to-end. Source, PDF text, deck XML,
> filenames, screenshots, builds, tests, evals, and responsive routes were re-verified.

This plan is re-read between phases. If reality diverges, this file is updated first.

---

## 1. Mission recap

Build a complete, demo-ready portfolio artifact set for **Virtual Assistant** — an agentic
"Personal Benefits Concierge" for Health & Benefits members, built on the **Agentic Platform**
(AgentCore-style runtime, MCP gateway, policy-as-code governance). Audience: interviewers,
hiring VPs, prospective clients. Quality bar: projectable in a director/VP interview.

Through-line: **"Trust is the Product."** Governance must be *visible* — the agent trace
("Governance X-Ray"), the governance console, and the eval dashboard are the stars, not the chat.

Deliverables: D1 prototype · D2 agent engine · D3 diagrams (8) · D4 journey visuals & mockups ·
D5 six spec PDFs · D6 ~20-slide deck · D7 README/repo polish. All traced to specs in `/specs`.

Canonical domain facts live in [docs/DOMAIN.md](DOMAIN.md) — the single source of truth
transcribed from the project brief. **No agent may contradict it.**

## 2. Architecture decisions (load-bearing)

| # | Decision | Why | Alternative rejected |
|---|----------|-----|----------------------|
| A1 | **Stack pin:** Next.js 14.2 (App Router) + React 18 + TypeScript 5 + Tailwind 3.4, pnpm workspaces | Node 18.20 on this machine; maximally stable; Tailwind preset story is mature on v3 | Next 15/React 19 (newer, riskier with Node 18 + ecosystem) |
| A2 | **Engine runs client-side in the browser.** `packages/agent-engine` is pure TS; the demo, trace panel, governance console, and kill switch all share one in-memory audit bus + zustand store (module-level, survives client-side navigation) | Deterministic, zero server state, works offline and on static hosting; kill-switch flip is instantly visible across routes | Server engine + SSE (more moving parts, no offline guarantee) |
| A3 | **Live mode** = `AnthropicProvider` behind the same `LLMProvider` interface, invoked via a Next API route (`/api/agent`) so the key stays server-side; mock `ScriptedProvider` is the default and the only thing CI/evals depend on | Brief: mock-first, keys optional | Client-side key entry (leaks keys) |
| A4 | **Policies are data:** P-001…P-007 expressed as a small condition-AST (attr/op/value) evaluated by a generic engine (forbid-wins → any-permit → default-deny). Source-of-truth objects also carry Cedar-style display source + plain English | Console renders the same objects the engine evaluates — provably "policy-as-code" | Hardcoded if-branches (fails the brief explicitly) |
| A5 | **Contracts frozen in `packages/contracts`** (IDs, audit event, A2UI union, trace types, engine API, policy AST, scenario script shape). Added as a package beyond the brief's layout — logged in DECISIONS | Six parallel agents need one type surface | Types scattered per package (integration hell) |
| A6 | **All npm deps pre-declared + installed in Phase 0.** Lane agents must NOT run `pnpm add`/`install` (lockfile races). `pnpm.onlyBuiltDependencies` allows puppeteer/sharp/esbuild builds under pnpm 10 | Six concurrent agents + one lockfile = corruption | Per-agent installs |
| A7 | **Fonts self-hosted** via `@fontsource/*` (Space Grotesk, Inter, JetBrains Mono) | Offline requirement; also used by Playwright screenshots and PDF renderer | next/font/google (needs network at build) |
| A8 | **Scenario scripts** drive mock mode: each scenario is an ordered list of steps; the chat shows the next scripted user utterance as a tappable suggestion → fully deterministic yet feels interactive | Reliable 5-minute demo; no typing surprises | Free-text against a fake NLU (fragile) |
| A9 | **S3/P-005 seeding:** the gauntlet scenario seeds Penny with `recentReports30d = 2` (one report 26 days ago + one "earlier today" in the demo narrative) so the attempted report is the 3rd and P-005 (`>= 2`) fires — consistent with AT-06 | Keeps the canonical `>= 2` semantics AND the S3 script beat | Changing P-005 to `>= 1` (contradicts DOMAIN) |
| A10 | **`evals/report.json` is committed** so `/evals` renders in a clean checkout; a dev-only API route re-runs the real runner on demand | Boot-clean requirement | Runtime-only report (blank page on first boot) |
| A11 | Visuals (journey maps, stat cards, phone mockups) are **token-styled HTML pages under hidden routes** (`/mockups/*`, `/visuals/*`) screenshotted by Playwright at 3× | One design system everywhere, pixel-perfect, reproducible | Hand-drawn images (off-system, unmaintainable) |
| A12 | PDFs: markdown → HTML (marked) + token stylesheet → **Puppeteer** print-to-PDF with running header/footer + disclaimer. Diagrams: `@mermaid-js/mermaid-cli` themed dark + light from tokens | Single styled pipeline per brief | pandoc/LaTeX (font/theming friction) |

## 3. Phases

### Phase 0 — Foundations (me, sequential) — COMPLETE
- [x] git init, directory skeleton
- [x] docs/PLAN.md (this file), docs/DOMAIN.md (canonical §2), docs/DECISIONS.md, CLAUDE.md
- [x] Root workspace: package.json, pnpm-workspace.yaml, tsconfig.base.json, .gitignore, CI
- [x] `packages/contracts` — frozen type surface (IDs, AuditEvent, A2UI, trace, engine API, policy AST, scenario shape, DISCLAIMER const)
- [x] `packages/design-tokens` — tokens.ts, CSS variables (dark+light), Tailwind preset, Mermaid themes (dark+light), pptx palette, PDF stylesheet base
- [x] `packages/mock-apis` — synthetic dataset (Penny Alvarez, Marcus Webb, cards, CLM-2214, SPD markdown + chunk IDs) + API skeletons
- [x] `packages/agent-engine` — compile-clean stub implementing the engine contract (Agent A replaces internals)
- [x] `apps/web` — boot-clean Next skeleton (layout, fonts, tokens, footer disclaimer, initial home)
- [x] `evals` — golden AT-01…14 cases (frozen), runner stub; `deck` + `scripts` stubs
- [x] Spec skeletons (6) with IDs, version/owner/status tables
- [x] `pnpm install`, typecheck green, Playwright chromium installed
- [x] Commit: `chore: phase 0 — monorepo scaffold, frozen contracts, canonical domain pack`

### Phase 1 — Parallel lanes (Workflow: 6 agents)
Each agent first reads `CLAUDE.md`, `docs/PLAN.md`, `docs/DOMAIN.md`, `packages/contracts/src/*`, and its spec skeleton(s). Contracts are frozen; proposed changes go to `docs/decisions/agent-<X>.md` (NOT DECISIONS.md — merge conflicts) and the agent works around in the meantime. No git commands. No `pnpm add`.

| Agent | Lane (owns these paths) | DoD |
|---|---|---|
| A — Engine | `packages/agent-engine`, `packages/mock-apis` | All AT unit tests green; fail-closed middleware tests green; audit events validate against schema; policies are data |
| B — Web | `apps/web` | Six scenarios play end-to-end in mock mode; trace/governance/evals/journeys/architecture render with seeded data; zero console errors; responsive 1440 + 390; mockup + visual routes exist |
| C — Diagrams | `docs/diagrams`, `scripts/render-diagrams.sh` | 8 `.mmd` files render clean SVG+PNG in dark+light themes; terminology matches DOMAIN exactly |
| D — Docs/PDF | `specs/*`, `scripts/build-pdfs.ts`, `docs/pdf` | Six styled PDFs: covers, headers/footers, disclaimer every page, no unresolved cross-refs |
| E — Deck | `deck/` | `Virtual-Assistant-Portfolio-Review.pptx` compiles; ~20 slides per D6; tagged screenshot placeholders; layout verified by rendering slides to PNG |
| F — Evals & journeys | `evals/`, `docs/visuals`, `scripts/screenshots.ts` | `pnpm eval` exits 0, all gates met, ≥50 golden cases; report.json + HTML; journey visuals + one-pager PDF; screenshots script ready |

### Phase 2 — Integration (me, sequential) — COMPLETE
Wire web↔engine live (replace any stubs) · run all six scenarios in the browser (preview tools) · run `scripts/screenshots.ts` (hero, trace-ALLOW, trace-DENY, kill-switch DENY, governance console, eval dashboard, each mockup) · inject real captures into deck + README + PDFs · rebuild all artifacts · merge `docs/decisions/*` into DECISIONS.md · per-lane commits.

### Phase 3 — QA & ship (me) — LOCAL QA COMPLETE
Run the acceptance checklist (§7 of brief; mirrored in this repo as docs/PLAN.md §5) top-to-bottom, fix all, repo-wide greps (PII/TODO/lorem/real-employer terms), CI green, tag v1.0.0, `gh repo create virtual-assistant-portfolio --public … --push`.

## 4. Risks & mitigations
- **Headless-browser downloads** (Playwright/Puppeteer) are heavy → installed once in Phase 0; agents never install.
- **Six agents, one lockfile** → deps pre-installed (A6).
- **DECISIONS.md write races** → per-agent decision files merged in Phase 2.
- **Deck fonts**: pptx can't embed webfonts reliably → deck uses the font *names* with safe fallbacks; all visual richness comes from screenshots/images rendered by the browser (which has the fonts).
- **Node 18** → all tool versions pinned to Node-18-compatible majors.
- **Scenario/AT consistency** → single source: contracts + DOMAIN; evals and UI import the same scenario scripts.

## 5. Acceptance checklist (must all pass before "done")
Mirrors brief §7 — tracked at ship time: boot-clean routes; six scenarios in mock mode; S3 ≥ 4 visible DENY/BLOCKs with IDs + plain English; kill switch flips live behavior + JSONL export clean of PII; `pnpm eval` gates pass + AT-01…14 green in UI; 8 diagrams × 2 themes; 6 styled PDFs + one-pager; deck with real screenshots; README hero + working links + DEMO-SCRIPT talk track; greps clean; CI green; v1.0.0 pushed.
