/**
 * PHASE-0 BOOTSTRAP. Agent D replaces/extends this into the full styled
 * pipeline per D5: specs/*.md → marked → HTML with token stylesheet
 * (packages/design-tokens/pdf/base.css) + cover page + running header/footer
 * with the disclaimer on every page → Puppeteer print → docs/pdf/*.pdf.
 */
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const specs = readdirSync(join(root, 'specs')).filter((f) => f.endsWith('.md'));

console.log(`[pdfs] bootstrap: found ${specs.length} spec markdown source(s).`);
console.log('[pdfs] full HTML→PDF pipeline lands with Agent D (docs lane).');
