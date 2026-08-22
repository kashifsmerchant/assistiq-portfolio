import { clsx } from 'clsx';

export interface EmotionPoint {
  /** 0..1 across the timeline. */
  x: number;
  /** 0..1 emotional state (1 = confident, 0 = despair). */
  y: number;
  label: string;
}

/**
 * Annotated emotion curve (SVG). Smooth cubic path through the points with
 * dot + label annotations. Tone: 'deny' (the failing journey) or 'allow'
 * (the Virtual Assistant journey) — token semantic colors via Tailwind classes.
 */
export function EmotionCurve({
  points,
  tone,
  className,
  height = 220,
}: {
  points: EmotionPoint[];
  tone: 'deny' | 'allow';
  className?: string;
  height?: number;
}) {
  const W = 1000;
  const H = 300;
  const PAD_X = 56;
  const PAD_TOP = 64;
  const PAD_BOTTOM = 56;

  const px = (p: EmotionPoint) => PAD_X + p.x * (W - PAD_X * 2);
  const py = (p: EmotionPoint) => PAD_TOP + (1 - p.y) * (H - PAD_TOP - PAD_BOTTOM);

  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return null;

  const d = points
    .map((p, i) => {
      const prev = points[i - 1];
      if (!prev) return `M ${px(p)} ${py(p)}`;
      const cx = (px(prev) + px(p)) / 2;
      return `C ${cx} ${py(prev)}, ${cx} ${py(p)}, ${px(p)} ${py(p)}`;
    })
    .join(' ');

  const stroke = tone === 'deny' ? 'stroke-danger-500' : 'stroke-teal-400';
  const fill = tone === 'deny' ? 'fill-danger-400' : 'fill-teal-300';
  const area = `${d} L ${px(last)} ${H - 8} L ${px(first)} ${H - 8} Z`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={clsx('w-full', className)}
      style={{ height }}
      role="img"
      aria-label={`Emotion curve: ${points.map((p) => p.label).join(', ')}`}
    >
      <path
        d={area}
        className={tone === 'deny' ? 'fill-danger-500/10' : 'fill-teal-500/10'}
        stroke="none"
      />
      <path d={d} className={clsx(stroke, 'fill-none')} strokeWidth={3} strokeLinecap="round" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={px(p)} cy={py(p)} r={6} className={fill} />
          <circle
            cx={px(p)}
            cy={py(p)}
            r={10}
            className={clsx(stroke, 'fill-none opacity-40')}
            strokeWidth={2}
          />
          <text
            x={px(p)}
            y={p.y > 0.55 ? py(p) - 22 : py(p) + 32}
            textAnchor="middle"
            className="fill-ink-2"
            style={{ font: '600 15px Inter, sans-serif' }}
          >
            {p.label}
          </text>
        </g>
      ))}
    </svg>
  );
}
