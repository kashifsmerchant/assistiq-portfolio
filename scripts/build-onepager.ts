/**
 * Virtual Assistant journey one-pager (Agent F, deliverable D4).
 *
 * Composes docs/visuals/journey-onepager.pdf — a single letter-LANDSCAPE page:
 *   - title band ("Member journey — before & after Virtual Assistant")
 *   - the before/after journey-map PNG captured from /visuals/* by
 *     scripts/screenshots.ts (falls back to a clearly-styled fallback box
 *     if the capture is missing — fix: pnpm tsx scripts/screenshots.ts)
 *   - an emotion-curve annotation (captured PNG when present, else a
 *     token-styled inline SVG so the strip is never empty)
 *   - the four canonical "real moments" stat cards (docs/DOMAIN.md §1)
 *   - the verbatim DISCLAIMER in the footer.
 *
 * Same pipeline conventions as scripts/build-pdfs.ts: token styling from
 * @virtual-assistant/design-tokens, base64 @fontsource fonts, Puppeteer print.
 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer';
// Root scripts are not a workspace package, so the workspace aliases do not
// resolve here; import the frozen sources directly (same as build-pdfs.ts).
import { DISCLAIMER, SUPPORT_LINE, TAGLINE } from '../packages/contracts/src/meta';
import { color, font, semantic } from '../packages/design-tokens/src/tokens';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const VISUALS_DIR = join(ROOT, 'docs', 'visuals');
const OUT_PDF = join(VISUALS_DIR, 'journey-onepager.pdf');

// ---------------------------------------------------------------------------
// Fonts — base64 @font-face from @fontsource (hoisted under apps/web)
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
      if (!existsSync(file)) continue;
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
// Assets — captured PNGs with graceful fallbacks (fix: re-run screenshots)
// ---------------------------------------------------------------------------

function pngDataUri(absPath: string): string | null {
  if (!existsSync(absPath)) return null;
  return `data:image/png;base64,${readFileSync(absPath).toString('base64')}`;
}

/** First existing candidate under docs/visuals. */
function findVisual(candidates: string[]): { name: string; uri: string } | null {
  for (const name of candidates) {
    const uri = pngDataUri(join(VISUALS_DIR, `${name}.png`));
    if (uri) return { name, uri };
  }
  return null;
}

