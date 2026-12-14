// "How much of a mid-season swap lasts": the 12 largest offense-for-defense swaps
// since 1999, each bar the share of the Weeks 1-6 -> 7-12 swap still there in
// Weeks 13+. Port of football_stuff's charts/identity_shift.py::swap_kept_bars.
import * as Plot from '@observablehq/plot';
import { base, c, framed, isNarrow, signed, t, tipStyle } from '../lib/chart-theme';

interface Row { season: number; team: string; swap_2: number; swap_3: number; swap_kept: number }
export interface Data { windows: [number, number][]; allKept: number; n: number; names: Record<string, string>; rows: Row[] }

const pct = (v: number) => `${Math.round(v * 100)}%`.replace('-', '−');

export function render(data: Data, width: number) {
  const narrow = isNarrow(width);
  const [[a1, b1], [a2, b2], [a3]] = data.windows;
  const rows = data.rows.map((r) => ({ ...r, label: `${data.names[r.team] ?? r.team} ${r.season} · ${r.swap_2 > 0 ? 'D' : 'O'} took over` }));
  const labels = rows.map((r) => r.label);
  const pitch = narrow ? 44 : 30;
  const m = { top: narrow ? 40 : 30, right: narrow ? 40 : 48, bottom: 30, left: narrow ? 14 : Math.round(width * 0.3) };
  const height = rows.length * pitch + m.top + m.bottom + 34;
  const lo = Math.min(-0.05, Math.min(...rows.map((r) => r.swap_kept)) - 0.05);
  const hi = Math.max(1.1, Math.max(...rows.map((r) => r.swap_kept)) + 0.12);
  const fs = t.size.rowLabel;

  const svg = Plot.plot({
    ...base(width, height),
    marginTop: m.top, marginRight: m.right, marginBottom: m.bottom + 34, marginLeft: m.left,
    x: { domain: [lo, hi], ticks: narrow ? 3 : 5, tickFormat: pct, label: null },
    y: { domain: labels, padding: narrow ? 0.55 : 0.32, axis: null },
    marks: [
      Plot.gridX({ ticks: narrow ? 3 : 5, stroke: c.grid, strokeOpacity: 1 }),
      Plot.ruleX([0, 1], { stroke: c.reference, strokeWidth: t.stroke.reference }),
      Plot.ruleX([data.allKept], { stroke: c.reference, strokeWidth: 2, strokeDasharray: t.stroke.referenceDash }),
      Plot.text([`Back to the Weeks ${a1}–${b1} team`], { x: 0, frameAnchor: 'top', text: (d: string) => d, textAnchor: 'start', dx: 6, dy: narrow ? -30 : -22, fill: c.subtle, fontSize: t.size.value }),
      Plot.text([`Still the Weeks ${a2}–${b2} team`], { x: 1, frameAnchor: 'top', text: (d: string) => d, textAnchor: 'end', dx: -6, dy: narrow ? -8 : -22, fill: c.subtle, fontSize: t.size.value }),
      Plot.text([`All ${data.n} team-seasons: ${pct(data.allKept)}`], { x: data.allKept, frameAnchor: 'bottom', text: (d: string) => d, textAnchor: 'start', dx: 8, dy: 38, fill: c.text, fontSize: fs, fontWeight: 650 }),
      Plot.axisX({ ticks: narrow ? 3 : 5, tickSize: 0, tickPadding: 8, fill: c.text, tickFormat: pct, label: null }),
      narrow
        ? Plot.text(rows, { y: 'label', text: 'label', frameAnchor: 'left', textAnchor: 'start', dy: -pitch * 0.42, fill: c.text, fontSize: fs - 1 })
        : Plot.axisY(labels, { tickSize: 0, tickPadding: 12, fontSize: fs, fill: c.text, label: null }),
      Plot.barX(rows, { x1: 0, x2: 'swap_kept', y: 'label', fill: c.accent }),
      Plot.text(rows, { x: 'swap_kept', y: 'label', text: (r: Row) => pct(r.swap_kept), textAnchor: 'start', dx: 6, fill: c.text, fontSize: fs }),
      Plot.tip(rows, Plot.pointerY({
        x: 'swap_kept', y: 'label', ...tipStyle,
        title: (r: Row & { label: string }) => `${r.label}\nSwap by Weeks ${a2}–${b2}: ${signed(r.swap_2, 3)}\nBy Weeks ${a3}+: ${signed(r.swap_3, 3)} (${pct(r.swap_kept)} kept)`,
      })),
    ],
  });
  return framed(svg, { x: 'Share of the swap kept →', plotLeft: m.left });
}
