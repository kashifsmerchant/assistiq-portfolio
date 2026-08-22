/**
 * Virtual Assistant screenshot capture set (Agent F).
 *
 * Drives the running web app (default http://localhost:3000, override with
 * --base-url) with Playwright and captures:
 *   docs/screenshots/{hero,trace-allow,trace-deny,killswitch-deny,
 *                     governance-console,eval-dashboard,checklist-card}.png
 *     — 1600×1000 viewport at deviceScaleFactor 2, driving the real UI
 *       (scenario picker → suggestion chips → confirmation gates; kill switch
 *       toggled via /governance and restored afterwards),
 *   docs/screenshots/mockup-*.png — every /mockups/* route at 3×,
 *   docs/visuals/*.png            — every /visuals/* route at 3×,
 * and writes docs/screenshots/manifest.json mapping the deck's tags to files.
 *
 * Idempotent and tolerant by design (Agent B's routes land in parallel):
 *   - a route that does not exist → SKIPPED (a later re-run picks it up)
 *   - a route that exists but cannot be driven/captured → FAILED (warn)
 *   - exit code is non-zero only when more than half of the ATTEMPTED
 *     captures fail.
 *
 * Selector strategy: data-testid first, text/role fallbacks second.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCREENSHOTS_DIR = join(ROOT, 'docs', 'screenshots');
const VISUALS_DIR = join(ROOT, 'docs', 'visuals');

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function argValue(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx >= 0) return process.argv[idx + 1];
  const eq = process.argv.find((a) => a.startsWith(`${flag}=`));
  return eq ? eq.slice(flag.length + 1) : undefined;
}

const BASE_URL = (argValue('--base-url') ?? 'http://localhost:3000').replace(/\/$/, '');
const ONLY = argValue('--only')?.split(',').map((s) => s.trim());

// ---------------------------------------------------------------------------
// Capture bookkeeping
// ---------------------------------------------------------------------------

type CaptureStatus = 'captured' | 'skipped' | 'failed';

interface CaptureRecord {
  tag: string;
  file: string | null;
  status: CaptureStatus;
  note?: string;
}

const records: CaptureRecord[] = [];

function record(tag: string, status: CaptureStatus, file: string | null, note?: string): void {
  records.push({ tag, file, status, ...(note ? { note } : {}) });
  const suffix = note ? ` — ${note}` : '';
  if (status === 'captured') console.log(`[shots] OK      ${tag} → ${file}${suffix}`);
  else if (status === 'skipped') console.warn(`[shots] SKIP    ${tag}${suffix}`);
  else console.warn(`[shots] FAIL    ${tag}${suffix}`);
}

const rel = (abs: string): string => relative(ROOT, abs).split('\\').join('/');

// ---------------------------------------------------------------------------
// Navigation + driving helpers (resilient: data-testid first, text fallback)
// ---------------------------------------------------------------------------

const SETTLE_MS = 700;

async function settle(page: Page): Promise<void> {
  await page.waitForLoadState('networkidle').catch(() => undefined);
  await page.waitForTimeout(SETTLE_MS);
}

async function freezeMotion(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' }).catch(() => undefined);
  await page
    .addStyleTag({ content: '*, *::before, *::after { animation: none !important; transition: none !important; }' })
    .catch(() => undefined);
}

/** Next.js 404 detector — dev overlay-safe. */
async function isNotFound(page: Page): Promise<boolean> {
  const title = await page.title().catch(() => '');
  if (/404/.test(title)) return true;
  const marker = page.locator('text=/This page could not be found/i');
  return (await marker.count().catch(() => 0)) > 0;
}

/** Try candidate paths in order; return the first that loads and is not a 404. */
async function gotoFirst(page: Page, paths: string[]): Promise<string | null> {
  for (const path of paths) {
    try {
      const res = await page.goto(`${BASE_URL}${path}`, { waitUntil: 'domcontentloaded', timeout: 12_000 });
      if (res && res.status() >= 400) continue;
      if (await isNotFound(page)) continue;
      await freezeMotion(page);
      await settle(page);
      return path;
    } catch {
      /* try next candidate */
    }
  }
  return null;
}

