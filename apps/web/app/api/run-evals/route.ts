import { spawn } from 'node:child_process';
import path from 'node:path';
import { NextResponse } from 'next/server';

/**
 * DEV-ONLY (Plan A10 / D-009): re-runs the real eval runner so the dashboard
 * can refresh `public/eval-report.json` on demand. Hard-disabled outside
 * development — production serves the committed report only.
 */
export const dynamic = 'force-dynamic';

const RUN_TIMEOUT_MS = 180_000;

export async function POST() {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      { ok: false, message: 'Eval runner is disabled in production; the committed report is served as-is.' },
      { status: 403 },
    );
  }

  // apps/web → repo root
  const repoRoot = path.resolve(process.cwd(), '..', '..');

  const result = await new Promise<{ code: number | null; output: string }>((resolve) => {
    const child = spawn('pnpm', ['--filter', '@virtual-assistant/evals', 'eval'], {
      cwd: repoRoot,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    const capture = (chunk: Buffer) => {
      output += chunk.toString();
      if (output.length > 20_000) output = output.slice(-20_000);
    };
    child.stdout.on('data', capture);
    child.stderr.on('data', capture);
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      resolve({ code: null, output: `${output}\n[timed out after ${RUN_TIMEOUT_MS / 1000}s]` });
    }, RUN_TIMEOUT_MS);
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, output });
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ code: null, output: `${output}\n[spawn error: ${err.message}]` });
    });
  });

  const ok = result.code === 0;
  const tail = result.output.split('\n').filter(Boolean).slice(-4).join(' · ');
  return NextResponse.json({
    ok,
    message: ok
      ? `Eval run complete (exit 0). ${tail}`
      : `Eval run did not complete (exit ${result.code ?? 'timeout/error'}). ${tail}`,
  });
}
