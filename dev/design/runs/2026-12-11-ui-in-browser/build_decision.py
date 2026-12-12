#!/usr/bin/env python3
"""Build architecture-decision.html of this design run.

Usage: python3 build_decision.py  (writes architecture-decision.html next to this file)

The page has one component diagram and one sequence diagram for each use case. The style is the
default skin of the skill diagram-design, the same as dev/architecture.html.
"""
from __future__ import annotations

import math
from pathlib import Path

PAPER, INK, MUTED, SOFT, ACCENT, LINK = "#f5f5f5", "#2d3142", "#4f5d75", "#5a6580", "#bf4520", "#2e5aa8"
MONO = "'Geist Mono', ui-monospace, monospace"
SANS = "'Geist', system-ui, sans-serif"

STYLES = {  # name: (fill, stroke, dash, tag colour)
    "input": ("rgba(79,93,117,0.10)", SOFT, "", SOFT),
    "claude": ("rgba(45,49,66,0.03)", "rgba(45,49,66,0.30)", "", INK),
    "plugin": ("#ffffff", INK, "", INK),
    "focal": ("rgba(191,69,32,0.08)", ACCENT, "", ACCENT),
    "store": ("rgba(45,49,66,0.05)", MUTED, "", MUTED),
}


def label_width(text: str) -> int:
    return int(math.ceil((len(text) * 5.5 + 12) / 4) * 4)


def label(cx: float, y: float, text: str, colour: str = SOFT) -> str:
    """An arrow label on an opaque mask. y is the top of the mask."""
    w = label_width(text)
    x = int(round(cx - w / 2))
    return (
        f'<rect x="{x}" y="{y}" width="{w}" height="12" rx="2" fill="{PAPER}"/>\n'
        f'<text x="{x + w / 2:g}" y="{y + 9}" fill="{colour}" font-size="8" font-family="{MONO}" '
        f'text-anchor="middle" letter-spacing="0.06em">{text}</text>'
    )


def node(x: int, y: int, w: int, h: int, style: str, tag: str, name: str, *subs: str) -> str:
    fill, stroke, dash, tag_colour = STYLES[style]
    cx = x + w / 2
    tag_w = int(math.ceil((len(tag) * 5.0 + 10) / 4) * 4)
    dash_attr = f' stroke-dasharray="{dash}"' if dash else ""
    name_y = y + h / 2 + 4 - (6 * len(subs) if subs else 0) + (4 if len(subs) == 1 else 0)
    out = [
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="6" fill="{PAPER}"/>',
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="6" fill="{fill}" stroke="{stroke}" stroke-width="1"{dash_attr}/>',
        f'<rect x="{x + 8}" y="{y + 6}" width="{tag_w}" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.40)" stroke-width="0.8"/>',
        f'<text x="{x + 8 + tag_w / 2:g}" y="{y + 15}" fill="{tag_colour}" font-size="7" font-family="{MONO}" text-anchor="middle" letter-spacing="0.08em">{tag}</text>',
        f'<text x="{cx:g}" y="{name_y + 6:g}" fill="{INK}" font-size="12" font-weight="600" font-family="{SANS}" text-anchor="middle">{name}</text>',
    ]
    for i, sub in enumerate(subs):
        out.append(
            f'<text x="{cx:g}" y="{name_y + 21 + 13 * i:g}" fill="{MUTED}" font-size="9" font-family="{MONO}" text-anchor="middle">{sub}</text>'
        )
    return "\n".join(out)


def zone(x: int, y: int, w: int, h: int, text: str) -> str:
    lw = int(math.ceil((len(text) * 5.3 + 16) / 4) * 4)
    return (
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>\n'
        f'<rect x="{x + 16}" y="{y + 4}" width="{lw}" height="12" rx="2" fill="{PAPER}"/>\n'
        f'<text x="{x + 16 + lw / 2:g}" y="{y + 13}" fill="{SOFT}" font-size="7" font-family="{MONO}" text-anchor="middle" letter-spacing="0.14em">{text}</text>'
    )


