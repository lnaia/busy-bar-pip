"""Builds the pages in docs/, and docs/reference.md and docs/llms.txt for AI agents: the home page (Pip's story, from landing_template.html), the manual (every scenario
with its recording, read from the source) and the contribution guide, the code of ethics and the character licence, from their Markdown files.

    python3 tools/make_docs.py

Run tools/record.py first for a new or changed scenario. Needs nothing but Python 3.
"""
import html, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pipsrc

project = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tools = f"{project}/tools"
out = f"{project}/docs/manual.html"
dur = dict(line.split() for line in open(f"{tools}/durations.txt"))
SCENES = pipsrc.scenarios()
src = open(f"{project}/src/scenarios/shared.ts").read() + "\n".join(s["block"] for s in SCENES)
sprites = open(f"{project}/src/sprites.ts").read()

# ---- The scenarios' triggers and conditions, from the source ----
# A scenario may spread a shared set of fields ("...GARDEN"): put those fields in its place before reading it.
SPREADS = {}
for path in pipsrc.scenario_files():
    SPREADS.update(re.findall(r"^const ([A-Z_]+): Pick<[^=]+= \{(.*)\};$", open(f"{project}/{path}").read(), re.M))
body = re.sub(r"\.\.\.([A-Z_]+),", lambda m: SPREADS[m.group(1)] + "," if m.group(1) in SPREADS else m.group(0), src)
meta = {}
starts = [(m.start(), m.group(1)) for m in re.finditer(r'id: "([a-z0-9-]+)"', body)]
for i, (pos, sid) in enumerate(starts):
    head = body[pos:starts[i + 1][0] if i + 1 < len(starts) else len(body)]
    head = head[:head.index("frames")]
    get = lambda key: (re.search(rf"\b{key}: ([^\n]+?),?(?:\s+\w+:|\s*$)", head) or [None, None])[1]
    lst = lambda v: [] if v is None else (["night", "party", "xmas"] if v.strip().startswith("DAY") else re.findall(r'"([a-z-]+)"', v))
    colour = re.search(r"clock: ([A-Z_]+)", head)
    meta[sid] = {
        "on": "hourly" if "...GARDEN" in head else "idle" if "...SANTA_DAY" in head else re.search(r'on: "([^"]+)"', head).group(1),
        "if": ["xmas"] if "...SANTA_DAY" in head else lst((re.search(r"\bif: (\[[^\]]*\]|DAY)", head) or [None, None])[1]),
        "unless": ["night"] if "...SANTA_DAY" in head else ["xmas"] if "...GARDEN" in head else lst((re.search(r"\bunless: (\[[^\]]*\]|DAY)", head) or [None, None])[1]),
        "weight": (re.search(r"weight: (\d+)", head) or [None, None])[1],
        "clock": colour.group(1) if colour else None,
        "sets": lst((re.search(r"\bsets: (\[[^\]]*\])", head) or [None, None])[1]),
        "effect": (re.search(r'effect: "([a-z:]+)"', head) or [None, None])[1],
        "layout": [k for k in ["bare", "wide", "corner", "yields"] if re.search(rf"\b{k}: true", head)],
    }
# The clock colours: the shared ones, and any a scenario file declares for itself.
colours = dict(re.findall(r'const ([A-Z_]+) = "(#[0-9A-F]{6})FF";', src + "".join(open(f"{project}/{path}").read() for path in pipsrc.scenario_files())))

# A scenario's description and its group are comments next to it in src/scenarios/: "// about:" and "// group:".
TEXT = {x["id"]: x["about"] for x in SCENES if x["about"]}
GROUPS = pipsrc.groups()

missing = [s for s in meta if s not in TEXT or not any(s in g[2] for g in GROUPS)]
assert not missing, f"no // about: or // group: comment for {missing}"


def pool_weight(sid):
    m = meta[sid]
    same = [s for s, x in meta.items() if x["on"] == m["on"] and x["if"] == m["if"] and x["unless"] == m["unless"]]
    if len(same) < 2:
        return None
    total = sum(int(meta[s]["weight"] or 1) for s in same)
    w = int(m["weight"] or 1)
    return f"{w} of {total} ({round(100 * w / total)}%)"


