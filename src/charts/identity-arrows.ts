// "The Bills swapped identities at the bye": every team's offense (x) and defense
// (y, EPA allowed, flipped) in Weeks 1-6 and 7-12, joined by an arrow. Port of
// football_stuff's charts/identity_shift.py::shift_logos.
import * as Plot from '@observablehq/plot';
import { base, c, equalDomains, framed, gridX, gridY, isNarrow, logo, refX, refY, signed, t, tipStyle } from '../lib/chart-theme';

interface Row { season: number; team: string; off_early: number; def_early: number; off_late: number; def_late: number }
export interface Data { season: number; team: string; early: [number, number]; late: [number, number]; rows: Row[] }

const CONTEXT_OPACITY = 0.4;
const EARLY_OPACITY = 0.45; // share of the late opacity
const EARLY_SCALE = 0.75;
const FOCUS_SCALE = 1.6;
const LOGO_EDGE = 0.32; // logos rarely fill their box, so arrows stop this far in

export function render(data: Data, width: number) {
  const narrow = isNarrow(width);
  const rows = data.rows.filter((r) => r.season === data.season);
  const focus = rows.filter((r) => r.team === data.team);
  const context = rows.filter((r) => r.team !== data.team);

  const m = { top: 26, right: 12, bottom: 30, left: narrow ? 40 : 48 };
  const height = Math.round(width * (narrow ? 1.05 : 0.9));
  const pw = width - m.left - m.right, ph = height - m.top - m.bottom;
  const dom = equalDomains(rows.flatMap((r) => [r.off_early, r.off_late]), rows.flatMap((r) => [r.def_early, r.def_late]), pw, ph);

  const px = Math.max(18, Math.round(width * 0.045)); // logo box, late stretch
  const big = px * FOCUS_SCALE;
  const [e0, e1] = data.early, [l0, l1] = data.late;
  const ticks = narrow ? 4 : 6;

  const logos = (group: Row[], size: number, opacity: number, gray: boolean) => [
    Plot.image(group, { x: 'off_early', y: 'def_early', src: (d: Row) => logo(d.team), width: size * EARLY_SCALE, height: size * EARLY_SCALE, opacity: opacity * EARLY_OPACITY, className: gray ? 'logo-gray' : undefined }),
    Plot.image(group, { x: 'off_late', y: 'def_late', src: (d: Row) => logo(d.team), width: size, height: size, opacity, className: gray ? 'logo-gray' : undefined }),
  ];

  const up = focus[0] && focus[0].def_late < focus[0].def_early; // flipped axis: lower is higher
  const svg = Plot.plot({
    ...base(width, height),
    marginTop: m.top, marginRight: m.right, marginBottom: m.bottom, marginLeft: m.left,
    x: { domain: dom.x, ticks, tickFormat: (v: number) => signed(v, 2), label: null },
    y: { domain: dom.y, reverse: true, ticks, tickFormat: (v: number) => signed(v, 2), label: null },
    marks: [
      gridX(ticks), gridY(ticks), refX(0), refY(0),
      Plot.axisX({ ticks, tickSize: 0, tickPadding: 8, fill: c.text, tickFormat: (v: number) => signed(v, 2), label: null }),
      Plot.axisY({ ticks, tickSize: 0, tickPadding: 6, fill: c.text, tickFormat: (v: number) => signed(v, 2), label: null }),
      Plot.arrow(context, {
        x1: 'off_early', y1: 'def_early', x2: 'off_late', y2: 'def_late',
        stroke: c.reference, strokeWidth: 1.5, strokeOpacity: Math.min(1, CONTEXT_OPACITY * 1.5),
        headLength: narrow ? 6 : 8, insetStart: (px * EARLY_SCALE) / 2, insetEnd: px / 2 + 5,
      }),
      ...logos(context, px, CONTEXT_OPACITY, true),
      ...logos(focus, big, 1, false),
      Plot.arrow(focus, {
        x1: 'off_early', y1: 'def_early', x2: 'off_late', y2: 'def_late',
        stroke: c.accent, strokeWidth: 3, headLength: narrow ? 9 : 12,
        insetStart: big * EARLY_SCALE * LOGO_EDGE, insetEnd: big * LOGO_EDGE,
      }),
      Plot.text(focus, { x: 'off_early', y: 'def_early', text: () => `Weeks ${e0}–${e1}`, fill: c.accent, fontSize: t.size.rowLabel, dy: (up ? 1 : -1) * ((big * EARLY_SCALE) / 2 + 10) }),
      Plot.text(focus, { x: 'off_late', y: 'def_late', text: () => `Weeks ${l0}–${l1}`, fill: c.accent, fontSize: t.size.rowLabel, dy: (up ? -1 : 1) * (big / 2 + 10) }),
      Plot.tip(rows, Plot.pointer({
        x: 'off_late', y: 'def_late', ...tipStyle,
        title: (d: Row) => `${d.team}\nWeeks ${e0}–${e1}: offense ${signed(d.off_early, 3)}, defense ${signed(d.def_early, 3)}\nWeeks ${l0}–${l1}: offense ${signed(d.off_late, 3)}, defense ${signed(d.def_late, 3)}`,
      })),
    ],
  });
  return framed(svg, {
    y: '↑ Defense EPA/play allowed (axis flipped: up = better)',
    x: 'Offense EPA/play →',
    plotLeft: m.left,
  });
}