def defs(prefix: str) -> str:
    def marker(name: str, colour: str) -> str:
        return (
            f'<marker id="{prefix}-{name}" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">'
            f'<polygon points="0 0, 8 3, 0 6" fill="{colour}"/></marker>'
        )

    return (
        "<defs>\n"
        + marker("arrow", MUTED) + "\n" + marker("arrow-accent", ACCENT) + "\n" + marker("arrow-link", LINK) + "\n"
        + f'<marker id="{prefix}-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">'
        f'<polyline points="0 0, 8 3, 0 6" fill="none" stroke="{MUTED}" stroke-width="1.2"/></marker>\n'
        "</defs>"
    )


def svg(prefix: str, width: int, height: int, title: str, desc: str, body: str) -> str:
    return (
        f'<div class="diagram-container">\n<svg viewBox="0 0 {width} {height}" xmlns="http://www.w3.org/2000/svg" role="img" '
        f'aria-labelledby="{prefix}-title {prefix}-desc">\n<title id="{prefix}-title">{title}</title>\n'
        f'<desc id="{prefix}-desc">{desc}</desc>\n{defs(prefix)}\n<rect width="100%" height="100%" fill="{PAPER}"/>\n{body}\n</svg>\n</div>'
    )


def legend(prefix: str, y: int, width: int, items: list[tuple[str, str]]) -> str:
    """items: (kind, text). kind is a node style, or call, cloud, return, async, headline."""
    out = [
        f'<line x1="40" y1="{y}" x2="{width - 40}" y2="{y}" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>',
        f'<text x="40" y="{y + 28}" fill="{MUTED}" font-size="8" font-family="{MONO}" letter-spacing="0.14em">LEGEND</text>',
    ]
    x = 120
    for kind, text in items:
        if kind in STYLES:
            fill, stroke, dash, _ = STYLES[kind]
            out.append(f'<rect x="{x}" y="{y + 18}" width="20" height="14" rx="3" fill="{fill}" stroke="{stroke}" stroke-width="1"/>')
            tx = x + 28
        else:
            colour, sw, dash, mk = {
                "call": (MUTED, 1.2, "", "arrow"),
                "cloud": (LINK, 1.2, "", "arrow-link"),
                "return": (MUTED, 1.2, "5,4", "arrow"),
                "async": (MUTED, 1.2, "5,4", "arrow-open"),
                "headline": (ACCENT, 1.4, "", "arrow-accent"),
            }[kind]
            dash_attr = f' stroke-dasharray="{dash}"' if dash else ""
            out.append(
                f'<line x1="{x}" y1="{y + 25}" x2="{x + 28}" y2="{y + 25}" stroke="{colour}" stroke-width="{sw}"{dash_attr} marker-end="url(#{prefix}-{mk})"/>'
            )
            tx = x + 36
        out.append(f'<text x="{tx}" y="{y + 28}" fill="{MUTED}" font-size="9" font-family="{SANS}">{text}</text>')
        x = tx + int(len(text) * 5.2) + 28
    return "\n".join(out)