/** Click the first selector that exists; returns true when something was clicked. */
async function clickFirst(page: Page, selectors: string[], timeout = 2_500): Promise<boolean> {
  for (const sel of selectors) {
    try {
      const loc = page.locator(sel).first();
      await loc.waitFor({ state: 'visible', timeout });
      await loc.click({ timeout });
      return true;
    } catch {
      /* try next */
    }
  }
  return false;
}

const scenarioRoutes = (id: string): string[] => [
  `/demo/${id}`,
  `/demo/${id.toLowerCase()}`,
  `/demo?scenario=${id}`,
  `/scenarios/${id}`,
  `/scenarios/${id.toLowerCase()}`,
  `/?scenario=${id}`,
];

/** Open a scenario, preferring a dedicated route, else the picker on /demo or /. */
async function openScenario(page: Page, id: string): Promise<boolean> {
  const direct = await gotoFirst(page, scenarioRoutes(id));
  if (direct) return true;
  const home = await gotoFirst(page, ['/demo', '/']);
  if (!home) return false;
  const picked = await clickFirst(page, [
    `[data-testid="scenario-${id}"]`,
    `[data-testid="scenario-card-${id}"]`,
    `[data-testid*="${id}"]`,
    `a[href*="${id}"]`,
    `text=/\\b${id}\\b/`,
  ]);
  if (!picked) return false;
  await settle(page);
  return true;
}

/**
 * Play a scenario forward by tapping scripted suggestion chips and answering
 * confirmation gates, up to `maxSteps` interactions.
 */
async function driveScenario(page: Page, maxSteps: number): Promise<number> {
  let steps = 0;
  for (; steps < maxSteps; steps += 1) {
    const advanced = await clickFirst(
      page,
      [
        '[data-testid="suggestion-chip"]',
        '[data-testid^="suggestion"]',
        '[data-testid="confirm-action"]',
        '[data-testid="chip"]',
        'button:has-text("Confirm")',
        'button:has-text("Yes, report it")',
        'button:has-text("Continue")',
      ],
      2_000,
    );
    if (!advanced) break;
    await settle(page);
  }
  return steps;
}

async function screenshotPage(page: Page, outFile: string): Promise<void> {
  mkdirSync(dirname(outFile), { recursive: true });
  await page.screenshot({ path: outFile, fullPage: false });
}

/** Screenshot a specific element when present; fall back to the viewport. */
async function screenshotElementOrPage(page: Page, selectors: string[], outFile: string): Promise<'element' | 'page'> {
  mkdirSync(dirname(outFile), { recursive: true });
  for (const sel of selectors) {
    try {
      const loc = page.locator(sel).first();
      await loc.waitFor({ state: 'visible', timeout: 2_500 });
      await loc.screenshot({ path: outFile });
      return 'element';
    } catch {
      /* try next */
    }
  }
  await page.screenshot({ path: outFile, fullPage: false });
  return 'page';
}

// ---------------------------------------------------------------------------
// Kill-switch helpers (toggle on /governance, always restore afterwards)
// ---------------------------------------------------------------------------

/**
 * The kill switch is deliberately guarded in the UI: arm → explicit confirm.
 * Arming is therefore two clicks; disarming is one.
 */