def card(sid):
    m = meta[sid]
    assert os.path.exists(f"{project}/docs/gifs/{sid}.gif"), f"no recording for {sid}: run tools/record.py {sid}"
    cond = [f"{f}" for f in m["if"]] + [f"not {f}" for f in m["unless"]]
    rows = [("Trigger", f"<code>{html.escape(m['on'])}</code>"), ("Condition", html.escape(", ".join(cond) or "none")),
            ("Length", f"{int(dur[sid]) / 1000:.1f} s")]
    if pool_weight(sid):
        rows.append(("Chance", pool_weight(sid)))
    if m["clock"] in colours:
        c = colours[m["clock"]]
        rows.append(("Clock colour", f'<span class="sw" style="background:{c}"></span><code>{c}</code>'))
    dl = "".join(f"<dt>{k}</dt><dd>{v}</dd>" for k, v in rows)
    return f"""<article class="card">
  <img src="gifs/{sid}.gif" alt="{sid}" width="576" height="128" loading="lazy">
  <h3><code>{sid}</code></h3>
  <p>{html.escape(TEXT[sid])}</p>
  <dl>{dl}</dl>
</article>"""


sections = ""
for title, intro, ids in GROUPS:
    sections += f"<h2>{title}</h2>\n" + (f"<p>{html.escape(intro)}</p>\n" if intro else "") + '<div class="cards">' + "\n".join(card(s) for s in ids) + "</div>\n"


# ---- The sprites, from the source, for the expressions sheet ----
def table(name):
    block = sprites[sprites.index(f"export const {name}"):]
    block = block[block.index("= {") + 2:block.index("\n};") + 2]
    block = re.sub(r"//[^\n]*", "", block)
    block = re.sub(r"(\{|,)\s*([A-Za-z_][A-Za-z0-9_]*)\s*:", r'\1 "\2":', block)
    block = re.sub(r",\s*([}\]])", r"\1", block)
    return json.loads(block)


data = {k: table(k) for k in ["PALETTE", "EYES", "PUPILS", "MOUTHS", "LOOK", "ARMS", "PROPS", "WEAR"]}
season = open(f"{project}/src/season.ts").read()
data["WEARS"] = json.loads(re.search(r"const WEARS = (\[[^\]]+\]);", season).group(1))
data["DECOR"] = json.loads(re.search(r"const DECOR: [^=]+= (\[.+\]);", season).group(1))
data["HEAD"] = json.loads(re.search(r"export const HEAD = (\[[^\]]+\])", sprites).group(1))
data["FEET"] = json.loads(re.search(r"export const FEET = (\[[^\]]+\])", sprites).group(1))
uses = dict(re.findall(r'^\s+([A-Z]): "#[0-9A-F]{6}", // (.+)$', sprites, re.M))