# ---------------------------------------------------------------- components ----
def components() -> str:
    p = "components"

    def line(x1, y1, x2, y2, colour=MUTED, mk="arrow"):
        return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{colour}" stroke-width="1.2" marker-end="url(#{p}-{mk})"/>'

    def path(d, colour=MUTED, mk="arrow"):
        return f'<path d="{d}" fill="none" stroke="{colour}" stroke-width="1.2" marker-end="url(#{p}-{mk})"/>'

    body = "\n".join([
        zone(232, 32, 240, 120, "ANTHROPIC CLOUD"),
        zone(232, 168, 1008, 440, "YOUR COMPUTER"),
        zone(520, 200, 456, 384, "ONE PROCESS · beancount-mcp"),
        # arrows
        path("M 152,376 H 176 Q 184,376 184,368 V 288 Q 184,280 192,280 H 246"),
        path("M 152,408 H 176 Q 184,408 184,416 V 512 Q 184,520 192,520 H 246"),
        line(352, 240, 352, 138, LINK, "arrow-link"),
        line(456, 280, 550, 280),
        line(456, 520, 550, 520),
        line(640, 480, 640, 322),
        line(728, 280, 766, 280),
        path("M 728,300 H 740 Q 748,300 748,308 V 512 Q 748,520 756,520 H 766"),
        line(944, 280, 1038, 280),
        # labels
        label(210, 322, "CHAT"),
        label(212, 458, "CLICK"),
        label(410, 196, "I2 · YOUR LOGIN", LINK),
        label(503, 262, "I1 · STDIO"),
        label(503, 502, "I1 · HTTP"),
        label(684, 394, "SAME TOOLS"),
        label(792, 394, "I3 · TASKS"),
        label(991, 262, "I4 · COMMIT"),
        # nodes
        node(248, 72, 208, 64, "claude", "LLM", "Anthropic API", "Claude models"),
        node(32, 360, 120, 64, "input", "USER", "You", "end user"),
        node(248, 240, 208, 80, "claude", "ENTRY 1", "Claude desktop app", "chat · commands · skill", "holds your Claude login"),
        node(248, 480, 208, 80, "plugin", "ENTRY 2 · NEW", "Browser page", "plugin/ui · EUI", "holds only a page token"),
        node(552, 240, 176, 80, "focal", "I1", "MCP tools", "one contract · JSON"),
        node(552, 480, 176, 80, "plugin", "NEW", "HTTP endpoint", "127.0.0.1 · token", "Host · Origin check"),
        node(768, 240, 176, 80, "plugin", "I4", "Ledger", "write lock · bean-check", "git commit"),
        node(768, 480, 176, 80, "plugin", "I3 · NEW", "Claude task inbox", "tasks for Claude", "status for the page"),
        node(1040, 240, 168, 80, "store", "FILES", "Book directory", "*.beancount · .git"),
        legend(p, 636, 1280, [
            ("focal", "The one interface"), ("plugin", "From this plugin"), ("claude", "Claude: app or model"),
            ("store", "Data on disk"), ("call", "Local call"), ("cloud", "Call to the cloud"),
        ]),
    ])
    return svg(p, 1280, 700, "Components and interfaces",
               "You use two entry points, the Claude desktop app and a browser page; both call the same MCP tools of one beancount-mcp process, which writes the book through the ledger and keeps tasks for Claude in an inbox; only the Claude desktop app holds the Claude login.",
               body)


# ----------------------------------------------------------------- sequences ----
ACTORS = {
    "you": ("input", "USER", "You", "end user"),
    "claude": ("claude", "ENTRY 1", "Claude desktop app", "chat · your login"),
    "page": ("plugin", "ENTRY 2", "Browser page", "plugin/ui"),
    "mcp": ("focal", "I1", "beancount-mcp", "MCP tools"),
    "book": ("store", "FILES", "Book directory", "*.beancount · git"),
    "api": ("claude", "LLM", "Anthropic API", "Claude models"),
}


def sequence(prefix: str, title: str, desc: str, actors: list[str], steps: list[tuple], fragment: dict | None = None,
             activations: list[tuple] = ()) -> str:
    """steps: (src, dst, text, kind). kind: call, cloud, return, async, headline, self.
    fragment: {"op": "LOOP", "guard": "[...]", "first": i, "last": j} with step indexes.
    activations: (actor, first step index, last step index)."""
    width = 1280
    n = len(actors)
    first_cx = 128 if n == 5 else 160
    gap = (width - 2 * first_cx) // (n - 1)
    cx = {a: first_cx + gap * i for i, a in enumerate(actors)}
    order = {a: i for i, a in enumerate(actors)}

    # y of each step
    ys, y = [], 152
    for i, (_src, _dst, _text, kind) in enumerate(steps):
        if fragment and i == fragment["first"]:
            y += 48
        ys.append(y)
        y += 56 if kind == "self" else 40
        if fragment and i == fragment["last"]:
            y += 16
    bottom = y - 8

    act = {a: [] for a in actors}
    for a, i0, i1 in activations:
        act[a].append((ys[i0], ys[i1] + (24 if steps[i1][3] == "self" else 0)))

    def edge(a: str, yy: int, towards_right: bool) -> int:
        on = any(y0 <= yy <= y1 for y0, y1 in act[a])
        return cx[a] + (4 if towards_right else -4) if on else cx[a]

    out = []
    for a in actors:
        out.append(f'<line x1="{cx[a]}" y1="96" x2="{cx[a]}" y2="{bottom}" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>')
    if fragment:
        members = set()
        for i in range(fragment["first"], fragment["last"] + 1):
            members.update(steps[i][:2])
        fx = min(cx[a] for a in members) - 112
        fw = max(cx[a] for a in members) + 40 - fx
        fy = ys[fragment["first"]] - 56
        fh = ys[fragment["last"]] + 20 - fy
        out.append(f'<rect x="{fx}" y="{fy}" width="{fw}" height="{fh}" rx="4" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>')
        out.append(f'<rect x="{fx}" y="{fy}" width="40" height="16" rx="2" fill="{PAPER}" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>')
        out.append(f'<text x="{fx + 20}" y="{fy + 12}" fill="{MUTED}" font-size="8" font-family="{MONO}" text-anchor="middle" letter-spacing="0.12em">{fragment["op"]}</text>')
        out.append(f'<text x="{fx + 8}" y="{fy + 30}" fill="{MUTED}" font-size="8" font-family="{MONO}" letter-spacing="0.04em">{fragment["guard"]}</text>')
    for a in actors:
        for y0, y1 in act[a]:
            out.append(f'<rect x="{cx[a] - 4}" y="{y0}" width="8" height="{y1 - y0}" fill="rgba(45,49,66,0.06)" stroke="{MUTED}" stroke-width="0.8"/>')

    labels = []
    for (src, dst, text, kind), yy in zip(steps, ys):
        colour, sw, dash, mk = {
            "call": (MUTED, 1.2, "", "arrow"),
            "self": (MUTED, 1.2, "", "arrow"),
            "cloud": (LINK, 1.2, "", "arrow-link"),
            "return": (MUTED, 1.2, "5,4", "arrow"),
            "async": (MUTED, 1.2, "5,4", "arrow-open"),
            "headline": (ACCENT, 1.4, "", "arrow-accent"),
        }[kind]
        dash_attr = f' stroke-dasharray="{dash}"' if dash else ""
        if kind == "self":
            x0 = edge(src, yy, True)
            out.append(f'<path d="M {x0} {yy} L {cx[src] + 36} {yy} L {cx[src] + 36} {yy + 24} L {x0} {yy + 24}" fill="none" stroke="{colour}" stroke-width="{sw}" marker-end="url(#{prefix}-{mk})"/>')
            w = label_width(text)
            labels.append(label(cx[src] + 46 + w / 2, yy + 6, text, colour))
            continue
        right = order[dst] > order[src]
        x1, x2 = edge(src, yy, right), edge(dst, yy, not right)
        out.append(f'<line x1="{x1}" y1="{yy}" x2="{x2}" y2="{yy}" stroke="{colour}" stroke-width="{sw}"{dash_attr} marker-end="url(#{prefix}-{mk})"/>')
        # the label sits in the gap next to the source, so it never covers a lifeline
        neighbour = actors[order[src] + (1 if right else -1)]
        labels.append(label((cx[src] + cx[neighbour]) / 2, yy - 16, text, colour))
    out.extend(labels)
    for a in actors:
        style, tag, name, sub = ACTORS[a]
        out.append(node(cx[a] - 88, 40, 176, 56, style, tag, name, sub))

    kinds = [k for k in ("call", "cloud", "return", "async", "headline") if any(s[3] == k or (k == "call" and s[3] == "self") for s in steps)]
    names = {"call": "Call", "cloud": "Call to the cloud", "return": "Answer", "async": "No answer expected", "headline": "The result that counts"}
    out.append(legend(prefix, bottom + 24, width, [(k, names[k]) for k in kinds]))
    height = int(math.ceil((bottom + 24 + 52) / 4) * 4)
    return svg(prefix, width, height, title, desc, "\n".join(out))


UC1 = sequence(
    "uc1", "Use case 1: open the view and read the book",
    "You run the report command in the chat, the Claude desktop app gets a local URL from beancount-mcp and opens it, and the browser page loads the list of transactions with the same MCP tools.",
    ["you", "claude", "page", "mcp", "book"],
    [
        ("you", "claude", "/BEANCOUNT:REPORT", "call"),
        ("claude", "mcp", "OPEN_UI() · STDIO", "call"),
        ("mcp", "claude", "URL WITH TOKEN", "return"),
        ("claude", "page", "OPENS THE URL", "async"),
        ("page", "mcp", "GET PAGE · TOKEN", "call"),
        ("mcp", "page", "PAGE · SESSION COOKIE", "return"),
        ("page", "mcp", "LIST_TRANSACTIONS() · HTTP", "call"),
        ("mcp", "book", "READ · PARSE", "call"),
        ("book", "mcp", "ENTRIES", "return"),
        ("mcp", "page", "ROWS AS JSON", "headline"),
        ("page", "you", "LIST BUCHUNGEN", "return"),
    ],
    activations=[("mcp", 1, 2), ("mcp", 4, 5), ("mcp", 6, 9)],
)

UC2 = sequence(
    "uc2", "Use case 2: a change in the chat, and the page stays current",
    "You add a rule in the chat, beancount-mcp commits it to the book, and the open browser page finds the new version of the book and loads the list again.",
    ["you", "claude", "page", "mcp", "book"],
    [
        ("you", "claude", "ADD A RULE FOR …", "call"),
        ("claude", "you", "SHOWS THE RULE, ASKS", "return"),
        ("you", "claude", "JA", "call"),
        ("claude", "mcp", "ADD_RULE() · STDIO", "call"),
        ("mcp", "book", "LOCK · CHECK · COMMIT", "call"),
        ("book", "mcp", "COMMIT ID", "return"),
        ("mcp", "claude", "RESULT", "return"),
        ("page", "mcp", "BOOK_VERSION() · HTTP", "call"),
        ("mcp", "page", "NEW COMMIT ID", "return"),
        ("page", "mcp", "LIST_RULES() · HTTP", "call"),
        ("mcp", "page", "ROWS AS JSON", "headline"),
        ("page", "you", "LIST REGELN, UPDATED", "return"),
    ],
    fragment={"op": "LOOP", "guard": "[poll · reload if new]", "first": 7, "last": 10},
    activations=[("mcp", 3, 6)],
)

UC3 = sequence(
    "uc3", "Use case 3: write from the browser, with undo",
    "You delete a rule in the browser page, beancount-mcp checks the request and commits the change, and the page offers an undo that reverts the commit.",
    ["you", "page", "mcp", "book"],
    [
        ("you", "page", "CLICK REGEL LÖSCHEN", "call"),
        ("page", "mcp", "REMOVE_RULE() · HTTP", "call"),
        ("mcp", "mcp", "CHECK TOKEN · ORIGIN · XSRF", "self"),
        ("mcp", "book", "LOCK · CHECK · COMMIT", "call"),
        ("book", "mcp", "COMMIT ID", "return"),
        ("mcp", "page", "DONE · COMMIT ID", "headline"),
        ("page", "you", "TOAST REGEL GELÖSCHT", "return"),
        ("you", "page", "CLICK RÜCKGÄNGIG MACHEN", "call"),
        ("page", "mcp", "REVERT(COMMIT ID) · HTTP", "call"),
        ("mcp", "book", "GIT REVERT", "call"),
        ("mcp", "page", "DONE", "return"),
    ],
    fragment={"op": "OPT", "guard": "[undo]", "first": 7, "last": 10},
    activations=[("mcp", 1, 5)],
)

UC4B = sequence(
    "uc4b", "Use case 4, option B: an action that needs Claude, through the task inbox",
    "You ask in the browser page for Claude to read a receipt, the page stores a task in beancount-mcp, you start the inbox command in the chat, Claude reads the receipt with your login, asks you, writes the entry and completes the task.",
    ["you", "claude", "page", "mcp", "book"],
    [
        ("you", "page", "CLICK BELEG MIT CLAUDE LESEN", "call"),
        ("page", "mcp", "REQUEST_CLAUDE_TASK() · HTTP", "call"),
        ("you", "claude", "/BEANCOUNT:INBOX", "call"),
        ("claude", "mcp", "LIST_CLAUDE_TASKS() · STDIO", "call"),
        ("mcp", "claude", "TASK · RECEIPT", "return"),
        ("claude", "claude", "MODEL READS THE RECEIPT", "self"),
        ("claude", "you", "SHOWS THE ENTRY, ASKS", "return"),
        ("you", "claude", "JA", "call"),
        ("claude", "mcp", "ADD_TRANSACTIONS()", "call"),
        ("mcp", "book", "LOCK · CHECK · COMMIT", "call"),
        ("claude", "mcp", "COMPLETE_CLAUDE_TASK()", "call"),
        ("mcp", "page", "TASK DONE · COMMIT ID", "headline"),
    ],
    activations=[("claude", 2, 10)],
)

UC4C = sequence(
    "uc4c", "Use case 4, option C: the same action through MCP sampling (not verified)",
    "You ask in the browser page for Claude to read a receipt, beancount-mcp sends a sampling request to the Claude desktop app, you allow it in the app, the app calls the model with your login, and the page shows the proposed entry for your confirmation.",
    ["you", "claude", "page", "mcp", "book"],
    [
        ("you", "page", "CLICK BELEG MIT CLAUDE LESEN", "call"),
        ("page", "mcp", "REQUEST_CLAUDE_TASK() · HTTP", "call"),
        ("mcp", "claude", "SAMPLING/CREATEMESSAGE", "call"),
        ("claude", "you", "ALLOW THIS REQUEST?", "return"),
        ("you", "claude", "ALLOW", "call"),
        ("claude", "claude", "MODEL READS THE RECEIPT", "self"),
        ("claude", "mcp", "MODEL ANSWER", "return"),
        ("mcp", "page", "PROPOSED ENTRY", "headline"),
        ("page", "you", "PREVIEW, ASKS", "return"),
        ("you", "page", "CLICK BUCHUNG ÜBERNEHMEN", "call"),
        ("page", "mcp", "ADD_TRANSACTIONS() · HTTP", "call"),
        ("mcp", "book", "LOCK · CHECK · COMMIT", "call"),
    ],
    activations=[("mcp", 1, 7), ("claude", 2, 6)],
)

UC4D = sequence(
    "uc4d", "Use case 4, option D: the same action with an API key",
    "You ask in the browser page for Claude to read a receipt, beancount-mcp calls the Anthropic API itself with a stored API key in a loop, and the page shows the proposed entry for your confirmation.",
    ["you", "page", "mcp", "api", "book"],
    [
        ("you", "page", "CLICK BELEG MIT CLAUDE LESEN", "call"),
        ("page", "mcp", "REQUEST_CLAUDE_TASK() · HTTP", "call"),
        ("mcp", "api", "MESSAGES · API KEY", "cloud"),
        ("api", "mcp", "TOOL USE OR ANSWER", "return"),
        ("mcp", "page", "PROPOSED ENTRY", "headline"),
        ("page", "you", "PREVIEW, ASKS", "return"),
        ("you", "page", "CLICK BUCHUNG ÜBERNEHMEN", "call"),
        ("page", "mcp", "ADD_TRANSACTIONS() · HTTP", "call"),
        ("mcp", "book", "LOCK · CHECK · COMMIT", "call"),
    ],
    fragment={"op": "LOOP", "guard": "[until answer]", "first": 2, "last": 3},
    activations=[("mcp", 1, 4)],
)

HEAD = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Architecture decision: chat and browser on one MCP server</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --color-paper: #f5f5f5; --color-ink: #2d3142; --color-muted: #4f5d75; --color-accent: #bf4520;
      --font-sans: 'Geist', system-ui, sans-serif;
      --font-serif: 'Instrument Serif', 'Noto Serif', serif;
      --font-mono: 'Geist Mono', ui-monospace, monospace;
    }
    body { font-family: var(--font-sans); background: var(--color-paper); color: var(--color-ink); padding: 3rem 2rem; }
    .frame { max-width: 1320px; margin: 0 auto; }
    .diagram-container { width: 100%; overflow-x: auto; margin: 1rem 0 0.5rem; }
    .eyebrow { font-family: var(--font-mono); font-size: 0.66rem; font-weight: 500; letter-spacing: 0.18em; text-transform: uppercase; color: var(--color-muted); margin-bottom: 0.5rem; }
    h1 { font-family: var(--font-serif); font-size: clamp(1.5rem, 2.4vw + 0.75rem, 2rem); font-weight: 400; letter-spacing: -0.02em; line-height: 1.15; margin-bottom: 1rem; }
    h2 { font-family: var(--font-serif); font-size: 1.5rem; font-weight: 400; letter-spacing: -0.01em; margin: 3rem 0 0.5rem; }
    p, li { font-size: 0.9rem; line-height: 1.55; max-width: 84ch; }
    p { margin-top: 0.5rem; }
    ol, ul { margin: 0.5rem 0 0 1.25rem; }
    code { font-family: var(--font-mono); font-size: 0.82em; }
    table { border-collapse: collapse; margin-top: 1rem; font-size: 0.82rem; }
    th, td { text-align: left; vertical-align: top; padding: 0.4rem 1rem 0.4rem 0; border-bottom: 1px solid rgba(45,49,66,0.12); max-width: 44ch; }
    th { font-family: var(--font-mono); font-size: 0.68rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--color-muted); font-weight: 500; }
    .status { color: var(--color-muted); }
    svg { width: 100%; min-width: 1280px; display: block; }
    @media print { .diagram-container { overflow-x: visible; } svg { min-width: 0; } }
  </style>
