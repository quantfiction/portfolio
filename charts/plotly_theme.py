"""Plotly template for notebooks, matching the site's charts.

Reads the same tokens as the Observable Plot theme (src/lib/chart-tokens.json),
so a chart drafted in a notebook and the one published on the site agree.

    import plotly.io as pio
    from plotly_theme import register, focus_line, context_line
    register()                      # adds and selects the "bb" template
    fig = go.Figure([context_line(x, eth, "ETH"), focus_line(x, btc, "BTC")])

Rules the template can't enforce on its own (titles as takeaways, one accent,
end labels instead of legends) are in docs/chart-guide.md.
"""

from __future__ import annotations

import json
from pathlib import Path

import plotly.graph_objects as go
import plotly.io as pio

TOKENS = json.loads((Path(__file__).resolve().parent.parent / "src/lib/chart-tokens.json").read_text())
C, F, S, W, L = (TOKENS[k] for k in ("color", "font", "size", "stroke", "layout"))

_DASH = {"3 4": "3px,4px", "1 3": "1px,3px"}


def template() -> go.layout.Template:
    axis = dict(
        showline=False,
        zeroline=False,
        ticks="",
        tickfont=dict(family=F["mono"], size=S["tick"], color=C["inkFaint"]),
        title=dict(font=dict(family=F["mono"], size=S["tick"], color=C["inkFaint"])),
        tickangle=0,  # never rotate tick labels
    )
    return go.layout.Template(
        layout=dict(
            paper_bgcolor=C["surface"],
            plot_bgcolor=C["surface"],
            font=dict(family=F["sans"], size=S["label"], color=C["ink"]),
            colorway=[C["focus"], C["context"]],
            showlegend=False,  # label line ends instead
            margin=dict(l=L["marginLeft"], r=L["marginRight"], t=L["marginTop"], b=L["marginBottom"]),
            # Value axis: dashed hairline grid. Date/category axis: no grid.
            yaxis=dict(**axis, showgrid=True, gridcolor=C["grid"], gridwidth=W["grid"],
                       griddash=_DASH.get(W["gridDash"], "dash"), nticks=L["maxTicksY"]),
            xaxis=dict(**axis, showgrid=False),
            hovermode="x unified",
            hoverlabel=dict(bgcolor=C["surface"], bordercolor=C["grid"],
                            font=dict(family=F["mono"], size=S["tip"], color=C["ink"])),
        ),
        data=dict(scatter=[go.Scatter(line=dict(width=W["focus"], shape="linear"))]),
    )


def register(name: str = "bb") -> None:
    pio.templates[name] = template()
    pio.templates.default = name


def focus_line(x, y, name: str) -> go.Scatter:
    return go.Scatter(x=x, y=y, name=name, mode="lines",
                      line=dict(color=C["focus"], width=W["focus"]))


def context_line(x, y, name: str) -> go.Scatter:
    return go.Scatter(x=x, y=y, name=name, mode="lines",
                      line=dict(color=C["context"], width=W["context"]))


def zero_rule(fig: go.Figure) -> go.Figure:
    return fig.add_hline(y=0, line=dict(color=C["zero"], width=W["zero"]))


def reference(fig: go.Figure, y: float, label: str) -> go.Figure:
    return fig.add_hline(
        y=y, line=dict(color=C["inkDim"], width=W["reference"], dash=_DASH.get(W["referenceDash"], "dot")),
        annotation_text=label, annotation_position="top left",
        annotation_font=dict(family=F["mono"], size=S["tick"], color=C["inkDim"]),
        annotation_bgcolor=C["surface"],
    )


def end_labels(fig: go.Figure, fmt=lambda v: f"{v:.2g}") -> go.Figure:
    """Label each line at its last point: name in the series colour, value in ink."""
    for tr in fig.data:
        if not len(tr.x):
            continue
        colour = C["focus"] if tr.line.color == C["focus"] else C["inkDim"]
        fig.add_annotation(
            x=tr.x[-1], y=tr.y[-1], xanchor="left", xshift=8, showarrow=False,
            text=f"<span style='color:{colour}'>{tr.name}</span> {fmt(tr.y[-1])}",
            font=dict(family=F["mono"], size=S["endLabel"], color=C["ink"]),
        )
    return fig