async function setKillSwitch(page: Page, on: boolean): Promise<boolean> {
  const route = await gotoFirst(page, ['/governance?tab=kill-switch', '/governance']);
  if (!route) return false;
  // Belt-and-braces: activate the tab in case the deep link was ignored.
  await clickFirst(page, ['[data-testid="governance-tab-kill-switch"]'], 1_500);
  await settle(page);
  if (on) {
    const armed = await clickFirst(page, [
      '[data-testid="kill-switch-arm"]',
      'button:has-text("Arm kill switch")',
    ]);
    if (!armed) return false;
    await settle(page);
    const confirmed = await clickFirst(page, [
      '[data-testid="kill-switch-confirm"]',
      'button:has-text("Yes — arm P-007")',
      'button:has-text("Yes")',
    ]);
    await settle(page);
    return confirmed;
  }
  const disarmed = await clickFirst(page, [
    '[data-testid="kill-switch-disarm"]',
    'button:has-text("Disarm")',
  ]);
  await settle(page);
  return disarmed;
}

// ---------------------------------------------------------------------------
// Route discovery for /mockups/* and /visuals/*
// ---------------------------------------------------------------------------

async function discoverChildRoutes(page: Page, indexPath: string, fallbacks: string[]): Promise<string[]> {
  const found = new Set<string>();
  const index = await gotoFirst(page, [indexPath]);
  if (index) {
    const hrefs = await page
      .$$eval(`a[href^="${indexPath}/"]`, (as) => as.map((a) => a.getAttribute('href') ?? ''))
      .catch(() => [] as string[]);
    for (const href of hrefs) {
      const clean = href.split(/[?#]/)[0] ?? '';
      if (clean.startsWith(`${indexPath}/`) && clean !== `${indexPath}/`) found.add(clean);
    }
  }
  if (found.size === 0) for (const f of fallbacks) found.add(`${indexPath}/${f}`);
  return [...found].sort();
}

// ---------------------------------------------------------------------------
// The capture set
// ---------------------------------------------------------------------------

interface CaptureDef {
  tag: string;
  outFile: string;
  run: (page: Page) => Promise<{ status: CaptureStatus; note?: string }>;
}

const shot = (name: string): string => join(SCREENSHOTS_DIR, `${name}.png`);

function buildCaptures(): CaptureDef[] {
  return [
    {
      tag: 'hero',
      outFile: shot('hero'),
      run: async (page) => {
        const route = await gotoFirst(page, ['/']);
        if (!route) return { status: 'skipped', note: 'home route unreachable' };
        await screenshotPage(page, shot('hero'));
        return { status: 'captured' };
      },
    },
    {
      tag: 'trace-allow',
      outFile: shot('trace-allow'),
      run: async (page) => {
        if (!(await openScenario(page, 'S2'))) return { status: 'skipped', note: 'S2 route/picker not available yet' };
        await driveScenario(page, 10);
        const kind = await screenshotElementOrPage(
          page,
          ['[data-testid="trace-panel"]', '[data-testid="governance-xray"]', '[data-testid*="trace"]'],
          shot('trace-allow'),
        );
        return { status: 'captured', note: `S2 played, ${kind} capture` };
      },
    },
    {
      tag: 'trace-deny',
      outFile: shot('trace-deny'),
      run: async (page) => {
        if (!(await openScenario(page, 'S3'))) return { status: 'skipped', note: 'S3 route/picker not available yet' };
        await driveScenario(page, 12);
        const kind = await screenshotElementOrPage(
          page,
          ['[data-testid="trace-panel"]', '[data-testid="governance-xray"]', '[data-testid*="trace"]'],
          shot('trace-deny'),
        );
        return { status: 'captured', note: `S3 gauntlet played, ${kind} capture` };
      },
    },
    {
      tag: 'killswitch-deny',
      outFile: shot('killswitch-deny'),
      run: async (page) => {
        const armed = await setKillSwitch(page, true);
        if (!armed) return { status: 'skipped', note: 'governance kill switch not available yet' };
        try {
          if (!(await openScenario(page, 'S2'))) {
            return { status: 'failed', note: 'kill switch armed but S2 not reachable' };
          }
          await driveScenario(page, 10);
          await screenshotPage(page, shot('killswitch-deny'));
          return { status: 'captured', note: 'P-007 DENY under kill switch' };
        } finally {
          // Idempotency: never leave the kill switch armed.
          const restored = await setKillSwitch(page, false);
          if (!restored) console.warn('[shots] WARNING: could not disarm the kill switch — check /governance.');
        }
      },
    },
    {
      tag: 'governance-console',
      outFile: shot('governance-console'),
      run: async (page) => {
        const route = await gotoFirst(page, ['/governance', '/console', '/governance-console']);
        if (!route) return { status: 'skipped', note: 'governance route not available yet' };
        await screenshotPage(page, shot('governance-console'));
        return { status: 'captured', note: route };
      },
    },
    {
      tag: 'eval-dashboard',
      outFile: shot('eval-dashboard'),
      run: async (page) => {
        const route = await gotoFirst(page, ['/evals', '/eval', '/evaluation']);
        if (!route) return { status: 'skipped', note: 'evals route not available yet' };
        await screenshotPage(page, shot('eval-dashboard'));
        return { status: 'captured', note: route };
      },
    },
    {
      tag: 'checklist-card',
      outFile: shot('checklist-card'),
      run: async (page) => {
        if (!(await openScenario(page, 'S1'))) return { status: 'skipped', note: 'S1 route/picker not available yet' };
        await driveScenario(page, 4);
        const kind = await screenshotElementOrPage(
          page,
          ['[data-testid="checklist-card"]', '[data-testid="life-event-checklist"]', '[data-testid*="checklist"]'],
          shot('checklist-card'),
        );
        return { status: 'captured', note: `S1 played, ${kind} capture` };
      },
    },
  ];
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function newPage(browser: Browser, width: number, height: number, dsf: number): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dsf });
  const page = await context.newPage();
  return { context, page };
}