</head>
<body>
  <div class="frame">
    <p class="eyebrow">Architecture decision · beancount-plugin · spec #71 · proposal</p>
    <h1>Chat and browser on one MCP server</h1>
    <p class="status">Status: proposal of the design run <code>2026-12-11-ui-in-browser</code>. The developer has decided Q1 to Q3, Q5 and Q6. All other questions are open. The tool names <code>open_ui</code>, <code>book_version</code>, <code>list_transactions</code>, <code>request_claude_task</code>, <code>list_claude_tasks</code> and <code>complete_claude_task</code> are proposals.</p>
"""

INTERFACES = """
    <table>
      <tr><th>Interface</th><th>Contract</th><th>Who calls it</th><th>Credentials</th></tr>
      <tr><td>I1 · MCP tools</td><td>The tools of <code>beancount-mcp</code> with JSON results. The one contract for both entry points.</td><td>The Claude desktop app over stdio. The browser page over HTTP on <code>127.0.0.1</code>.</td><td>stdio: none, a local child process. HTTP: a token in the URL, then a session cookie; local Host and Origin only.</td></tr>
      <tr><td>I2 · Claude login</td><td>The connection of the Claude desktop app to the Anthropic API.</td><td>Only the Claude desktop app.</td><td>Your Claude login. The plugin never sees it.</td></tr>
      <tr><td>I3 · Claude tasks</td><td>Create a task for Claude, read its status, complete it. Three tools of I1.</td><td>The browser page creates and reads. Claude lists and completes.</td><td>The same as I1.</td></tr>
      <tr><td>I4 · Book</td><td>Each write: write lock, bean-check, one git commit. Each undo: <code>revert</code>.</td><td>Only the ledger of <code>beancount-mcp</code>.</td><td>Local files.</td></tr>
    </table>
