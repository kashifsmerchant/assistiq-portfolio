/**
 * QA aid: renders deck/dist/preview.html (written by build-deck.ts) to one PNG
 * per slide under deck/dist/preview/ so slide layout can be reviewed visually
 * without PowerPoint. Uses the repo-root puppeteer devDependency (pre-installed
 * in Phase 0 — no lane installs). Not part of the deck build itself.
 */
import puppeteer from 'puppeteer';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const distDir = join(here, '..', 'dist');
const htmlPath = join(distDir, 'preview.html');
const shotsDir = join(distDir, 'preview');

if (!existsSync(htmlPath)) {
  console.error('[deck] deck/dist/preview.html missing — run the build first (pnpm --filter @virtual-assistant/deck build)');
  process.exit(1);
}
mkdirSync(shotsDir, { recursive: true });

const browser = await puppeteer.launch({ headless: true });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900, deviceScaleFactor: 1.25 });
  await page.goto(`file://${htmlPath}`, { waitUntil: 'networkidle0' });
  const count = await page.$$eval('.slide', (els) => els.length);
  for (let i = 1; i <= count; i++) {
    const el = await page.$(`#slide-${i}`);
    if (!el) continue;
    const file = join(shotsDir, `slide-${String(i).padStart(2, '0')}.png`);
    await el.screenshot({ path: file });
  }
  console.log(`[deck] rendered ${count} preview PNGs to deck/dist/preview/`);
} finally {
  await browser.close();
}