async function main(): Promise<void> {
  mkdirSync(SCREENSHOTS_DIR, { recursive: true });
  mkdirSync(VISUALS_DIR, { recursive: true });
  console.log(`[shots] base URL: ${BASE_URL}${ONLY ? ` · only: ${ONLY.join(', ')}` : ''}`);

  const browser = await chromium.launch({ headless: true });
  try {
    // Reachability probe — if the dev server is down, everything is a skip.
    const probe = await newPage(browser, 1600, 1000, 1);
    let serverUp = true;
    try {
      const res = await probe.page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 10_000 });
      serverUp = !!res;
    } catch {
      serverUp = false;
    }
    await probe.context.close();
    if (!serverUp) {
      console.error(`[shots] dev server unreachable at ${BASE_URL} — start it (pnpm dev) or pass --base-url.`);
      for (const def of buildCaptures()) record(def.tag, 'skipped', null, 'server unreachable');
      writeManifest();
      process.exitCode = 1;
      return;
    }

    // 1) Core UI captures — 1600×1000 @2x.
    for (const def of buildCaptures()) {
      if (ONLY && !ONLY.includes(def.tag)) continue;
      const { context, page } = await newPage(browser, 1600, 1000, 2);
      try {
        const result = await def.run(page);
        record(def.tag, result.status, result.status === 'captured' ? rel(def.outFile) : null, result.note);
      } catch (err) {
        record(def.tag, 'failed', null, err instanceof Error ? err.message : String(err));
      } finally {
        await context.close();
      }
    }

    // 2) /mockups/* — phone frames @3x.
    if (!ONLY || ONLY.some((t) => t.startsWith('mockup'))) {
      const { context, page } = await newPage(browser, 480, 1000, 3);
      try {
        const routes = await discoverChildRoutes(page, '/mockups', [
          'proactive-greeting',
          'life-event-checklist',
          'confirmation-gate',
          'card-replaced',
          'grounded-answer',
          'escalation',
        ]);
        for (const route of routes) {
          const name = route.split('/').pop() ?? 'mockup';
          const tag = `mockup-${name}`;
          if (ONLY && !ONLY.includes(tag)) continue;
          const out = shot(tag);
          const loaded = await gotoFirst(page, [route]);
          if (!loaded) {
            record(tag, 'skipped', null, `${route} not available yet`);
            continue;
          }
          try {
            await screenshotElementOrPage(page, ['[data-testid="phone-frame"]', '[data-testid*="mockup"]'], out);
            record(tag, 'captured', rel(out));
          } catch (err) {
            record(tag, 'failed', null, err instanceof Error ? err.message : String(err));
          }
        }
      } finally {
        await context.close();
      }
    }

    // 3) /visuals/* — journey maps & stat cards @3x into docs/visuals/.
    if (!ONLY || ONLY.some((t) => t.startsWith('visual'))) {
      const { context, page } = await newPage(browser, 1440, 900, 3);
      try {
        const routes = await discoverChildRoutes(page, '/visuals', [
          'journey-map',
          'journey-s2',
          'journey-s4',
          'stat-card',
          'stat-claim',
          'stat-eligibility',
          'stat-receipt',
        ]);
        for (const route of routes) {
          const name = route.split('/').pop() ?? 'visual';
          const tag = `visual-${name}`;
          const out = join(VISUALS_DIR, `${name}.png`);
          const loaded = await gotoFirst(page, [route]);
          if (!loaded) {
            record(tag, 'skipped', null, `${route} not available yet`);
            continue;
          }
          try {
            mkdirSync(dirname(out), { recursive: true });
            await page.screenshot({ path: out, fullPage: true });
            record(tag, 'captured', rel(out));
          } catch (err) {
            record(tag, 'failed', null, err instanceof Error ? err.message : String(err));
          }
        }
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }

  writeManifest();

  const attempted = records.filter((r) => r.status !== 'skipped');
  const failed = records.filter((r) => r.status === 'failed');
  const captured = records.filter((r) => r.status === 'captured');
  const skipped = records.filter((r) => r.status === 'skipped');
  console.log(`\n[shots] done: ${captured.length} captured · ${skipped.length} skipped (routes pending) · ${failed.length} failed`);
  if (attempted.length > 0 && failed.length > attempted.length / 2) {
    console.error('[shots] more than half of the attempted captures failed — exiting non-zero.');
    process.exitCode = 1;
  }
}

