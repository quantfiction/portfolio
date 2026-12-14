// Observable Plot theme for the site: the rules and primitives of football_stuff's
// Plotly package (src/qf_football/viz and charts), redrawn for the web. Chart code
// names colour roles from chart-tokens.json and builds from the primitives here.
//
// House rules carried over:
// - Every mark sits on its true value; labels leave a point only with a leader line.
// - One focus in `accent`, drawn last and largest; context in `muted`/`subtle`.
// - No legend: the subtitle carries the key with coloured swatches.
// - An axis whose low values are good is flipped, and its title says so.
// - The y-axis title is horizontal, above the plot; the x title carries an arrow.
import * as Plot from '@observablehq/plot';
import tokens from './chart-tokens.json';

export const t = tokens;
export const c = tokens.color;
const { font, size, stroke, mark, layout } = tokens;

// ---- Numbers --------------------------------------------------------------

/** Signed fixed-point with a true minus: "+0.20", "−0.07". */
export function signed(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return '–';
  const s = Math.abs(v).toFixed(digits);
  const zero = Number(s) === 0;
  return `${zero ? '+' : v < 0 ? '−' : '+'}${s}`;
}

// ---- Scales ---------------------------------------------------------------

/** Data range padded by `share` of its span on both sides (fallback when the span is 0). */
export function padded(values: number[], share = layout.padShare): [number, number] {
  const lo = Math.min(...values), hi = Math.max(...values);
  const pad = hi > lo ? (hi - lo) * share : layout.padFallback;
  return [lo - pad, hi + pad];
}

export const isNarrow = (width: number) => width < layout.narrowBelow;

/** Shared Plot options: fonts, transparent background, overflow for labels. */
export function base(width: number, height: number) {
  return {
    width,
    height,
    style: {
      background: 'transparent',
      color: c.text,
      fontFamily: font.sans,
      fontSize: `${size.tick}px`,
      overflow: 'visible',
    },
  };
}

// ---- Marks ----------------------------------------------------------------

export const gridX = (ticks?: number) => Plot.gridX({ ticks, stroke: c.grid, strokeOpacity: 1, strokeWidth: stroke.grid });
export const gridY = (ticks?: number) => Plot.gridY({ ticks, stroke: c.grid, strokeOpacity: 1, strokeWidth: stroke.grid });

type RefStyle = 'dash' | 'dot' | 'solid';
const dash = (s: RefStyle) => (s === 'dash' ? stroke.referenceDash : s === 'dot' ? stroke.referenceDot : undefined);

/** Reference line in `reference`: dashed for averages and zero, dotted for period dividers, solid for a signed series' zero. */
export const refX = (x: number, style: RefStyle = 'dash') =>
  Plot.ruleX([x], { stroke: c.reference, strokeWidth: stroke.reference, strokeDasharray: dash(style) });
export const refY = (y: number, style: RefStyle = 'dash') =>
  Plot.ruleY([y], { stroke: c.reference, strokeWidth: stroke.reference, strokeDasharray: dash(style) });

export const tipStyle = {
  fill: c.background,
  stroke: c.reference,
  fontFamily: font.sans,
  fontSize: size.value,
  textPadding: 9,
  lineHeight: 1.4,
} as const;

// ---- Dumbbell ---------------------------------------------------------------

export interface DumbbellRow {
  label: string;
  start: number;
  end: number;
  /** The row the story is about: thick connector in the end colour, bold label, both values labelled. */
  key?: boolean;
}

export interface DumbbellOptions {
  width: number;
  /** Names of the two states, for the hover tip. */
  names: [string, string];
  /** Low values are good: draw the axis reversed so right = better. */
  flip?: boolean;
  /** Label every row's end value too (smaller, in the end colour). */
  labelEnds?: boolean;
  /** Extra values the x range must include (0 is always included). */
  include?: number[];
  xTicks?: number;
  /** Many rows with short labels (e.g. every defense): tight rows, labels kept in a gutter on phones too. */
  compact?: boolean;
}

/**
 * One row per (label, start, end): a connector, a muted start dot ringed in
 * `subtle` so it stays visible on the dark background, and an `accent` end dot.
 * Wide: row labels sit in a left gutter. Narrow: each label sits above its row,
 * so the dumbbells get the full width.
 */
