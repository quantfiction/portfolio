# Chart guide

How charts on this site are drawn, and why. The rules come from four of my
earlier chart systems, one static-card renderer and three for dashboards and
notebooks. Where those disagreed, the newest and most tested rule won.

The values live in one file, `src/lib/chart-tokens.json`. Two themes read it:
`src/lib/chart-theme.ts` (Observable Plot, on the site) and
`charts/plotly_theme.py` (Plotly, in notebooks). Change a value there, not in a
chart.

## Before drawing

**Pick the chart from the question.**

| Question | Chart |
|---|---|
| How did it change over time? | Line. Six or more series: one or a few in focus, the rest as grey context, or small multiples |
| Series at different levels | Rebase to "% change since start" first |
| Which is biggest? | Horizontal bar, largest first; lollipops when there are many rows |
| Two values per category | Dumbbell |
| More than two values per category | Small multiples, or a heatmap for one measure across two categories |
| Many measures per row | Table |
| How far from a reference? | Signed bar |
| What is it made of? | One proportion bar (2–6 parts); a share-ranked bar (7–18) |
| Composition over time | Stacked area or a normalized stacked bar |
| Does X relate to Y? | Scatter |
| Before and after | Slope chart |

Never a pie, 3D, grouped bars or two y-axes. Two measures of different scales get
two charts.

## Text

- **The title states what the chart shows, as a finding.** "Bitcoin funding rose
  above the default on 6 of 120 days", not "Bitcoin funding". When the data
  refreshes, compute the title from it so it stays true.
- **Under the chart: the source, then the method.** Name the time zone whenever
  times or days are involved.
- **Every figure gets a "why this chart" note.** It covers the encoding and what was
  rejected.
- **No "Date" title on a time axis.** Units go in the tick labels ("10%").
- **Tick labels are never rotated.** If they don't fit, use fewer.

## Colour

- **One accent, used for meaning.** The series the title is about is the accent;
  everything else is grey.
- **Green and red mean gain and loss only.** Other signed values use a neutral
  diverging scale.
- **Text stays in the text colours.** The one exception is a series name in an end
  label, which takes its line's colour so the label and the line match. The value
  beside it stays in ink.

## Axes and grid

- **Only the value axis gets gridlines,** as dashed hairlines. The date or category
  axis gets none, and no chart gets axis lines.
- **Zero gets its own solid rule** whenever it is in range.
- **Bars start at zero. Lines fit the data,** with a little headroom and no empty
  band above the top gridline.
- **At most about six value ticks,** on round steps.
- **Dates:** ticks fall on calendar boundaries ("Sep", "Oct"), and the year appears
  once and again wherever it changes. A line spans exactly its first to last point.

## Marks

- **Lines:** the focus line is 2px with round joins; context lines are 1px grey.
- **The last point of the focus line gets a 4px dot** with a 2px ring in the
  background colour.
- **Label line ends, don't use a legend:** `BTC 4.6%`. When ends crowd, spread the
  labels apart and draw a short leader line from each label to its true point.
- **Reference lines are dotted,** so they never read as gridlines.
- **A reference label is drawn above the data, with a halo,** so a line crossing it
  never cuts through the text.
- **Numbers:** 3 significant figures and k / M / B / T. The suffix is chosen after
  rounding (never "1000M"). The sign goes before the currency ("−$2B"), and changes
  are signed ("+12%").

## Interaction

- **A crosshair snaps to the nearest date,** and one tooltip lists every series for
  that date: the date first, then values, then names.
- **The tooltip only adds detail.** The chart must make its point without it.
- **Charts load when they scroll into view and redraw when their width changes.**
  Pages without charts ship no chart code.

## Adding a chart to the site

1. **Data:** put a small pre-computed JSON file in `public/data/`, with a script in
   `scripts/` that rebuilds it.
2. **Chart:** write `src/charts/<name>.ts`, exporting `render(data, width)`, using
   the helpers in `chart-theme.ts`. Register it in `src/components/Chart.astro`.
3. **Page:** place it inside `<Figure n title why source note>` in the page.
