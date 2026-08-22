/**
 * Virtual Assistant spec → PDF pipeline (Agent D, deliverable D5).
 *
 * specs/*.md → marked → HTML wrapped in a branded template:
 *   - inlines packages/design-tokens/pdf/base.css (token stylesheet)
 *   - embeds Space Grotesk / Inter / JetBrains Mono as base64 @font-face
 *     from the @fontsource packages so Puppeteer renders the real brand fonts
 *   - prepends a navy cover page (spec ID, title, doc-control table, wordmark)
 *     parsed from each spec's own doc-control table — markdown stays the
 *     single source of truth
 *   - resolves relative images to data URIs; a missing diagram render becomes
 *     a clearly-styled fallback box (fix: bash scripts/render-diagrams.sh)
 *   - validates every referenced spec/policy/guardrail/AT/layer/scenario/tier
 *     id against the frozen contracts and fails the build on unknown ids
 * → Puppeteer printToPDF with running header (spec ID + title) and footer
 *   (verbatim DISCLAIMER + "Page X of Y") → docs/pdf/<SPEC-ID>.pdf.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';
import puppeteer from 'puppeteer';
// Root scripts are not a workspace package, so the `@virtual-assistant/contracts`
// alias does not resolve here; import the frozen source directly (D-D01).
import { DISCLAIMER } from '../packages/contracts/src/meta';
import {
  AT_TEST_IDS,
  BASELINE_POLICY_IDS,
  GUARDRAIL_IDS,
  LAYER_IDS,
  POLICY_IDS,
  SCENARIO_IDS,
} from '../packages/contracts/src/ids';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SPECS_DIR = join(ROOT, 'specs');
const OUT_DIR = join(ROOT, 'docs', 'pdf');
const BASE_CSS = readFileSync(join(ROOT, 'packages', 'design-tokens', 'pdf', 'base.css'), 'utf8');

/** Print order for the six specs; anything else appends alphabetically. */
const DOC_ORDER = [
  'SPEC-VA-PRD-001',
  'SPEC-VA-ARCH-001',
  'SPEC-VA-CARD-GR-001',
  'SPEC-VA-CARD-AC-GR-001',
  'EVAL-VA-001',
  'RISK-VA-001',
];

// ---------------------------------------------------------------------------
// Fonts — base64 @font-face from @fontsource (hoisted under apps/web, D-D02)
// ---------------------------------------------------------------------------

const FONT_FAMILIES = [
  { pkg: 'space-grotesk', family: 'Space Grotesk' },
  { pkg: 'inter', family: 'Inter' },
  { pkg: 'jetbrains-mono', family: 'JetBrains Mono' },
];
const FONT_WEIGHTS = [400, 500, 600, 700];

function buildFontFaces(): string {
  const dir = join(ROOT, 'apps', 'web', 'node_modules', '@fontsource');
  const faces: string[] = [];
  for (const { pkg, family } of FONT_FAMILIES) {
    for (const weight of FONT_WEIGHTS) {
      const file = join(dir, pkg, 'files', `${pkg}-latin-${weight}-normal.woff2`);
      if (!existsSync(file)) {
        console.warn(`[pdfs] warn: missing font file ${file} — falling back for ${family} ${weight}`);
        continue;
      }
      const b64 = readFileSync(file).toString('base64');
      faces.push(
        `@font-face { font-family: '${family}'; font-style: normal; font-weight: ${weight}; ` +
          `src: url(data:font/woff2;base64,${b64}) format('woff2'); }`,
      );
    }
  }
  return faces.join('\n');
}

// ---------------------------------------------------------------------------
// Cross-reference validation against the frozen contracts (D-D14)
// ---------------------------------------------------------------------------

