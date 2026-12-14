// "Mid-season identity swaps": every team-season since 1999 at its change in offense
// (x) and defense (y, sign flipped so up = better), Weeks 1-6 to 7-12. Equal scales so
// distance reads true; rings enclose half, 9 in 10 and 99 in 100 of all moves. Port of
// football_stuff's charts/identity_shift.py::shift_scatter.
import * as Plot from '@observablehq/plot';
import { base, c, framed, gridX, gridY, isNarrow, signed, t, tipStyle } from '../lib/chart-theme';

interface Row { season: number; team: string; d_off: number; d_def: number; distance: number; swap: number }
export interface Data { season: number; team: string; early: [number, number]; late: [number, number]; names: Record<string, string>; rows: Row[] }

const PAD = 1.12;
const RINGS: [number, string][] = [[0.5, 'Half of all moves'], [0.9, '9 in 10'], [0.99, '99 in 100']];
const RING_ANGLE = -1.75; // radians: ring labels sit below and a bit left of centre
const N_LABELS = 5;
// Neighbours of the 2026 Bills and the 2020 Rams: point their labels away from them.
const POSITIONS: Record<string, Side> = { '2001 NYJ': 'bottom left', '2004 CHI': 'bottom left' };
type Side = 'top left' | 'top right' | 'bottom left' | 'bottom right';

const quantile = (sorted: number[], q: number) => {
  const i = (sorted.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo);
};