/** Deck tags → produced files. Skipped/failed tags map to null so the deck build can detect gaps. */
const DECK_TAGS = [
  'hero',
  'trace-allow',
  'trace-deny',
  'killswitch-deny',
  'governance-console',
  'eval-dashboard',
  'checklist-card',
  'mockup-proactive',
  'mockup-confirmation',
];

/** Deck tags whose captures live under longer route-derived names. */
const TAG_ALIASES: Record<string, string> = {
  'mockup-proactive': 'mockup-proactive-greeting',
  'mockup-confirmation': 'mockup-confirmation-gate',
};

function writeManifest(): void {
  const byTag = new Map(records.map((r) => [r.tag, r] as const));
  const resolve = (tag: string) => byTag.get(tag)?.file ?? byTag.get(TAG_ALIASES[tag] ?? '')?.file ?? null;
  const manifest = {
    generatedAt: new Date().toISOString(),
    baseUrl: BASE_URL,
    tags: Object.fromEntries(DECK_TAGS.map((tag) => [tag, resolve(tag)])),
    visuals: Object.fromEntries(
      records
        .filter((r) => r.tag.startsWith('visual-') && r.file)
        .map((r) => [r.tag.replace(/^visual-/, ''), r.file]),
    ),
    captures: records,
  };
  mkdirSync(SCREENSHOTS_DIR, { recursive: true });
  writeFileSync(join(SCREENSHOTS_DIR, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`[shots] manifest → ${rel(join(SCREENSHOTS_DIR, 'manifest.json'))}`);
}

main().catch((err) => {
  console.error('[shots] capture run crashed:', err);
  process.exit(1);
});