export function dumbbell(rows: DumbbellRow[], o: DumbbellOptions): SVGSVGElement | HTMLElement {
  const narrow = isNarrow(o.width);
  // Labels go above each row only on phones with long labels; compact rows keep a gutter.
  const above = narrow && !o.compact;
  const pitch = o.compact ? 26 : narrow ? layout.rowPitchNarrow : layout.rowPitch;
  const marginLeft = above ? layout.marginSide : o.compact ? Math.round(Math.min(110, o.width * 0.22)) : Math.round(o.width * layout.labelGutter);
  const marginTop = layout.marginTop + (above ? 18 : 0);
  const height = rows.length * pitch + marginTop + layout.marginBottom;
  const labels = rows.map((r) => r.label);
  const keys = rows.filter((r) => r.key);
  const others = rows.filter((r) => !r.key);
  const domain = padded([...rows.flatMap((r) => [r.start, r.end]), 0, ...(o.include ?? [])]);

  // "Outside" each end, in screen space: away from the other end.
  const rightOf = (a: number, b: number) => (o.flip ? a < b : a > b);
  const valueText = (r: DumbbellRow, which: 'start' | 'end', digits: number) => {
    const v = r[which], other = which === 'start' ? r.end : r.start;
    const right = rightOf(v, other);
    return { x: v, y: r.label, text: signed(v, digits), anchor: right ? ('start' as const) : ('end' as const) };
  };
  const keyLabels = keys.flatMap((r) => [
    { ...valueText(r, 'start', 3), fill: c.subtle },
    { ...valueText(r, 'end', 3), fill: c.accent },
  ]);
  const endLabels = o.labelEnds ? others.map((r) => ({ ...valueText(r, 'end', 2), fill: c.accent })) : [];
  const points = rows.flatMap((r) => [
    { label: r.label, x: r.start, name: o.names[0] },
    { label: r.label, x: r.end, name: o.names[1] },
  ]);

  // Plot's dx is a constant, so labels are split by side.
  // The gap from a dot's edge stays the same for the larger key dots.
  const sideMarks = (data: typeof keyLabels, fontSize: number, fontWeight: number, r: number) =>
    (['start', 'end'] as const).flatMap((anchor) => {
      const subset = data.filter((d) => d.anchor === anchor);
      const gap = mark.valueOffset + r - mark.dot;
      return subset.length
        ? [Plot.text(subset, { x: 'x', y: 'y', text: 'text', fill: 'fill', dx: anchor === 'start' ? gap : -gap, textAnchor: anchor, fontSize, fontWeight })]
        : [];
    });
  const rowLabels = above
    ? [
        Plot.text(others, { y: 'label', text: 'label', frameAnchor: 'left', textAnchor: 'start', dy: -pitch * 0.36, fill: c.text, fontSize: size.rowLabel }),
        Plot.text(keys, { y: 'label', text: 'label', frameAnchor: 'left', textAnchor: 'start', dy: -pitch * 0.36, fill: c.text, fontSize: size.rowLabel, fontWeight: 650 }),
      ]
    : [
        Plot.axisY(others.map((r) => r.label), { tickSize: 0, tickPadding: 14, fontSize: size.rowLabel, fill: c.text, label: null }),
        Plot.axisY(keys.map((r) => r.label), { tickSize: 0, tickPadding: 14, fontSize: size.rowLabel, fill: c.text, fontWeight: 650, label: null }),
      ];

  return Plot.plot({
    ...base(o.width, height),
    marginLeft,
    // Room for the end-value labels past the furthest dot.
    marginRight: narrow ? 40 : 56,
    marginTop,
    marginBottom: layout.marginBottom,
    x: { domain: o.flip ? [domain[1], domain[0]] : domain, tickFormat: (v: number) => signed(v, 2), ticks: o.xTicks ?? (narrow ? 4 : 7), label: null },
    y: { domain: labels, type: 'point', padding: 0.5, axis: null },
    marks: [
      gridX(o.xTicks ?? (narrow ? 4 : 7)),
      refX(0, 'dash'),
      Plot.axisX({ tickSize: 0, tickPadding: 8, fill: c.text, fontSize: size.tick, ticks: o.xTicks ?? (narrow ? 4 : 7), tickFormat: (v: number) => signed(v, 2), label: null }),
      ...rowLabels,
      Plot.link(others, { x1: 'start', x2: 'end', y1: 'label', y2: 'label', stroke: c.grid, strokeWidth: stroke.connector }),
      Plot.link(keys, { x1: 'start', x2: 'end', y1: 'label', y2: 'label', stroke: c.accent, strokeWidth: stroke.connectorKey }),
      // Constant radii: a channel would be rescaled by Plot's r scale.
      ...([[others, mark.dot], [keys, mark.dotKey]] as const).flatMap(([data, r]) => [
        Plot.dot(data, { x: 'start', y: 'label', r, fill: c.muted, stroke: c.subtle, strokeWidth: stroke.ring }),
        Plot.dot(data, { x: 'end', y: 'label', r, fill: c.accent }),
      ]),
      ...sideMarks(endLabels, size.value, 400, mark.dot),
      ...sideMarks(keyLabels, size.valueKey, 650, mark.dotKey),
      Plot.tip(points, Plot.pointer({
        x: 'x', y: 'label', ...tipStyle,
        title: (d: { label: string; x: number; name: string }) => `${d.label}\n${d.name}: ${signed(d.x, 3)}`,
      })),
    ],
  });
}

// ---- Frame ------------------------------------------------------------------

/**
 * Wraps a plot with its axis titles as HTML, so long titles wrap on a phone:
 * the y title sits above the plot, flush left; the x title sits under the
 * plot area.
 */
export function framed(svg: Element, titles: { y?: string; x?: string; plotLeft?: number }): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'chart-frame';
  if (titles.y) {
    const p = document.createElement('p');
    p.className = 'axis-title y';
    p.textContent = titles.y;
    wrap.append(p);
  }
  wrap.append(svg);
  if (titles.x) {
    const p = document.createElement('p');
    p.className = 'axis-title x';
    p.style.paddingLeft = `${titles.plotLeft ?? 0}px`;
    p.textContent = titles.x;
    wrap.append(p);
  }
  return wrap;
}

// ---- Logos and equal scales ---------------------------------------------------

/** A team logo served from /public/logos (ESPN marks, resized). */
export const logo = (team: string) => `/logos/${team}.png`;

/**
 * Domains for a scatter whose two axes share one scale, so an arrow's length and
 * angle are true: the larger span sets pixels per unit, padded by `pad`.
 */
export function equalDomains(xs: number[], ys: number[], plotW: number, plotH: number, pad = 1.12) {
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const perPx = Math.max((Math.max(...xs) - Math.min(...xs)) / plotW, (Math.max(...ys) - Math.min(...ys)) / plotH) * pad;
  const hx = (perPx * plotW) / 2, hy = (perPx * plotH) / 2;
  return { x: [cx - hx, cx + hx] as [number, number], y: [cy - hy, cy + hy] as [number, number] };
}
