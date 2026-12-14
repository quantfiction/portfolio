// "Game by game: EPA allowed and the QB faced": one bar per Buffalo game, coloured
// by whether most plays came against a backup, with a hollow diamond at what that
// offense usually gains with that QB. Port of football_stuff's
// charts/defense_turnaround.py::game_by_game.
import * as Plot from '@observablehq/plot';
import { base, c, framed, gridY, isNarrow, padded, refX, signed, t, tipStyle } from '../lib/chart-theme';

interface Game { week: number; opponent: string; plays: number; epa: number; expected: number; backup: boolean; qbs: string }
export interface Data { team: string; season: number; splitWeek: number; rows: Game[] }

export function render(data: Data, width: number) {
  const narrow = isNarrow(width);
  const g = data.rows;
  const weeks = Array.from({ length: Math.max(...g.map((d) => d.week)) }, (_, i) => i + 1);
  const [lo, hi] = padded([...g.flatMap((d) => [d.epa, d.expected]), 0], 0.22);
  const m = { top: 10, right: 8, bottom: 32, left: narrow ? 42 : 50 };
  const height = Math.round(Math.min(440, Math.max(300, width * (narrow ? 0.95 : 0.52))));
  const fs = t.size.value;

  // Labels sit past whichever of the bar end and the diamond is further from zero.
  // The axis is flipped, so allowed > 0 hangs below the zero line.
  const lab = g.map((d) => ({ ...d, at: d.epa > 0 ? Math.max(d.epa, d.expected) : Math.min(d.epa, d.expected), down: d.epa > 0 }));
  const down = lab.filter((d) => d.down), up = lab.filter((d) => !d.down);

  const svg = Plot.plot({
    ...base(width, height),
    marginTop: m.top, marginRight: m.right, marginBottom: m.bottom, marginLeft: m.left,
    x: { domain: weeks, padding: 0.38, label: null, tickFormat: (w: number) => (g.some((d) => d.week === w) ? String(w) : '') },
    y: { domain: [lo, hi], reverse: true, ticks: narrow ? 4 : 5, tickFormat: (v: number) => signed(v, 2), label: null },
    marks: [
      gridY(narrow ? 4 : 5),
      Plot.ruleY([0], { stroke: c.reference, strokeWidth: t.stroke.reference }),
      refX(data.splitWeek, 'dot'),
      Plot.axisY({ ticks: narrow ? 4 : 5, tickSize: 0, tickPadding: 6, fill: c.text, tickFormat: (v: number) => signed(v, 2), label: null }),
      Plot.axisX({ tickSize: 0, tickPadding: 8, fill: c.text, label: null }),
      Plot.barY(g, { x: 'week', y: 'epa', fill: (d: Game) => (d.backup ? c.series[1] : c.subtle) }),
      Plot.dot(g, { x: 'week', y: 'expected', symbol: 'diamond', r: narrow ? 4.5 : 6, fill: c.background, stroke: c.text, strokeWidth: 2 }),
      Plot.text(down, { x: 'week', y: 'at', text: 'opponent', lineAnchor: 'top', dy: 12, fill: c.text, fontSize: fs, fontWeight: 600 }),
      Plot.text(up, { x: 'week', y: 'at', text: 'opponent', lineAnchor: 'bottom', dy: narrow ? -12 : -26, fill: c.text, fontSize: fs, fontWeight: 600 }),
      ...(narrow ? [] : [
        Plot.text(down, { x: 'week', y: 'at', text: 'qbs', lineAnchor: 'top', dy: 27, fill: c.subtle, fontSize: fs - 1.5 }),
        Plot.text(up, { x: 'week', y: 'at', text: 'qbs', lineAnchor: 'bottom', dy: -12, fill: c.subtle, fontSize: fs - 1.5 }),
      ]),
      Plot.tip(g, Plot.pointerX({
        x: 'week', y: 'epa', ...tipStyle,
        title: (d: Game) => `Week ${d.week} vs ${d.opponent} (${d.qbs})\nEPA/play allowed ${signed(d.epa, 3)}\nOffense's usual ${signed(d.expected, 3)}`,
      })),
    ],
  });
  return framed(svg, { y: '↑ EPA/play allowed (axis flipped: up = better)', x: 'Week', plotLeft: m.left });
}
