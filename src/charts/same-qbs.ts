// "The same offenses, against everyone else": each offense (by QB) that Buffalo
// faced after the bye, EPA/play against every other defense next to EPA/play
// against Buffalo, plus a pooled row. Port of football_stuff's
// charts/defense_turnaround.py::same_quarterbacks.
import { dumbbell, framed, isNarrow, t, type DumbbellRow } from '../lib/chart-theme';

export interface Unit {
  posteam: string;
  qb_name: string;
  backup: boolean;
  plays_vs: number;
  epa_vs: number;
  plays_others: number | null;
  epa_others: number | null;
}

export interface Data {
  team: string;
  minPlays: number;
  rows: Unit[];
}

export const qb = (name: string) => name.replace('.', '. ');

/** Units shown on the chart, most plays against the team first; the rest are named in the subtitle. */
export function split(data: Data) {
  const shown = data.rows
    .filter((u) => u.plays_vs >= data.minPlays && u.epa_others !== null)
    .sort((a, b) => b.plays_vs - a.plays_vs);
  const dropped = data.rows.filter((u) => !shown.includes(u));
  return { shown, dropped };
}

export function render(data: Data, width: number) {
  const { shown } = split(data);
  const plays = shown.reduce((s, u) => s + u.plays_vs, 0);
  const pooled = (k: 'epa_vs' | 'epa_others') => shown.reduce((s, u) => s + (u[k] as number) * u.plays_vs, 0) / plays;
  const rows: DumbbellRow[] = [
    ...shown.map((u) => ({
      label: `${qb(u.qb_name)}, ${u.posteam}${u.backup ? '' : ' (starter)'}`,
      start: u.epa_others as number,
      end: u.epa_vs,
    })),
    { label: `All ${plays} plays`, start: pooled('epa_others'), end: pooled('epa_vs'), key: true },
  ];
  const svg = dumbbell(rows, {
    width,
    names: ['vs every other defense', `vs ${data.team}`],
    flip: true,
    labelEnds: true,
  });
  return framed(svg, {
    x: 'Offense EPA/play (axis flipped: right = better for the defense) →',
    plotLeft: isNarrow(width) ? t.layout.marginSide : Math.round(width * t.layout.labelGutter),
  });
}