NAV = '<a href="index.html">Pip</a><a href="manual.html">Manual</a><a href="scenarios.html">Scenarios</a><a href="ai.html">Build with AI</a><a href="reference.html">Reference</a><a href="contributing.html">Contributing</a><a href="ethics.html">Code of ethics</a><a href="character-licence.html">Character licence</a><a href="https://github.com/lnaia/busy-bar-pip">Source</a>'
PAGE = open(f"{tools}/manual_template.html").read()
act_rows = []
actions_src = open(f"{project}/src/actions.ts").read()
for m in re.finditer(r"/\*\*((?:[^*]|\*(?!/))*)\*/\nexport (?:const|function) (\w+)(?: = )?(\([^)]*\))", actions_src):
    used = [x["id"] for x in SCENES if re.search(rf"\b{m.group(2)}\(", x["block"])]
    text = " ".join(l.strip(" *") for l in m.group(1).split("\n")).strip()
    act_rows.append(f"  <tr><td><code>{m.group(2)}{html.escape(m.group(3))}</code></td><td>{re.sub(r"`([^`]+)`", r"<code>\1</code>", html.escape(text))}</td><td>{', '.join(f'<code>{u}</code>' for u in used) or 'only through helpers'}</td></tr>")
used = [x["id"] for x in SCENES if re.search(r"\bblink\(", x["block"])]
act_rows.append(f"  <tr><td><code>blink()</code></td><td>One blink.</td><td>{', '.join(f'<code>{u}</code>' for u in used) or 'only through helpers'}</td></tr>")
page = (PAGE.replace("__COUNT__", str(len(meta))).replace("__SECTIONS__", sections).replace("__ACTIONS__", "\n".join(act_rows)).replace("__NACTIONS__", str(len(act_rows))).replace("__REST__", str(len(meta) - 5)).replace("__NAV__", NAV)
        .replace("__DATA__", json.dumps(data)).replace("__USES__", json.dumps(uses)))
open(out, "w").write(page)
print(out, len(meta), "scenarios", len(page) // 1024, "KiB")

# ---- The home page: Pip's story, hand-written in landing_template.html ----
landing = open(f"{tools}/landing_template.html").read().replace("__NAV__", NAV.replace('<a href="index.html">', '<a href="index.html" aria-current="page">'))
for gif in re.findall(r'src="gifs/([a-z0-9-]+)\.gif"', landing):
    assert os.path.exists(f"{project}/docs/gifs/{gif}.gif"), f"the home page shows {gif}.gif, which is not recorded"
open(f"{project}/docs/index.html", "w").write(landing)
print("docs/index.html")


# ---- The Markdown documents, as pages. A small converter: headings, paragraphs, lists, code, bold, links ----
LINKS = {"./docs/reference.md": "reference.html", "./AGENTS.md": "ai.html", "../AGENTS.md": "ai.html", "./CODE_OF_ETHICS.md": "ethics.html", "./PIP_CHARACTER_LICENSE.md": "character-licence.html", "./CONTRIBUTING.md": "contributing.html"}
REPO = "https://github.com/lnaia/busy-bar-pip/blob/main/"


def inline(text):
    text = html.escape(text, quote=False)
    text = re.sub(r"`([^`]+)`", r"<code>\1</code>", text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", text)

    def link(m):
        url = m.group(2)
        base, _, frag = url.partition("#")
        url = LINKS.get(base, REPO + base[2:] if base.startswith("./") else base) + ("#" + frag if frag else "")
        return f'<a href="{url}">{m.group(1)}</a>'

    return re.sub(r"\[([^\]]+)\]\(([^)]+)\)", link, text)


def markdown(src):
    out, para, lst, code = [], [], None, None

    def flush():
        nonlocal para, lst
        if para:
            out.append("<p>" + inline(" ".join(para)) + "</p>")
            para = []
        if lst:
            start = f' start="{lst[2]}"' if lst[0] == "ol" and lst[2] != "1" else ""
            out.append(f"<{lst[0]}{start}>" + "".join(f"<li>{inline(i)}</li>" for i in lst[1]) + f"</{lst[0]}>")
            lst = None

    for line in src.split("\n"):
        if code is not None:
            if line.strip().startswith("```"):
                out.append("<pre><code>" + html.escape("\n".join(code)) + "</code></pre>")
                code = None
            else:
                code.append(line.strip() if not line.startswith("   ") else line[3:])
            continue
        if line.strip().startswith("```"):
            flush()
            code = []
            continue
        if line.strip().startswith("<!--"):
            continue
        if line.startswith("|"):
            flush()
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if all(re.fullmatch(r":?-+:?", c) for c in cells):
                continue
            tag = "td" if out and out[-1].startswith("<tr>") else "th"
            if tag == "th":
                out.append("<table>")
            out.append("<tr>" + "".join(f"<{tag}>{inline(c)}</{tag}>" for c in cells) + "</tr>")
            continue
        if out and out[-1].startswith("<tr>"):
            out.append("</table>")
        m = re.match(r"(#{1,4}) (.+)", line)
        item = re.match(r"\s*(?:[-*]|(\d+)\.) (.+)", line)
        if m:
            flush()
            out.append(f"<h{len(m.group(1))}>{inline(m.group(2))}</h{len(m.group(1))}>")
        elif item:
            kind = "ol" if item.group(1) else "ul"
            if para or (lst and lst[0] != kind):
                flush()
            lst = lst or (kind, [], item.group(1))
            lst[1].append(re.sub(r"^\[ \] ", "&#9744; ", item.group(2)))
        elif line.strip() == "":
            if not lst or not line.startswith(" "):
                flush()
        elif lst and line.startswith("  "):
            lst[1][-1] += " " + line.strip()
        else:
            para.append(line.strip())
    flush()
    if out and out[-1].startswith("<tr>"):
        out.append("</table>")
    return "\n".join(out)


# ---- The reference: every name a scenario can use, from the source ----
def block_of(text, start, end):
    a = text.index(start)
    return text[a:text.index(end, a)]


engine = open(f"{project}/src/engine.ts").read()
actions = open(f"{project}/src/actions.ts").read()
flags_ts = open(f"{project}/src/flags.ts").read()
FLAG_TEXT = {
    "odd-hour": "The hour is odd. Set by the app", "even-hour": "The hour is even. Set by the app",
    "garden-new": "No garden is planted yet", "garden-growing": "Garden days 0 to 2", "garden-bloom": "Garden days 3 to 5",
    "garden-decay": "Garden days 6 to 8", "garden-boost": "A gift can still speed today's growth", "gardening": "A garden visit is playing (set by those scenarios through `sets`)",
    "holiday": "1 to 25 December with the Holiday season setting on", "advent": "1 to 24 December in the season", "xmas": "25 December in the season",
    "dress-up": "Pip has not yet put on today's holiday costume", "playing": "A play scenario with friends is running (set through `sets`)", "picnic": "The picnic is running", "frog": "The frog is on stage", "bunny": "The ball game is running", "bugs": "The butterfly and the ladybird are on stage",
    "born": "Pip has hatched: the birth has played once on this BUSY Bar",
    "new-year-eve": "31 December", "new-year-day": "1 January",
    "party": "The companion says a party is on", "away": "The companion says nobody is at the computer",
}
ref = ["# Pip reference", "",
       "Every name a scenario can use. Generated from `src/` by `tools/make_docs.py`: do not edit by hand. The step-by-step recipe is in [AGENTS.md](../AGENTS.md).", "",
       "## The display", "",
       "- 72x16 pixels. x grows to the right, y grows down, 0,0 is the top-left pixel.",
       "- The stage is x 0 to 23. The clock is centred at x 48 and covers about x 26 to 70.",
       "- Pip is 9 wide and 8 high and stands at x 5, y 8 (its top-left corner). A frame's `x` and `y` are offsets from there. Arms add one pixel on each side, a costume up to 3 rows above.",
       "- A prop's `x` and `y` are display pixels of its top-left corner. From x 24 on it is drawn over the clock.",
       "- In a `wide` or `corner` scenario the clock is small in the top-right corner: nothing may enter x 50 and up, y 0 to 9. Pip's offset stays at 36 or less.", "",
       "## Scenario fields", "", "| Field | Meaning |", "| --- | --- |"]
for m in re.finditer(r"  /\*\*?((?:[^*]|\*(?!/))*)\*/\n  (\w+)\??:", block_of(engine, "export type Scenario", "\n};")):
    text = " ".join(l.strip(" *") for l in m.group(1).split("\n")).strip()
    if "- \"idle\"" not in text:
        ref.append(f"| `{m.group(2)}` | {text} |")
ref += ["| `id` | A unique name, lower-case letters, digits and hyphens |", "| `on` | The trigger, below |", "| `frames` | The frames, in order |", "",
        "## Frame fields", "", "| Field | Meaning |", "| --- | --- |"]
for m in re.finditer(r"  /\*\*?((?:[^*]|\*(?!/))*)\*/\n  (\w+)\??:", block_of(engine, "export type Frame", "\n};")):
    ref.append(f"| `{m.group(2)}` | {' '.join(l.strip(' *') for l in m.group(1).split(chr(10))).strip()} |")
ref += ["| `y` | Pip's vertical offset. Negative is up |", "", "## Triggers (`on`)", "", "| Trigger | Starts the scenario when |", "| --- | --- |"]
for name, text in re.findall(r'^\s+\* - (".+?"(?:, ".+?")*): (.+?);?\.?$', engine, re.M):
    ref.append(f"| `{name.replace(chr(34), '')}` | {text.rstrip(';.')} |")
ref += ["", "## Flags (`if`, `unless`, `sets`)", "", "| Flag | Set when |", "| --- | --- |"]
for name, frm, to, days in re.findall(r'^\s+"?([a-z-]+)"?: \{ from: "([0-9:]+)", to: "([0-9:]+)"(?:, days: (\[[^\]]+\]))? \}', flags_ts, re.M):
    ref.append(f"| `{name}` | From {frm} to {to}" + (f", on the nights that start on weekdays {days} (0 is Sunday)" if days else "") + " |")
for name in re.findall(r'"([a-z-]+)"', flags_ts[flags_ts.index("export type FlagName"):]):
    ref.append(f"| `{name}` | {FLAG_TEXT[name]} |")
ref += ["", "## Effects (`effect`)", "", "| Effect | When the scenario ends |", "| --- | --- |",
        "| `garden:plant` | The garden is planted today |", "| `garden:grow` | A growing garden ages by a day, once a day |", "| `holiday:dressed` | Pip has today's holiday costume on |", "| `birth:born` | Pip has hatched, and the birth does not play again |",
        "", "## Actions (`src/actions.ts`)", "", "Each returns frames, to spread into a scenario's `frames`.", "", "| Action | Does |", "| --- | --- |"]
for m in re.finditer(r"/\*\*((?:[^*]|\*(?!/))*)\*/\nexport (?:const|function) (\w+)(?: = )?(\([^)]*\))", actions):
    ref.append(f"| `{m.group(2)}{m.group(3)}` | {' '.join(l.strip(' *') for l in m.group(1).split(chr(10))).strip()} |")
for name, sig in re.findall(r"^export const (blink) = (\([^)]*\))", actions, re.M):
    ref.append(f"| `{name}{sig}` | One blink. |")
ref += ["", "## Faces and arms", "",
        "| Field | Names |", "| --- | --- |",
        "| `eyes` | " + ", ".join(f"`{k}`" for k in data["EYES"]) + " |", "| `mouth` | " + ", ".join(f"`{k}`" for k in data["MOUTHS"]) + " |",
        "| `look` | " + ", ".join(f"`{k}`" for k in data["LOOK"]) + " (only eyes with pupils: " + ", ".join(f"`{k}`" for k in data["PUPILS"]) + ") |",
        "| `arm`, `armLeft` | " + ", ".join(f"`{k}`" for k in data["ARMS"]) + " |",
        "| `wear` | `none`, `today` (the day's holiday costume), " + ", ".join(f"`{k}`" for k in data["WEAR"]) + " |", "",
        "## Colours", "", "A sprite row is a string, one letter per pixel; `.` is empty.", "", "| Letter | Colour | Used for |", "| --- | --- | --- |"]
for k, v in data["PALETTE"].items():
    ref.append(f"| `{k}` | `{v}` | {uses.get(k, '')} |")
ref += ["", "## Sprites (`at(name, x, y)`)", "", "| Sprite | Width | Height |", "| --- | --- | --- |"]
for k, rows in data["PROPS"].items():
    ref.append(f"| `{k}` | {max(len(r) for r in rows)} | {len(rows)} |")
ref += ["", "## Scenarios", "", "| Scenario | Trigger | Condition | File | What happens |", "| --- | --- | --- | --- | --- |"]
for x in SCENES:
    m = meta[x["id"]]
    cond = ", ".join(m["if"] + [f"not {f}" for f in m["unless"]]) or "none"
    ref.append(f"| `{x['id']}` | `{m['on']}` | {cond} | `{x['file']}` | {x['about']} |")
open(f"{project}/docs/reference.md", "w").write("\n".join(ref) + "\n")
print("docs/reference.md")

# ---- For agents that arrive at the site ----
SITE = "https://lnaia.github.io/busy-bar-pip/"
RAW = "https://raw.githubusercontent.com/lnaia/busy-bar-pip/main/"
open(f"{project}/docs/llms.txt", "w").write(f"""# Pip

> Pip is a small character who lives next to the clock on a BUSY Bar (a 72x16 pixel desk display). What Pip does is data: a scenario is a list of frames in a TypeScript file. This file points an AI agent at what it needs to write one.

## Read first

- [Working on Pip]({RAW}AGENTS.md): the recipe for adding a scenario, the display rules and the checks to run
- [Reference]({SITE}reference.md): every sprite, face, action, trigger, flag and effect, generated from the source
- [Code of ethics]({RAW}CODE_OF_ETHICS.md): what Pip is never used for. A condition of every contribution

## Also

- [Contributing]({RAW}CONTRIBUTING.md): what makes a scenario, and the pull request checklist
- [Character licence]({RAW}PIP_CHARACTER_LICENSE.md): how Pip may be used elsewhere
- [Manual]({SITE}manual.html): every scenario with a recording
""")
print("docs/llms.txt")

DOC = open(f"{tools}/doc_template.html").read()
agents = open(f"{project}/AGENTS.md").read()
agents = agents[agents.index("<!-- pip:start -->"):agents.index("<!-- pip:end -->")]
for name, page_name, title in [("docs/reference.md", "reference.html", "Pip reference"), ("CONTRIBUTING.md", "contributing.html", "Contributing to Pip"), ("CODE_OF_ETHICS.md", "ethics.html", "Pip's code of ethics"),
                               ("PIP_CHARACTER_LICENSE.md", "character-licence.html", "Pip character licence")]:
    body = markdown(open(f"{project}/{name}").read())
    open(f"{project}/docs/{page_name}", "w").write(DOC.replace("__TITLE__", title).replace("__NAV__", NAV).replace("__BODY__", body))
    print(f"docs/{page_name}")
open(f"{project}/docs/ai.html", "w").write(DOC.replace("__TITLE__", "Build with AI").replace("__NAV__", NAV).replace("__BODY__", markdown(agents)))
print("docs/ai.html")

# ---- Every scenario on one page, in detail ----
TRIGGER_TEXT = {
    "idle": "Idle: one of the scenarios that take turns while nothing else is happening", "rest": "The pause between two idle scenarios",
    "launch": "The app starts", "hour": "Every hour, on the hour", "hourly": "Once an hour, at a minute drawn at random",
    "dress": "After whatever scenario ends first, while the day's costume is not on yet", "button:start": "The Start button is pressed",
    "button:ok": "The wheel's button is pressed", "wheel": "The wheel is turned", "cue": "The companion program asks for it",
}
WINDOW_TEXT = {"night": "It is night, 22:00 to 07:00", "morning": "It is morning, 07:00 to 12:00", "camping": "It is a camping night: Friday or Saturday from 22:00 to 07:00, or the companion says so"}
EFFECT_TEXT = {"garden:plant": "The garden is planted today", "garden:grow": "A growing garden ages by a day, once a day", "holiday:dressed": "Pip has today's holiday costume on",
               "birth:born": "Pip has hatched, and the birth does not play again"}
LAYOUT_TEXT = {"bare": "The small garden and the day's decoration are hidden while it plays", "wide": "The whole display is the stage, with the clock small in the top-right corner",
               "corner": "The clock is small in the top-right corner", "yields": "The next minute's scenario may cut it short"}
flag_words = lambda f: re.sub(r"`([^`]+)`", r"<code>\1</code>", html.escape(WINDOW_TEXT.get(f) or FLAG_TEXT[f]))


def detail(x):
    sid, m = x["id"], meta[x["id"]]
    on = m["on"]
    rows = [("Starts when", html.escape("The clock shows " + on[5:] if on.startswith("time:") else TRIGGER_TEXT[on]) + f" (<code>{html.escape(on)}</code>)")]
    if m["if"]:
        rows.append(("Only if", "<br>".join(f"{flag_words(f)} (<code>{f}</code>)" for f in m["if"])))
    if m["unless"]:
        rows.append(("Never while", "<br>".join(f"{flag_words(f)} (<code>{f}</code>)" for f in m["unless"])))
    rows.append(("Length", f"{int(dur[sid]) / 1000:.1f} seconds"))
    if on in ("idle", "rest"):
        rows.append(("Turn", "Shares its turn with the other scenarios of this kind that fit at the moment: each plays once, in a shuffled order, before any repeats"))
    elif pool_weight(sid):
        rows.append(("Chance", pool_weight(sid) + " among the scenarios with the same trigger and conditions"))
    if m["clock"] in colours:
        c = colours[m["clock"]]
        rows.append(("Clock", "Hidden: black on black, the time is not shown" if c == "#000000" else f'<span class="sw" style="background:{c}"></span><code>{c}</code>'))
    if m["layout"]:
        rows.append(("Display", "<br>".join(LAYOUT_TEXT[k] for k in m["layout"])))
    if m["sets"]:
        rows.append(("While it plays", "Sets " + ", ".join(f"<code>{f}</code>" for f in m["sets"])))
    if m["effect"]:
        rows.append(("When it ends", html.escape(EFFECT_TEXT[m["effect"]]) + f" (<code>{m['effect']}</code>)"))
    needs = on == "cue" or any(f in ("party", "away") for f in m["if"])
    rows.append(("Companion", "Needed: without the companion program it never plays" if needs else "Not needed"))
    rows.append(("Source", f'<a href="{REPO}{x["file"]}#L{x["line"]}"><code>{x["file"]}</code>, line {x["line"]}</a>'))
    dl = "".join(f"<dt>{k}</dt><dd>{v}</dd>" for k, v in rows)
    return f"""<article class="scn" id="{sid}">
  <img src="gifs/{sid}.gif" alt="Recording of {sid}" width="576" height="128" loading="lazy">
  <h3><a href="#{sid}"><code>{sid}</code></a></h3>
  <p>{html.escape(TEXT[sid])}</p>
  <dl>{dl}</dl>
</article>"""


by_id = {x["id"]: x for x in SCENES}
index_rows, sections_all = [], ""
for title, intro, ids in GROUPS:
    anchor = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    index_rows.append(f'<li><a href="#g-{anchor}">{html.escape(title)}</a> ({len(ids)}): ' + ", ".join(f'<a href="#{i}"><code>{i}</code></a>' for i in ids) + "</li>")
    sections_all += f'<h2 id="g-{anchor}">{html.escape(title)}</h2>\n' + (f"<p>{html.escape(intro)}</p>\n" if intro else "") + "\n".join(detail(by_id[i]) for i in ids) + "\n"
total_s = sum(int(dur[i]) for i in meta) / 1000
scn_body = f"""<style>
  .scn {{ background: #1a1d23; border: 1px solid #2a2e36; border-radius: 8px; padding: 14px; margin: 0 0 18px; }}
  .scn img {{ width: 100%; height: auto; display: block; border-radius: 4px; background: #000; image-rendering: pixelated; }}
  .scn h3 a {{ color: inherit; text-decoration: none; }}
  .scn dd a, .toc a {{ color: #8CCBF2; text-decoration: none; }}
  .scn dl {{ gap: 6px 18px; }}
  .toc {{ padding-left: 18px; }}
</style>
<h1>Every scenario</h1>
<p class="sub">All {len(meta)} scenarios Pip can play, {total_s / 60:.0f} minutes of animation in total, each with its recording, what starts it and what it depends on. Generated from the source, so it is always complete. The <a href="manual.html" style="color:#8CCBF2">manual</a> explains how the pieces work together.</p>
<h2>Index</h2>
<ul class="toc">
{chr(10).join(index_rows)}
</ul>
{sections_all}"""
open(f"{project}/docs/scenarios.html", "w").write(DOC.replace("__TITLE__", "Pip: every scenario").replace("__NAV__", NAV).replace("__BODY__", scn_body))
print("docs/scenarios.html")
open(f"{project}/docs/.nojekyll", "w").write("")
