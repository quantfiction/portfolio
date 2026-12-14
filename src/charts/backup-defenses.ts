// "Defenses against backup quarterbacks": every defense with 100+ plays against
// backups, raw EPA/play allowed next to the figure adjusted for which backup and
// which offense, best adjusted first. Port of football_stuff's
// charts/defense_turnaround.py::versus_backups.
import { dumbbell, framed } from '../lib/chart-theme';

interface Row { defteam: string; plays: number; epa: number; adj_epa: number }
export interface Data { team: string; rows: Row[] }

export function render(data: Data, width: number) {
  const rows = [...data.rows]
    .sort((a, b) => a.adj_epa - b.adj_epa || a.defteam.localeCompare(b.defteam))
    .map((r) => ({ label: `${r.defteam} (${r.plays})`, start: r.epa, end: r.adj_epa, key: r.defteam === data.team }));
  const svg = dumbbell(rows, { width, names: ['raw', 'adjusted'], flip: true, compact: true });
  return framed(svg, {
    x: 'EPA/play allowed vs backups (axis flipped: right = better) →',
    plotLeft: Math.round(Math.min(110, width * 0.22)), // the compact dumbbell's gutter
  });
}