const KNOWN_SPEC_IDS = new Set(DOC_ORDER);
const KNOWN_POLICY_IDS = new Set<string>([...POLICY_IDS, ...BASELINE_POLICY_IDS]);
const KNOWN_GUARDRAIL_IDS = new Set<string>(GUARDRAIL_IDS);
const KNOWN_AT_IDS = new Set<string>(AT_TEST_IDS);
const KNOWN_LAYER_IDS = new Set<string>(LAYER_IDS);
const KNOWN_SCENARIO_IDS = new Set<string>(SCENARIO_IDS);
const KNOWN_TIERS = new Set(['ART-1', 'ART-2', 'ART-3']);

function validateCrossRefs(name: string, md: string): string[] {
  const problems: string[] = [];
  const check = (re: RegExp, known: Set<string>, kind: string) => {
    for (const m of md.matchAll(re)) {
      const id = m[0];
      if (!known.has(id)) problems.push(`${name}: unresolved ${kind} reference "${id}"`);
    }
  };
  check(/\b(?:SPEC|EVAL|RISK)-VA-[A-Z-]*\d{3}\b/g, KNOWN_SPEC_IDS, 'spec');
  check(/\bP-\d{3}\b/g, KNOWN_POLICY_IDS, 'policy');
  check(/\bGR-CARD-\d{3}\b/g, KNOWN_GUARDRAIL_IDS, 'guardrail');
  check(/\bAT-\d{2}\b/g, KNOWN_AT_IDS, 'AT test');
  check(/\bL[1-9]\b/g, KNOWN_LAYER_IDS, 'layer');
  check(/\bS[1-9]\b/g, KNOWN_SCENARIO_IDS, 'scenario');
  check(/\bART-\d\b/g, KNOWN_TIERS, 'risk tier');
  return problems;
}

// ---------------------------------------------------------------------------
// Markdown parsing helpers
// ---------------------------------------------------------------------------