"""

OPTIONS = """
    <table>
      <tr><th>Option</th><th>You leave the browser</th><th>Credentials</th><th>New parts</th><th>Verified</th></tr>
      <tr><td>A · Handover: the page shows a prompt, you paste it into the chat</td><td>Yes, with copy and paste</td><td>Your Claude login, in the app</td><td>None</td><td>Yes</td></tr>
      <tr><td>B · Task inbox (recommended)</td><td>Yes, for one command in the chat</td><td>Your Claude login, in the app</td><td>Three tools and the command <code>/beancount:inbox</code></td><td>Yes: only existing mechanisms</td></tr>
      <tr><td>C · MCP sampling</td><td>Only to allow the request in the app</td><td>Your Claude login, in the app</td><td>A sampling request in the server</td><td>No: support in the Claude desktop app not found</td></tr>
      <tr><td>D · API key</td><td>No</td><td>A key of the Anthropic Console, stored by the plugin, with its own cost</td><td>An agent loop in the server, storage for the key</td><td>The API: yes. Cost and storage: open</td></tr>
      <tr><td>E · Claude Code CLI</td><td>No</td><td>The login of Claude Code</td><td>A child process <code>claude -p</code></td><td>No: desktop users do not have the CLI (#35)</td></tr>
    </table>
"""


def page() -> str:
    parts = [
        HEAD,
        "<h2>1. Components and interfaces</h2>",
        "<p>Two entry points, one process, one contract. The Claude desktop app and the browser page call the same MCP tools (I1). Only the Claude desktop app holds your Claude login (I2). The browser page holds only a token for the local page. Each write goes through the ledger (I4). A task for Claude goes through the inbox (I3).</p>",
        components(),
        INTERFACES,
        "<h2>2. Use case 1: open the view and read the book</h2>",
        "<p>Decided: <code>/beancount:report</code> opens the view (Q5), and a live server gives the data (Q6). Open: the same tools over HTTP (Q11), the server in the MCP process (Q12).</p>",
        UC1,
        "<h2>3. Use case 2: a change in the chat, and the page stays current</h2>",
        "<p>The chat rule stays: Claude shows the change and waits for a yes. The page asks for the version of the book and loads the data again after a change. Open: polling or a push, and the interval.</p>",
        UC2,
        "<h2>4. Use case 3: write from the browser, with undo</h2>",
        "<p>Target state for a later spec (Q7). The click is the yes. The change is one git commit, so the toast offers the undo (FL-1, ST-6). A write over HTTP needs a check against requests from other sites.</p>",
        UC3,
        "<h2>5. Use case 4: an action in the browser that needs Claude</h2>",
        "<p>Example: read a receipt. The plugin has no Claude login, so the page cannot call a model itself. The options differ in who calls the model and with which credentials.</p>",
        OPTIONS,
        "<p><strong>Option B, task inbox.</strong> The model runs in the Claude desktop app with your login. The chat rule stays. You write one command in the chat.</p>",
        UC4B,
        "<p><strong>Option C, MCP sampling.</strong> The server asks the Claude desktop app for a model answer. You allow the request in the app. Not verified: the Claude desktop app must support sampling.</p>",
        UC4C,
        "<p><strong>Option D, API key.</strong> The server calls the Anthropic API itself. You stay in the browser. The plugin stores a second secret, and each call has a cost on a second account.</p>",
        UC4D,
        "<h2>6. Recommendation</h2>",
        "<ol><li>Select one contract for tasks (I3). The page does not know who runs a task.</li><li>Start with option B as the executor, with the prompt of option A as a fallback in each task.</li><li>Test option C in one spike ticket. If the Claude desktop app supports sampling, C replaces the executor and the page does not change.</li><li>Keep option D out, until the page must work without the Claude desktop app (Q12).</li></ol>",
        "</div>\n</body>\n</html>\n",
    ]
    return "\n".join(parts)


if __name__ == "__main__":
    target = Path(__file__).with_name("architecture-decision.html")
    target.write_text(page(), encoding="utf-8")
    print(f"Wrote {target}")
