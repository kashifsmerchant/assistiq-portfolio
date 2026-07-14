/**
 * PHASE-0 BOOTSTRAP. Agent E replaces this with the full ~20-slide build per
 * D6 (docs/PLAN.md): 16:9 master with footer + page numbers + disclaimer,
 * design-token palette, tagged screenshot placeholders that Phase 2 swaps
 * for real captures from docs/screenshots/.
 */
import PptxGenJS from 'pptxgenjs';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DISCLAIMER, PRODUCT_NAME } from '@assistiq/contracts';
import { pptxPalette, fontNames } from '@assistiq/design-tokens';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, '..', 'dist');
mkdirSync(outDir, { recursive: true });

const pptx = new PptxGenJS();
pptx.defineLayout({ name: 'WIDE', width: 13.333, height: 7.5 });
pptx.layout = 'WIDE';

const slide = pptx.addSlide();
slide.background = { color: pptxPalette.bg };
slide.addText(`${PRODUCT_NAME}: An Agentic Benefits Concierge`, {
  x: 0.8,
  y: 2.8,
  w: 11.7,
  h: 1.2,
  fontFace: fontNames.heading,
  fontSize: 40,
  color: pptxPalette.text,
  bold: true,
});
slide.addText('Bootstrap deck — full build lands with Agent E (deck lane).', {
  x: 0.8,
  y: 4.1,
  w: 11.7,
  h: 0.5,
  fontFace: fontNames.body,
  fontSize: 16,
  color: pptxPalette.textSecondary,
});
slide.addText(DISCLAIMER, {
  x: 0.8,
  y: 7.0,
  w: 11.7,
  h: 0.35,
  fontFace: fontNames.body,
  fontSize: 9,
  color: pptxPalette.textMuted,
});

await pptx.writeFile({ fileName: join(outDir, 'AssistIQ-Portfolio-Review.pptx') });
console.log('[deck] bootstrap deck written to deck/dist/AssistIQ-Portfolio-Review.pptx');
