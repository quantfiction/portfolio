// Fig: daily perp funding on Hyperliquid, BTC in focus, ETH and SOL as context.
import * as Plot from '@observablehq/plot';
import { base, domainY, fmtNum, gridY, reference, spreadLabels, t, tickPct, tipStyle, zeroRule } from '../lib/chart-theme';

export const DEFAULT_RATE = 10.95; // 0.01% per 8h interest component, annualized

type Row = { coin: string; date: string; apr: number };
type Data = { rows: Row[] };

const FOCUS = 'BTC';
const COINS = ['BTC', 'ETH', 'SOL'];

export function render(data: Data, width: number) {
  const rows = data.rows.map((r) => ({ ...r, d: new Date(r.date + 'T00:00:00Z') }));
  const o = base(width);
  const yDomain = domainY(rows.map((r) => r.apr), { include: [0, DEFAULT_RATE] });

  // One row per day with every coin, so a single tooltip can list all series.
  const byDate = new Map<number, Record<string, number> & { d: Date }>();
  for (const r of rows) {
    const k = r.d.getTime();
    const row = byDate.get(k) ?? (byDate.set(k, { d: r.d } as any).get(k)!);
    row[r.coin] = r.apr;
  }
  const wide = [...byDate.values()].sort((a, b) => a.d.getTime() - b.d.getTime());

  const labels = COINS.map((c) => rows.filter((r) => r.coin === c).at(-1)!);

  const colorOf = (c: string) => (c === FOCUS ? t.color.focus : t.color.context);
  const labelColor = (c: string) => (c === FOCUS ? t.color.focus : t.color.inkDim);

  const ref = reference(DEFAULT_RATE, `Default rate ${DEFAULT_RATE}%`);
  const svg = Plot.plot({
    ...o,
    ariaLabel: `Daily funding rate, annualized, for ${COINS.join(', ')} perpetuals on Hyperliquid`,
    x: { type: 'utc', label: null },
    y: { domain: yDomain, label: null },
    marks: [
      gridY(),
      Plot.axisY({ tickSize: 0, tickFormat: tickPct, ticks: t.layout.maxTicksY, tickPadding: 6, fill: t.color.inkFaint }),
      Plot.axisX({ ticks: 'month', tickSize: 0, tickPadding: 10, fill: t.color.inkFaint }),
      zeroRule(),
      ref.rule,

      // Context first, focus on top.
      ...COINS.filter((c) => c !== FOCUS).map((c) =>
        Plot.lineY(rows.filter((r) => r.coin === c), { x: 'd', y: 'apr', stroke: t.color.context, strokeWidth: t.stroke.context }),
      ),
      Plot.lineY(rows.filter((r) => r.coin === FOCUS), {
        x: 'd', y: 'apr', stroke: t.color.focus, strokeWidth: t.stroke.focus, strokeLinejoin: 'round', strokeLinecap: 'round',
      }),
      Plot.dot(labels.filter((l) => l.coin === FOCUS), {
        x: 'd', y: 'apr', r: t.stroke.dotRadius, fill: t.color.focus, stroke: t.color.surface, strokeWidth: t.stroke.dotRing,
      }),

      ref.label,

      // Hover: crosshair snaps to the nearest day, one tooltip lists every coin.
      Plot.ruleX(wide, Plot.pointerX({ x: 'd', stroke: t.color.inkFaint, strokeWidth: 1 })),
      ...COINS.map((c) =>
        Plot.dot(rows.filter((r) => r.coin === c), Plot.pointerX({
          x: 'd', y: 'apr', r: t.stroke.dotRadius, fill: colorOf(c), stroke: t.color.surface, strokeWidth: t.stroke.dotRing,
        })),
      ),
      Plot.tip(wide, Plot.pointerX({
        x: 'd', y: (d: any) => d[FOCUS],
        title: (d: any) => [
          d.d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }),
          ...COINS.map((c) => `${fmtNum(d[c], { unit: '%', sig: 3 }).padStart(6)}  ${c}`),
        ].join('\n'),
        ...tipStyle,
      })),
    ],
  });
  drawEndLabels(svg, labels, labelColor);
  return svg;
}

// End labels as plain SVG: one <text> per series with the name in its colour
// and the value in ink, plus a short leader line when the label had to move.
function drawEndLabels(svg: any, ends: (Row & { d: Date })[], labelColor: (c: string) => string) {
  const x = svg.scale('x'), y = svg.scale('y');
  // Spread labels that would overlap, measured with the final (niced) scale.
  const dy = spreadLabels(ends.map((e) => y.apply(e.apr)), t.size.endLabel * 1.35);
  const labels = ends.map((e, i) => ({ ...e, dy: dy[i] }));
  const ns = 'http://www.w3.org/2000/svg';
  const g = document.createElementNS(ns, 'g');
  g.setAttribute('font-family', t.font.mono);
  g.setAttribute('font-size', String(t.size.endLabel));
  g.setAttribute('text-anchor', 'start'); // Plot's root sets "middle"
  for (const l of labels) {
    const px = x.apply(l.d), py = y.apply(l.apr);
    if (Math.abs(l.dy) > 2) {
      const lead = document.createElementNS(ns, 'path');
      lead.setAttribute('d', `M${px + 6},${py}L${px + 12},${py + l.dy}`);
      lead.setAttribute('stroke', t.color.inkFaint);
      lead.setAttribute('fill', 'none');
      g.append(lead);
    }
    const text = document.createElementNS(ns, 'text');
    text.setAttribute('x', String(px + 14));
    text.setAttribute('y', String(py + l.dy));
    text.setAttribute('dy', '0.32em');
    const name = document.createElementNS(ns, 'tspan');
    name.setAttribute('fill', labelColor(l.coin));
    name.setAttribute('font-weight', '500');
    name.textContent = l.coin;
    const value = document.createElementNS(ns, 'tspan');
    value.setAttribute('fill', t.color.ink);
    value.textContent = ' ' + fmtNum(l.apr, { unit: '%', sig: 2 });
    text.append(name, value);
    g.append(text);
  }
  // Keep labels under the hover layer so the tooltip draws on top.
  const tipLayer = svg.querySelector('[aria-label=tip]');
  tipLayer ? svg.insertBefore(g, tipLayer) : svg.append(g);
}