interface DocMeta {
  specId: string;
  title: string;
  fields: [string, string][];
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function parseMeta(md: string, fileName: string): DocMeta {
  const h1 = md.match(/^#\s+(.+)$/m)?.[1] ?? fileName;
  const emDash = h1.indexOf(' — ');
  const title = emDash >= 0 ? h1.slice(emDash + 3).trim() : h1.trim();
  const fields: [string, string][] = [];
  for (const row of md.matchAll(/^\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|$/gm)) {
    const key = (row[1] ?? '').trim();
    const value = (row[2] ?? '').trim();
    if (key === 'Field' || /^-+$/.test(key.replace(/\s/g, '-'))) continue;
    if (['Spec ID', 'Version', 'Owner', 'Status', 'Last updated'].includes(key)) {
      fields.push([key, value]);
    }
  }
  const specId = fields.find(([k]) => k === 'Spec ID')?.[1] ?? fileName.replace(/\.md$/, '');
  return { specId, title, fields };
}

// ---------------------------------------------------------------------------
// Image handling — data URIs for renders that exist, styled fallback boxes
// for any missing diagram render (fix: bash scripts/render-diagrams.sh) (D-D07)
// ---------------------------------------------------------------------------

const MIME: Record<string, string> = {
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

function renderImage(href: string, alt: string): string {
  const abs = resolve(SPECS_DIR, href);
  if (existsSync(abs)) {
    const mime = MIME[extname(abs).toLowerCase()] ?? 'application/octet-stream';
    const b64 = readFileSync(abs).toString('base64');
    return (
      `<figure class="fig">` +
      `<img src="data:${mime};base64,${b64}" alt="${escapeHtml(alt)}" />` +
      `<figcaption>${escapeHtml(alt)}</figcaption></figure>`
    );
  }
  return (
    `<figure class="fig fig-placeholder"><div class="fig-placeholder-box">` +
    `<div class="fig-placeholder-label">${escapeHtml(alt)}</div>` +
    `<div class="fig-placeholder-note">Figure asset missing — run <code>bash scripts/render-diagrams.sh</code>, then rebuild with <code>pnpm build:artifacts</code>.</div>` +
    `</div></figure>`
  );
}

marked.use({
  gfm: true,
  renderer: {
    image(href: string, _title: string | null, text: string): string {
      return renderImage(href, text || 'Figure');
    },
  },
});

// ---------------------------------------------------------------------------
// HTML template
// ---------------------------------------------------------------------------

const PIPELINE_CSS = `
/* Chromium lays out print content from CSS @page margins; the pdf() margin
   options position the header/footer bands. Keep CSS margins larger than the
   header/footer bands so running furniture never overlaps content (D-D03). */
@page { size: Letter; margin: 24mm 16mm 24mm 16mm; }
html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }

.cover {
  height: 8.95in;
  box-sizing: border-box;
  background: linear-gradient(160deg, #0A1628 0%, #0D1B31 55%, #102138 100%);
  border-radius: 14px;
  color: #F1F5F9;
  padding: 44pt 40pt;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  page-break-after: always;
}
.cover-brand {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 15pt;
  font-weight: 700;
  letter-spacing: 0.02em;
}
.cover-brand .brand-va { color: #2DD4BF; }
.cover-brand .brand-platform {
  color: #94A3B8;
  font-weight: 500;
  font-size: 9.5pt;
  margin-left: 8pt;
}
.cover-mid { margin: 30pt 0; }
.cover-id {
  display: inline-block;
  font-family: 'JetBrains Mono', monospace;
  font-size: 10pt;
  color: #2DD4BF;
  border: 1px solid rgba(45, 212, 191, 0.45);
  border-radius: 4px;
  padding: 3pt 8pt;
  margin-bottom: 14pt;
}
.cover-title {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 27pt;
  font-weight: 700;
  line-height: 1.18;
  margin: 0 0 12pt;
  color: #F1F5F9;
  max-width: 6.4in;
}
.cover-tagline {
  font-size: 11pt;
  color: #94A3B8;
}
.cover-tagline .tt { color: #2DD4BF; font-weight: 600; }
.cover-meta {
  width: auto;
  min-width: 4.4in;
  border-collapse: collapse;
  font-size: 9.5pt;
  margin: 0;
  page-break-inside: avoid;
}
.cover-meta td {
  border-bottom: 1px solid #1E3355;
  padding: 5pt 16pt 5pt 0;
  background: transparent !important;
  color: #F1F5F9;
}
.cover-meta td:first-child {
  font-family: 'Space Grotesk', sans-serif;
  font-weight: 600;
  color: #94A3B8;
  width: 1.5in;
}
.cover-foot {
  font-size: 8pt;
  color: #64748B;
  border-top: 1px solid #1E3355;
  padding-top: 10pt;
}

.fig { margin: 12pt 0; text-align: center; page-break-inside: avoid; }
.fig img { max-width: 100%; border: 1px solid var(--pdf-border); border-radius: 8px; }
.fig figcaption {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 8.5pt;
  color: var(--pdf-ink-3);
  margin-top: 4pt;
}
.fig-placeholder-box {
  border: 1.5px dashed var(--pdf-teal);
  border-radius: 10px;
  background: var(--pdf-paper-alt);
  padding: 26pt 20pt;
}
.fig-placeholder-label {
  font-family: 'Space Grotesk', sans-serif;
  font-weight: 600;
  font-size: 10.5pt;
  color: var(--pdf-navy);
  margin-bottom: 5pt;
}
.fig-placeholder-note {
  font-family: 'JetBrains Mono', monospace;
  font-size: 7.5pt;
  color: var(--pdf-teal-deep);
}

/* Keep dense reference tables from splitting badly. */
table { page-break-inside: auto; }
tr { page-break-inside: avoid; }

/* Print cannot scroll: long code lines must wrap, never clip. */
pre {
  white-space: pre-wrap;
  word-break: break-word;
  overflow-x: visible;
}

/* Inline code inside navy table headers must stay readable. */
th code {
  background: rgba(241, 245, 249, 0.14);
  border-color: rgba(241, 245, 249, 0.35);
  color: #F1F5F9;
}
`;

function coverHtml(meta: DocMeta): string {
  const rows = meta.fields
    .map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td>${escapeHtml(v)}</td></tr>`)
    .join('');
  return `<section class="cover">
  <div class="cover-brand">Virtual <span class="brand-va">Assistant</span><span class="brand-platform">on Agentic Platform</span></div>
  <div class="cover-mid">
    <div class="cover-id">${escapeHtml(meta.specId)}</div>
    <h1 class="cover-title">${escapeHtml(meta.title)}</h1>
    <div class="cover-tagline"><span class="tt">Trust is the Product.</span> Visible governance for an agentic benefits concierge.</div>
  </div>
  <div>
    <table class="cover-meta">${rows}</table>
  </div>
  <div class="cover-foot">${escapeHtml(DISCLAIMER)}</div>
</section>`;
}

function docHtml(meta: DocMeta, bodyHtml: string, fontFaces: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(meta.specId)} — ${escapeHtml(meta.title)}</title>
<style>
${fontFaces}
${BASE_CSS}
${PIPELINE_CSS}
</style>
</head>
<body>
${coverHtml(meta)}
<main class="doc">
${bodyHtml}
</main>
</body>
</html>`;
}

function headerTemplate(meta: DocMeta): string {
  return `<div style="width:100%; font-family:Helvetica, Arial, sans-serif; font-size:7px; color:#64748b; padding:0 16mm; display:flex; justify-content:space-between; align-items:baseline;">
  <span style="font-weight:700; color:#0a1628; letter-spacing:0.03em;">${escapeHtml(meta.specId)}</span>
  <span>${escapeHtml(meta.title)}</span>
</div>`;
}

function footerTemplate(): string {
  return `<div style="width:100%; font-family:Helvetica, Arial, sans-serif; font-size:6.3px; color:#64748b; padding:0 16mm; display:flex; justify-content:space-between; align-items:baseline; gap:12px;">
  <span style="flex:1;">${escapeHtml(DISCLAIMER)}</span>
  <span style="white-space:nowrap;">Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
</div>`;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const files = readdirSync(SPECS_DIR)
    .filter((f) => f.endsWith('.md'))
    .sort((a, b) => {
      const ia = DOC_ORDER.indexOf(a.replace(/\.md$/, ''));
      const ib = DOC_ORDER.indexOf(b.replace(/\.md$/, ''));
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
    });
  if (files.length === 0) {
    console.error('[pdfs] no spec markdown sources found in specs/.');
    process.exit(1);
  }

  const allProblems: string[] = [];
  const docs = files.map((file) => {
    const md = readFileSync(join(SPECS_DIR, file), 'utf8');
    allProblems.push(...validateCrossRefs(file, md));
    return { file, md, meta: parseMeta(md, file) };
  });
  if (allProblems.length > 0) {
    for (const p of allProblems) console.error(`[pdfs] cross-ref error: ${p}`);
    process.exit(1);
  }
  console.log(`[pdfs] cross-references validated across ${files.length} spec(s): 0 unresolved.`);

  const fontFaces = buildFontFaces();
  mkdirSync(OUT_DIR, { recursive: true });

  const browser = await puppeteer.launch({ headless: true });
  try {
    for (const { file, md, meta } of docs) {
      const bodyHtml = await marked.parse(md);
      const html = docHtml(meta, bodyHtml, fontFaces);
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'load' });
      await page.evaluateHandle('document.fonts.ready');
      const outPath = join(OUT_DIR, `${meta.specId}.pdf`);
      await page.pdf({
        path: outPath,
        format: 'letter',
        printBackground: true,
        displayHeaderFooter: true,
        headerTemplate: headerTemplate(meta),
        footerTemplate: footerTemplate(),
        margin: { top: '16mm', bottom: '16mm', left: '16mm', right: '16mm' },
      });
      await page.close();
      console.log(`[pdfs] ${file} → docs/pdf/${meta.specId}.pdf`);
    }
  } finally {
    await browser.close();
  }
  console.log(`[pdfs] done: ${docs.length} PDF(s) written to docs/pdf.`);
}

main().catch((err) => {
  console.error('[pdfs] build failed:', err);
  process.exit(1);
});
