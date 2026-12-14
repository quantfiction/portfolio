// "It's the passing, not the running": a slope chart of Buffalo's EPA/play by kind
// of play, Weeks 1-6 to 7-12. Allen's dropbacks in the accent, the runs in grey.
// Port of football_stuff's charts/qb_form.py::play_type_split.
import * as Plot from '@observablehq/plot';
import { base, c, framed, gridY, isNarrow, padded, refY, signed, t, tipStyle } from '../lib/chart-theme';

interface Cell { kind: string; stretch: number; plays: number; epa: number; success: number }
export interface Data { qb: string; stretches: [number, number][]; rows: Cell[] }

export function render(data: Data, width: number) {
  const narrow = isNarrow(width);
  const name = data.qb.split('.').pop()!;
  const kinds: [string, string, boolean][] = [
    ['other_run', 'Other designed runs', false],
    ['qb_run', `${name} designed runs`, false],
    ['qb_dropback', `${name} dropbacks`, true],
  ];
  const cell = (k: string, s: number) => data.rows.find((r) => r.kind === k && r.stretch === s);
  const lines = kinds.flatMap(([kind, label, lead]) => {
    const a = cell(kind, 0), b = cell(kind, 1);
    return a && b ? [{ kind, label, lead, a, b }] : [];
  });
  const pts = lines.flatMap((l) => [{ ...l, x: 0, ...l.a }, { ...l, x: 1, ...l.b }]);
  const [lo, hi] = padded([0, ...pts.map((p) => p.epa)], 0.12);
  const [[a0, a1], [b0, b1]] = data.stretches;
  const m = { top: 12, right: narrow ? 150 : Math.round(width * 0.36), bottom: 34, left: narrow ? 8 : 46 };
  const height = Math.round(Math.min(400, Math.max(280, width * 0.5)));
  const fs = t.size.rowLabel;

  const svg = Plot.plot({
    ...base(width, height),
    marginTop: m.top, marginRight: m.right, marginBottom: m.bottom, marginLeft: m.left,
    // Room left of the first stretch for its value labels.
    x: { domain: [narrow ? -0.45 : -0.24, 1], ticks: [0, 1], tickFormat: (v: number) => (v === 0 ? `Weeks ${a0}–${a1}` : `Weeks ${b0}–${b1}`), label: null },
    y: { domain: [lo, hi], ticks: 5, axis: null, tickFormat: (v: number) => signed(v, 2), label: null },
    marks: [
      gridY(5),
      refY(0),
      // On phones the labelled ends carry the values; the axis would collide with them.
      ...(narrow ? [] : [Plot.axisY({ ticks: 5, tickSize: 0, tickPadding: 8, fill: c.subtle, tickFormat: (v: number) => signed(v, 2), label: null })]),
      Plot.axisX({ ticks: [0, 1], tickSize: 0, tickPadding: 10, fill: c.text, fontWeight: 650, tickFormat: (v: number) => (v === 0 ? `Weeks ${a0}–${a1}` : `Weeks ${b0}–${b1}`), label: null }),
      ...[false, true].flatMap((lead) => {
        const ls = lines.filter((l) => l.lead === lead), ps = pts.filter((p) => p.lead === lead);
        const color = lead ? c.accent : c.muted;
        return [
          Plot.link(ls, { x1: 0, x2: 1, y1: (l: any) => l.a.epa, y2: (l: any) => l.b.epa, stroke: color, strokeWidth: lead ? 3.5 : 2 }),
          Plot.dot(ps, { x: 'x', y: 'epa', r: lead ? 7 : 5.5, fill: color, stroke: lead ? undefined : c.subtle, strokeWidth: lead ? 0 : 1.5 }),
          Plot.text(ls, { x: 0, y: (l: any) => l.a.epa, text: (l: any) => signed(l.a.epa, 2), textAnchor: 'end', dx: -14, fill: lead ? c.accent : c.subtle, fontSize: fs, fontWeight: 650 }),
          Plot.text(ls, { x: 1, y: (l: any) => l.b.epa, text: (l: any) => signed(l.b.epa, 2), textAnchor: 'start', dx: 14, dy: -7, fill: lead ? c.accent : c.subtle, fontSize: fs, fontWeight: 650 }),
          Plot.text(ls, { x: 1, y: (l: any) => l.b.epa, text: (l: any) => l.label, textAnchor: 'start', dx: 58, dy: -7, fill: lead ? c.accent : c.text, fontSize: narrow ? fs - 1.5 : fs }),
          Plot.text(ls, { x: 1, y: (l: any) => l.b.epa, text: (l: any) => `${l.a.plays} → ${l.b.plays} plays`, textAnchor: 'start', dx: 14, dy: 9, fill: c.subtle, fontSize: t.size.value - 1 }),
        ];
      }),
      Plot.tip(pts, Plot.pointer({
        x: 'x', y: 'epa', ...tipStyle,
        title: (p: any) => `${p.label}\n${signed(p.epa, 3)} EPA/play · ${p.plays} plays\nsuccess ${Math.round(p.success * 100)}%`,
      })),
    ],
  });
  return framed(svg, { y: 'EPA/play' });
}