const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function placeholderBox(label: string): string {
  return `<div class="placeholder">
    <div class="placeholder-label">${esc(label)}</div>
    <div class="placeholder-note">Capture missing — run <code>pnpm tsx scripts/screenshots.ts</code>, then rebuild this one-pager.</div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Emotion-curve annotation — inline SVG fallback drawn from tokens
// ---------------------------------------------------------------------------

function emotionCurveSvg(): string {
  return `<svg viewBox="0 0 560 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Emotion curve before and after">
    <line x1="8" y1="100" x2="552" y2="100" stroke="${color.navy[600]}" stroke-width="1"/>
    <path d="M 12 40 C 90 55, 150 70, 210 84 S 330 102, 400 104" fill="none" stroke="${semantic.deny}" stroke-width="2.5" stroke-dasharray="5 4"/>
    <path d="M 12 78 C 60 40, 120 24, 210 20 S 420 16, 548 14" fill="none" stroke="${semantic.allow}" stroke-width="2.5"/>
    <circle cx="400" cy="104" r="3.5" fill="${semantic.deny}"/>
    <circle cx="548" cy="14" r="3.5" fill="${semantic.allow}"/>
    <text x="416" y="98" font-family="Inter, sans-serif" font-size="10" fill="${semantic.deny}">before: week 8 — panic</text>
    <text x="330" y="32" font-family="Inter, sans-serif" font-size="10" fill="${semantic.allow}">after: minutes — confirmed &amp; done</text>
    <text x="12" y="116" font-family="JetBrains Mono, monospace" font-size="8.5" fill="${color.text.muted}">week 2 · searches portal</text>
    <text x="180" y="116" font-family="JetBrains Mono, monospace" font-size="8.5" fill="${color.text.muted}">week 4 · ping-ponged</text>
    <text x="340" y="116" font-family="JetBrains Mono, monospace" font-size="8.5" fill="${color.text.muted}">week 6 · wrong PDFs</text>
    <text x="482" y="116" font-family="JetBrains Mono, monospace" font-size="8.5" fill="${color.text.muted}">week 8 · panic</text>
  </svg>`;
}

// ---------------------------------------------------------------------------
// The four canonical "real moments" (docs/DOMAIN.md §1 — before → after)
// ---------------------------------------------------------------------------

const REAL_MOMENTS = [
  { title: 'Claim denied', before: 'days', after: '90 sec', note: 'explains reason, requests doc, submits appeal' },
  { title: 'Receipt filing', before: '14 fields', after: '2 taps', note: 'photo, auto-extract, confirm 2 fields' },
  { title: 'Lost card', before: '7 days', after: '5 min', note: 'freeze, replace, Apple Pay, active in minutes' },
  { title: 'Eligibility', before: 'confusion', after: 'confidence', note: 'instant grounded answer + "here’s $412 you haven’t used"' },
];

// ---------------------------------------------------------------------------
// Page template
// ---------------------------------------------------------------------------

function buildHtml(): string {
  // Journey map: prefer a single combined map; else stack before + after.
  const combined = findVisual(['journey-onepager-map', 'journey-before-after', 'journey-map', 'journey']);
  const before = findVisual(['journey-before']);
  const after = findVisual(['journey-after']);

  let journeyHtml: string;
  if (combined) {
    journeyHtml = `<img class="journey-img" src="${combined.uri}" alt="Before/after member journey map"/>`;
  } else if (before && after) {
    journeyHtml = `<div class="journey-pair">
      <img class="journey-img" src="${before.uri}" alt="Journey before Virtual Assistant"/>
      <img class="journey-img" src="${after.uri}" alt="Journey after Virtual Assistant"/>
    </div>`;
  } else {
    journeyHtml = placeholderBox('Before/after journey map (docs/visuals/journey-map.png)');
  }

  const emotion = findVisual(['emotion-curve']);
  const emotionHtml = emotion
    ? `<img class="emotion-img" src="${emotion.uri}" alt="Emotion curve"/>`
    : emotionCurveSvg();

  const statCards = REAL_MOMENTS.map(
    (m) => `<div class="stat">
      <div class="stat-title">${esc(m.title)}</div>
      <div class="stat-swap"><span class="stat-before">${esc(m.before)}</span><span class="stat-arrow">→</span><span class="stat-after">${esc(m.after)}</span></div>
      <div class="stat-note">${esc(m.note)}</div>
    </div>`,
  ).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>Virtual Assistant — Member journey one-pager</title>
<style>
${buildFontFaces()}
@page { size: 11in 8.5in; margin: 0; }
html, body {
  margin: 0; padding: 0;
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
  width: 11in; height: 8.5in;
  background: ${color.navy[900]};
  color: ${color.text.primary};
  font-family: ${font.body};
}
.page {
  box-sizing: border-box;
  width: 11in; height: 8.5in;
  padding: 0.42in 0.5in 0.34in;
  display: flex; flex-direction: column; gap: 0.16in;
}
.head { display: flex; justify-content: space-between; align-items: baseline; }
.brand { font-family: ${font.heading}; font-weight: 700; font-size: 15pt; }
.brand .va { color: ${color.teal[400]}; }
.brand .platform { color: ${color.text.secondary}; font-weight: 500; font-size: 9pt; margin-left: 8pt; }
h1 { font-family: ${font.heading}; font-size: 21pt; margin: 0; line-height: 1.15; }
.tagline { color: ${color.text.secondary}; font-size: 9.5pt; margin-top: 2pt; }
.tagline strong { color: ${color.teal[400]}; font-weight: 600; }
.main { flex: 1; display: flex; gap: 0.22in; min-height: 0; }
.left { flex: 1.65; display: flex; flex-direction: column; gap: 0.12in; min-width: 0; }
.panel {
  background: ${color.navy[800]}; border: 1px solid ${color.navy[600]};
  border-radius: 10px; padding: 10pt 12pt;
}
.panel-label {
  font-family: ${font.mono}; font-size: 7.5pt; letter-spacing: 0.08em;
  text-transform: uppercase; color: ${color.text.muted}; margin-bottom: 6pt;
}
.journey-panel { flex: 1; display: flex; flex-direction: column; min-height: 0; }
.journey-img { max-width: 100%; max-height: 4.15in; object-fit: contain; border-radius: 6px; align-self: center; margin: auto 0; }
.journey-pair { display: flex; gap: 8pt; }
.journey-pair .journey-img { max-height: 3.35in; flex: 1; min-width: 0; }
.emotion-panel svg, .emotion-img { width: 100%; height: auto; display: block; }
.right { flex: 1; display: flex; flex-direction: column; gap: 0.12in; }
.stat {
  background: ${color.navy[800]}; border: 1px solid ${color.navy[600]};
  border-left: 3px solid ${color.teal[500]}; border-radius: 10px;
  padding: 9pt 12pt; flex: 1; display: flex; flex-direction: column; justify-content: center;
}
.stat-title { font-family: ${font.heading}; font-weight: 600; font-size: 11pt; }
.stat-swap { display: flex; align-items: baseline; gap: 7pt; margin: 3pt 0 2pt; }
.stat-before { color: ${semantic.deny}; font-family: ${font.mono}; font-size: 11.5pt; text-decoration: line-through; text-decoration-thickness: 1.5px; }
.stat-arrow { color: ${color.text.muted}; font-size: 11pt; }
.stat-after { color: ${semantic.allow}; font-family: ${font.heading}; font-weight: 700; font-size: 15pt; }
.stat-note { color: ${color.text.secondary}; font-size: 8.5pt; }
.placeholder {
  flex: 1; border: 1.5px dashed ${color.teal[500]}; border-radius: 10px;
  background: ${color.navy[850]}; display: flex; flex-direction: column;
  align-items: center; justify-content: center; gap: 6pt; padding: 20pt; text-align: center;
}
.placeholder-label { font-family: ${font.heading}; font-weight: 600; font-size: 10.5pt; }
.placeholder-note { font-family: ${font.mono}; font-size: 7.5pt; color: ${color.teal[400]}; }
.foot {
  border-top: 1px solid ${color.navy[600]}; padding-top: 6pt;
  display: flex; justify-content: space-between; gap: 18pt;
  color: ${color.text.muted}; font-size: 7pt;
}
.foot .support { white-space: nowrap; font-family: ${font.mono}; }
</style>
</head>
<body>
<div class="page">
  <div class="head">
    <div>
      <h1>Member journey — before &amp; after Virtual Assistant</h1>
      <div class="tagline"><strong>Trust is the Product.</strong> ${esc(TAGLINE)}</div>
    </div>
    <div class="brand">Virtual <span class="va">Assistant</span><span class="platform">on Agentic Platform</span></div>
  </div>
  <div class="main">
    <div class="left">
      <div class="panel journey-panel">
        <div class="panel-label">Journey map — 8-week failure timeline vs guided minutes</div>
        ${journeyHtml}
      </div>
      <div class="panel emotion-panel">
        <div class="panel-label">Emotion curve — the same life event, two experiences</div>
        ${emotionHtml}
      </div>
    </div>
    <div class="right">
      ${statCards}
    </div>
  </div>
  <div class="foot">
    <span>${esc(DISCLAIMER)}</span>
    <span class="support">Support: ${SUPPORT_LINE}</span>
  </div>
</div>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  mkdirSync(VISUALS_DIR, { recursive: true });
  const html = buildHtml();
  const browser = await puppeteer.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluateHandle('document.fonts.ready');
    await page.pdf({
      path: OUT_PDF,
      width: '11in',
      height: '8.5in',
      printBackground: true,
      pageRanges: '1', // hard single-page guarantee
      margin: { top: '0', bottom: '0', left: '0', right: '0' },
    });
  } finally {
    await browser.close();
  }
  console.log(`[onepager] wrote docs/visuals/journey-onepager.pdf`);
}

main().catch((err) => {
  console.error('[onepager] build failed:', err);
  process.exit(1);
});