export function render(data: Data, width: number) {
  const narrow = isNarrow(width);
  const rows = data.rows;
  const key = (r: Row) => `${r.season} ${r.team}`;
  const name = (r: Row) => `${data.names[r.team] ?? r.team} ${r.season}`;
  const isFocus = (r: Row) => r.season === data.season && r.team === data.team;
  // Phones get only the swaps the text names; the biggest moves crowd a 335px square.
  const labeled = new Set([
    ...(narrow ? [] : [...rows].sort((a, b) => b.distance - a.distance).slice(0, N_LABELS).map(key)),
    ...[...rows].sort((a, b) => Math.abs(b.swap) - Math.abs(a.swap)).slice(0, narrow ? 3 : N_LABELS).map(key),
    `${data.season} ${data.team}`,
  ]);
  const lim = Math.max(0.1, ...rows.flatMap((r) => [Math.abs(r.d_off), Math.abs(r.d_def)])) * PAD;
  const dists = rows.map((r) => r.distance).sort((a, b) => a - b);
  const rings = RINGS.map(([q, text]) => ({ r: quantile(dists, q), text }));
  const circle = (r: number) => Array.from({ length: 97 }, (_, i) => ({ x: r * Math.cos((i / 96) * 2 * Math.PI), y: r * Math.sin((i / 96) * 2 * Math.PI), r }));

  const m = { top: 8, right: 14, bottom: 30, left: narrow ? 40 : 48 };
  const plot = width - m.left - m.right; // square plot: equal scales
  const height = plot + m.top + m.bottom;
  // Phones: ticks only at 0 and the edges, clear of the labelled points.
  const ticks: number | number[] = narrow ? [-0.4, 0, 0.4].filter((v) => Math.abs(v) <= lim) : 8;
  const fs = narrow ? t.size.value - 1 : t.size.rowLabel;

  const tiers = [
    { rows: rows.filter((r) => !labeled.has(key(r)) && r.season !== data.season), fill: c.muted, r: narrow ? 2.5 : 3.5 },
    { rows: rows.filter((r) => !labeled.has(key(r)) && r.season === data.season), fill: c.subtle, r: narrow ? 3.5 : 5 },
    { rows: rows.filter((r) => labeled.has(key(r)) && !isFocus(r)), fill: c.subtle, r: narrow ? 3.5 : 5 },
    { rows: rows.filter(isFocus), fill: c.accent, r: narrow ? 6 : 8 },
  ];
  const named = rows.filter((r) => labeled.has(key(r)));
  const side = (r: Row): Side => (narrow && isFocus(r) ? 'bottom right' : POSITIONS[key(r)]) ?? `${r.d_def >= 0 ? 'top' : 'bottom'} ${r.d_off < 0 ? 'left' : 'right'}`;
  const labelMarks = (['top left', 'top right', 'bottom left', 'bottom right'] as Side[]).flatMap((s) => {
    const [v, h] = s.split(' ');
    return [false, true].map((focus) => Plot.text(named.filter((r) => side(r) === s && isFocus(r) === focus), {
      x: 'd_off', y: 'd_def', text: name,
      textAnchor: h === 'left' ? 'end' : 'start', lineAnchor: v === 'top' ? 'bottom' : 'top',
      dx: h === 'left' ? -6 : 6, dy: v === 'top' ? -4 : 4,
      fill: focus ? c.accent : c.text, fontSize: focus ? fs + 3 : fs, fontWeight: focus ? 650 : 400,
      stroke: c.background, strokeWidth: 4, paintOrder: 'stroke',
    }));
  });
  const corners: [string, 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'][] = [
    ['Defense took over', 'top-left'], ['Better at both', 'top-right'], ['Worse at both', 'bottom-left'], ['Offense took over', 'bottom-right'],
  ];

  const svg = Plot.plot({
    ...base(width, height),
    marginTop: m.top, marginRight: m.right, marginBottom: m.bottom, marginLeft: m.left,
    x: { domain: [-lim, lim], ticks, tickFormat: (v: number) => signed(v, 2), label: null },
    y: { domain: [-lim, lim], ticks, tickFormat: (v: number) => signed(v, 2), label: null },
    marks: [
      Plot.axisX({ ticks, tickSize: 0, tickPadding: 8, fill: c.text, tickFormat: (v: number) => signed(v, 2), label: null }),
      Plot.axisY({ ticks, tickSize: 0, tickPadding: 6, fill: c.text, tickFormat: (v: number) => signed(v, 2), label: null }),
      Plot.link([[-lim, -lim, lim, lim], [-lim, lim, lim, -lim]], { x1: '0', y1: '1', x2: '2', y2: '3', stroke: c.reference, strokeWidth: t.stroke.reference, strokeDasharray: t.stroke.referenceDash }),
      ...rings.map((ring) => Plot.line(circle(ring.r), { x: 'x', y: 'y', stroke: c.grid, strokeWidth: 2 })),
      ...tiers.map((tier) => Plot.dot(tier.rows, { x: 'd_off', y: 'd_def', r: tier.r, fill: tier.fill })),
      ...rings.map((ring) => Plot.text([ring], {
        x: (d: { r: number }) => d.r * Math.cos(RING_ANGLE), y: (d: { r: number }) => d.r * Math.sin(RING_ANGLE), text: 'text',
        lineAnchor: 'top', fill: c.subtle, fontSize: t.size.value - 0.5, stroke: c.background, strokeWidth: 5, paintOrder: 'stroke',
      })),
      ...corners.map(([text, frameAnchor]) => Plot.text([text], { frameAnchor, text: (d: string) => d, dx: frameAnchor.endsWith('left') ? 6 : -6, dy: frameAnchor.startsWith('top') ? (narrow ? 3 : 6) : -6, fill: c.subtle, fontSize: narrow ? t.size.value - 1.5 : fs })),
      ...labelMarks,
      Plot.tip(rows, Plot.pointer({
        x: 'd_off', y: 'd_def', ...tipStyle,
        title: (r: Row) => `${name(r)}\nOffense ${signed(r.d_off, 3)} · Defense ${signed(r.d_def, 3)}\nSwap toward defense ${signed(r.swap, 3)}`,
      })),
    ],
  });
  return framed(svg, {
    y: '↑ Change in defense (EPA/play allowed, sign flipped: up = better)',
    x: 'Change in offense EPA/play →',
    plotLeft: m.left,
  });
}
