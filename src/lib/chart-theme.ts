// Observable Plot theme for the site. Every value comes from chart-tokens.json;
// the rules are written in docs/chart-guide.md. Charts import the helpers here
// instead of styling marks one by one, so every figure reads as one system.
import * as Plot from '@observablehq/plot';
import tokens from './chart-tokens.json';

export const t = tokens;
const { color, font, size, stroke, layout } = tokens;

// ---- Numbers --------------------------------------------------------------

const SUFFIXES: [number, string][] = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'k']];

/** 3 significant figures with k/M/B/T, suffix chosen after rounding (never "1000M"). */
export function fmtNum(v: number, opts: { unit?: '' | '$' | '%'; signed?: boolean; sig?: number } = {}): string {
  const { unit = '', signed = false, sig = 3 } = opts;
  if (!Number.isFinite(v)) return '–';
  const sign = v < 0 ? '−' : signed && v > 0 ? '+' : '';
  let a = Math.abs(v);
  let suffix = '';
  if (unit !== '%') {
    for (const [base, s] of SUFFIXES) {
      if (Number(a.toPrecision(sig)) >= base) { a /= base; suffix = s; break; }
    }
  }
  const digits = a === 0 ? 0 : Math.max(0, sig - 1 - Math.floor(Math.log10(a)));
  const body = Number(a.toFixed(Math.min(digits, 2))).toLocaleString('en-US', { maximumFractionDigits: 2 });
  return unit === '$' ? `${sign}$${body}${suffix}` : `${sign}${body}${suffix}${unit}`;
}

/** Tick labels round harder than value labels: "10%", "$2B". */
export const tickPct = (v: number) => `${v < 0 ? '−' : ''}${Math.abs(v)}%`;

// ---- Layout ---------------------------------------------------------------

export function frame(width: number) {
  const narrow = width < layout.narrowBelow;
  const h = Math.round(width * (narrow ? layout.aspectNarrow : layout.aspect));
  return {
    width,
    height: Math.min(layout.maxHeight, Math.max(layout.minHeight, h)),
    marginLeft: layout.marginLeft,
    marginRight: narrow ? layout.marginRightNarrow : layout.marginRight,
    marginTop: layout.marginTop,
    marginBottom: layout.marginBottom,
    narrow,
  };
}

/** Lines float to fit the data with headroom; bars must pass zeroBased. */
export function domainY(values: number[], opts: { zeroBased?: boolean; include?: number[] } = {}): [number, number] {
  const all = [...values, ...(opts.include ?? []), ...(opts.zeroBased ? [0] : [])];
  let lo = Math.min(...all), hi = Math.max(...all);
  const pad = (hi - lo) * layout.headroom;
  hi += pad;
  if (!opts.zeroBased || lo < 0) lo -= pad;
  return [lo, hi];
}

/** Shared Plot options: fonts, surface, quiet axes. */
export function base(width: number) {
  const f = frame(width);
  return {
    ...f,
    style: {
      background: 'transparent',
      color: color.inkFaint,
      fontFamily: font.mono,
      fontSize: `${size.tick}px`,
      overflow: 'visible',
    },
  };
}

// ---- Marks ----------------------------------------------------------------

/** Value-axis grid: dashed hairlines. The category/date axis never gets a grid. */
export const gridY = (ticks: number | number[] = layout.maxTicksY) =>
  Plot.gridY({ ticks, stroke: color.grid, strokeOpacity: 1, strokeWidth: stroke.grid, strokeDasharray: stroke.gridDash });

/** Emphasised zero rule, drawn whenever 0 is in the domain. */
export const zeroRule = () => Plot.ruleY([0], { stroke: color.zero, strokeWidth: stroke.zero });

/**
 * A dotted reference line and its label. Place `rule` under the data and
 * `label` over it, so a line crossing the label never cuts through the text.
 */
export function reference(y: number, text: string) {
  return {
    rule: Plot.ruleY([y], { stroke: color.inkDim, strokeWidth: stroke.reference, strokeDasharray: stroke.referenceDash }),
    label: Plot.text([y], {
      y: (d) => d, frameAnchor: 'left', dy: -9, text: () => text, textAnchor: 'start',
      fill: color.inkDim, fontFamily: font.mono, fontSize: size.tick,
      stroke: color.surface, strokeWidth: 5, paintOrder: 'stroke', strokeLinejoin: 'round',
    }),
  };
}

/**
 * Spread end labels apart vertically so none overlap, keeping each as close to
 * its true position as possible. Returns pixel offsets (dy) per label.
 */
export function spreadLabels(ys: number[], gap: number): number[] {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  const placed = order.map((o) => o.y);
  for (let pass = 0; pass < 20; pass++) {
    let moved = false;
    for (let k = 1; k < placed.length; k++) {
      const overlap = gap - (placed[k] - placed[k - 1]);
      if (overlap > 0) { placed[k - 1] -= overlap / 2; placed[k] += overlap / 2; moved = true; }
    }
    if (!moved) break;
  }
  const dy = new Array(ys.length);
  order.forEach((o, k) => { dy[o.i] = placed[k] - o.y; });
  return dy;
}

export const tipStyle = {
  fill: color.surface,
  stroke: color.grid,
  fontFamily: font.mono,
  fontSize: size.tip,
  textPadding: 10,
  lineHeight: 1.45,
} as const;
