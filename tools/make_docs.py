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
    lst = lambda v: [] if v is None else (["night", "xmas"] if v.strip().startswith("DAY") else re.findall(r'"([a-z-]+)"', v))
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

# ---- The site's menu: one bar on every page, fixed to the top while the page scrolls ----
MENU_GROUPS = [
    ("What Pip does", [("manual.html", "The manual", "How Pip works, piece by piece"), ("scenarios.html", "Every scenario", "Each one with its recording"),
                       ("timeline.html", "A day with Pip", "What happens, hour by hour")]),
    ("Make a scenario", [("ai.html", "Build with AI", "The recipe an AI agent follows"), ("reference.html", "Reference", "Every sprite, face, trigger and flag"),
                         ("contributing.html", "Contributing", "How to send a scenario")]),
    ("The rules", [("ethics.html", "Code of ethics", "What Pip is never used for"), ("character-licence.html", "Character licence", "How Pip may be used")]),
]
MENU_STYLE = """<style>
  html { scroll-padding-top: 68px; }
  nav.pm { position: sticky; top: 0; z-index: 50; display: flex; flex-wrap: wrap; align-items: center; gap: 2px 6px; margin: 0; padding: 8px max(16px, calc((100% - 1288px) / 2 + 20px));
    background: rgba(18, 23, 51, .94); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); border-bottom: 1px solid #2c356b;
    font: 15px/1.3 ui-rounded, "SF Pro Rounded", "Nunito", system-ui, -apple-system, "Segoe UI", sans-serif; color: #E9EDFF; }
  nav.pm a { color: inherit; text-decoration: none; margin: 0; }
  nav.pm .pm-home { display: flex; align-items: center; gap: 8px; font-weight: 800; font-size: 18px; padding: 6px 12px 6px 4px; margin-right: 6px; }
  nav.pm .pm-home i { width: 14px; height: 14px; border-radius: 5px 5px 4px 4px; background: #8CCBF2; display: inline-block; }
  nav.pm details { position: relative; }
  nav.pm summary { list-style: none; cursor: pointer; padding: 7px 12px; border-radius: 8px; user-select: none; white-space: nowrap; }
  nav.pm summary::-webkit-details-marker { display: none; }
  nav.pm summary::after { content: ""; display: inline-block; width: 6px; height: 6px; margin: 0 0 3px 8px; border-right: 2px solid currentColor; border-bottom: 2px solid currentColor; transform: rotate(45deg); opacity: .7; }
  nav.pm summary:hover, nav.pm details[open] summary, nav.pm .pm-src:hover { background: #26306a; }
  nav.pm summary.pm-here { color: #8CCBF2; }
  nav.pm .pm-menu { position: absolute; top: calc(100% + 8px); left: 0; min-width: 270px; max-height: 70vh; overflow-y: auto; padding: 6px; border-radius: 12px;
    background: #1c2348; border: 1px solid #2c356b; box-shadow: 0 14px 34px rgba(0, 0, 0, .45); }
  nav.pm .pm-menu a { display: block; padding: 8px 12px; border-radius: 8px; font-weight: 600; }
  nav.pm .pm-menu a small { display: block; font-weight: 400; font-size: 13px; color: #aab3de; }
  nav.pm .pm-menu a:hover { background: #26306a; }
  nav.pm .pm-menu a[aria-current] { color: #8CCBF2; }
  nav.pm .pm-page .pm-menu { left: auto; right: 0; }
  nav.pm .pm-space { flex: 1; }
  nav.pm .pm-src { padding: 7px 12px; border-radius: 8px; white-space: nowrap; }
  nav.pm a:focus-visible, nav.pm summary:focus-visible { outline: 2px solid #FFD966; outline-offset: 2px; }
  @media (max-width: 640px) { nav.pm details { position: static; } nav.pm .pm-menu, nav.pm .pm-page .pm-menu { left: 8px; right: 8px; top: calc(100% + 6px); min-width: 0; } nav.pm .pm-space { display: none; } }
</style>"""
MENU_SCRIPT = """<script>
(() => {
  const menus = Array.from(document.querySelectorAll("nav.pm details"));
  const closeAll = (keep) => menus.forEach((d) => { if (d !== keep) d.open = false; });
  menus.forEach((d) => d.addEventListener("toggle", () => { if (d.open) closeAll(d); }));
  document.addEventListener("click", (e) => { if (!e.target.closest("nav.pm details") || e.target.closest(".pm-menu a")) closeAll(null); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAll(null); });
})();
</script>"""


def site_menu(current, on_page=()):
    """The menu for the page `current` (its file name). `on_page`: (anchor, label) pairs for a last group, "On this page"."""
    out = [MENU_STYLE, '<nav class="pm" aria-label="Site">', f'<a class="pm-home" href="index.html"{" aria-current=" + chr(34) + "page" + chr(34) if current == "index.html" else ""}><i></i>Pip</a>']
    for title, links in MENU_GROUPS:
        here = any(href == current for href, _, _ in links)
        items = "".join(f'<a href="{href}"{" aria-current=" + chr(34) + "page" + chr(34) if href == current else ""}>{label}<small>{note}</small></a>' for href, label, note in links)
        out.append(f'<details><summary{" class=" + chr(34) + "pm-here" + chr(34) if here else ""}>{title}</summary><div class="pm-menu">{items}</div></details>')
    out.append('<span class="pm-space"></span>')
    if on_page:
        out.append('<details class="pm-page"><summary>On this page</summary><div class="pm-menu">' + "".join(f'<a href="{a}">{html.escape(label)}</a>' for a, label in on_page) + "</div></details>")
    out.append('<a class="pm-src" href="https://github.com/lnaia/busy-bar-pip">Source</a>')
    out.append("</nav>")
    return "\n".join(out) + "\n" + MENU_SCRIPT

PAGE = open(f"{tools}/manual_template.html").read()
act_rows = []
actions_src = open(f"{project}/src/actions.ts").read()
for m in re.finditer(r"/\*\*((?:[^*]|\*(?!/))*)\*/\nexport (?:const|function) (\w+)(?: = )?(\([^)]*\))", actions_src):
    used = [x["id"] for x in SCENES if re.search(rf"\b{m.group(2)}\(", x["block"])]
    text = " ".join(l.strip(" *") for l in m.group(1).split("\n")).strip()
    act_rows.append(f"  <tr><td><code>{m.group(2)}{html.escape(m.group(3))}</code></td><td>{re.sub(r"`([^`]+)`", r"<code>\1</code>", html.escape(text))}</td><td>{', '.join(f'<code>{u}</code>' for u in used) or 'only through helpers'}</td></tr>")
used = [x["id"] for x in SCENES if re.search(r"\bblink\(", x["block"])]
act_rows.append(f"  <tr><td><code>blink()</code></td><td>One blink.</td><td>{', '.join(f'<code>{u}</code>' for u in used) or 'only through helpers'}</td></tr>")
page = (PAGE.replace("__COUNT__", str(len(meta))).replace("__SECTIONS__", sections).replace("__ACTIONS__", "\n".join(act_rows)).replace("__NACTIONS__", str(len(act_rows))).replace("__NAV__", site_menu("manual.html", [('#holiday', 'Holiday'), ('#garden', 'Garden'), ('#triggers', 'Triggers'), ('#faces-h', 'Faces'), ('#behaviours', 'Actions'), ('#alone', 'When nobody is around'), ('#replay', 'Replay on the emulator'), ('#left-out', 'Not verified')]))
        .replace("__DATA__", json.dumps(data)).replace("__USES__", json.dumps(uses)))
open(out, "w").write(page)
print(out, len(meta), "scenarios", len(page) // 1024, "KiB")

# ---- The home page: Pip's story, hand-written in landing_template.html ----
landing = open(f"{tools}/landing_template.html").read().replace("__NAV__", site_menu("index.html"))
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
    "alone": "Nobody has pressed a button or turned the wheel for two hours. The app's start counts as a press",
    "missed": "Nobody pressed anything for six hours. It stays set until the welcome back has played",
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
ref += ["| `id` | A unique name, lower-case letters, digits and hyphens |", "| `on` | The trigger, below |", "",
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
    open(f"{project}/docs/{page_name}", "w").write(DOC.replace("__TITLE__", title).replace("__NAV__", site_menu(page_name)).replace("__BODY__", body))
    print(f"docs/{page_name}")
open(f"{project}/docs/ai.html", "w").write(DOC.replace("__TITLE__", "Build with AI").replace("__NAV__", site_menu("ai.html")).replace("__BODY__", markdown(agents)))
print("docs/ai.html")

# ---- Every scenario on one page, in detail ----
def around_text(on):
    """An "around" trigger in words: its quarter of an hour."""
    begins = int(on[7:9]) * 60 + int(on[10:12])
    return f"Once a day, at a minute drawn at random from {on[7:]} to {(begins + 14) // 60 % 24:02d}:{(begins + 14) % 60:02d}"


TRIGGER_TEXT = {
    "idle": "Idle: one of the scenarios that take turns while nothing else is happening", "rest": "The pause between two idle scenarios",
    "launch": "The app starts", "hour": "Every hour, on the hour", "hourly": "Once an hour, at a minute drawn at random",
    "dress": "After whatever scenario ends first, while the day's costume is not on yet", "button:start": "The Start button is pressed",
    "button:ok": "The wheel's button is pressed", "wheel": "The wheel is turned",
}
WINDOW_TEXT = {"night": "It is night, 22:00 to 07:00", "morning": "It is morning, 07:00 to 12:00", "camping": "It is a camping night: Friday or Saturday from 22:00 to 07:00"}
EFFECT_TEXT = {"garden:plant": "The garden is planted today", "garden:grow": "A growing garden ages by a day, once a day", "holiday:dressed": "Pip has today's holiday costume on",
               "birth:born": "Pip has hatched, and the birth does not play again"}
LAYOUT_TEXT = {"bare": "The small garden and the day's decoration are hidden while it plays", "wide": "The whole display is the stage, with the clock small in the top-right corner",
               "corner": "The clock is small in the top-right corner", "yields": "The next minute's scenario may cut it short"}
flag_words = lambda f: re.sub(r"`([^`]+)`", r"<code>\1</code>", html.escape(WINDOW_TEXT.get(f) or FLAG_TEXT[f]))


def detail(x):
    sid, m = x["id"], meta[x["id"]]
    on = m["on"]
    rows = [("Starts when", html.escape("The clock shows " + on[5:] if on.startswith("time:") else around_text(on) if on.startswith("around:") else TRIGGER_TEXT[on]) + f" (<code>{html.escape(on)}</code>)")]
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
    rows.append(("Source", f'<a href="{REPO}{x["file"]}#L{x["line"]}"><code>{x["file"]}</code>, line {x["line"]}</a>'))
    dl = "".join(f"<dt>{k}</dt><dd>{v}</dd>" for k, v in rows)
    return f"""<article class="scn" id="{sid}">
  <img src="gifs/{sid}.gif" alt="Recording of {sid}" width="576" height="128" loading="lazy">
  <h3><a href="#{sid}"><code>{sid}</code></a></h3>
  <p>{html.escape(TEXT[sid])}</p>
  <dl>{dl}</dl>
</article>"""


by_id = {x["id"]: x for x in SCENES}
index_rows, sections_all, scn_page = [], "", [("#top", "Index")]
for title, intro, ids in GROUPS:
    anchor = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    scn_page.append((f"#g-{anchor}", f"{title} ({len(ids)})"))
    index_rows.append(f'<li><a href="#g-{anchor}">{html.escape(title)}</a> ({len(ids)}): ' + ", ".join(f'<a href="#{i}"><code>{i}</code></a>' for i in ids) + "</li>")
    sections_all += f'<h2 id="g-{anchor}">{html.escape(title)}</h2>\n' + (f"<p>{html.escape(intro)}</p>\n" if intro else "") + '<div class="scn-grid">\n' + "\n".join(detail(by_id[i]) for i in ids) + "\n</div>\n"
total_s = sum(int(dur[i]) for i in meta) / 1000
scn_body = f"""<style>
  .scn {{ background: #1a1d23; border: 1px solid #2a2e36; border-radius: 8px; padding: 14px; margin: 0; }}
  .scn-grid {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 520px), 1fr)); gap: 18px; align-items: start; margin: 10px 0 18px; }}
  .scn img {{ width: 100%; height: auto; display: block; border-radius: 4px; background: #000; image-rendering: pixelated; }}
  .scn h3 a {{ color: inherit; text-decoration: none; }}
  .scn dd a, .toc a {{ color: #8CCBF2; text-decoration: none; }}
  .scn dl {{ gap: 6px 18px; }}
  .toc {{ padding-left: 18px; }}
</style>
<h1 id="top">Every scenario</h1>
<p class="sub">All {len(meta)} scenarios Pip can play, {total_s / 60:.0f} minutes of animation in total, each with its recording, what starts it and what it depends on. Generated from the source, so it is always complete. The <a href="manual.html" style="color:#8CCBF2">manual</a> explains how the pieces work together.</p>
<h2>Index</h2>
<ul class="toc">
{chr(10).join(index_rows)}
</ul>
{sections_all}"""
open(f"{project}/docs/scenarios.html", "w").write(DOC.replace("__TITLE__", "Pip: every scenario").replace("__NAV__", site_menu("scenarios.html", scn_page)).replace("__BODY__", scn_body))
print("docs/scenarios.html")
# ---- A day with Pip: three example days on a 24-hour axis ----
# Drawn from the trigger rules, with the random minutes rolled here from fixed seeds, so the page does not change
# between two runs. The rules are restated in this block: when a trigger changes in src/, change it here too.
import random

T_IDLE = [s for s in meta if meta[s]["on"] == "idle" and not meta[s]["if"] and meta[s]["unless"] == ["night", "xmas"]]
T_REST = [s for s in meta if meta[s]["on"] == "rest"]
T_ALONE = [s for s in meta if meta[s]["on"] == "hourly" and "alone" in meta[s]["if"]]
assert len(T_IDLE) >= 2 and T_REST and len(T_ALONE) == 2, "the timeline's rules no longer match the scenarios"
# The meals: each "around" trigger with the scenarios one is drawn from.
T_MEALS = {}
for s in meta:
    if meta[s]["on"].startswith("around:"):
        T_MEALS.setdefault(int(meta[s]["on"][7:9]) * 60 + int(meta[s]["on"][10:12]), []).append(s)
assert T_MEALS, "the timeline's rules no longer match the scenarios"
T_SEC = {s: int(dur[s]) / 1000 for s in dur}
TL_PAGE = []
T_X0, T_W, T_LANE = 176, 1200, 58
T_COL = {"night": "#5F7FB0", "camp": "#C9925A", "idle": "#8CCBF2", "clock": "#FFD966", "party": "#FF5A8A", "garden": "#7CE38B",
         "alone": "#FF9A62", "meal": "#FFC78A", "welcome": "#FF5A8A", "gift": "#B9A4FF", "hi": "#8CCBF2"}
t_px = lambda minutes: T_X0 + minutes * T_W / 1440
t_hm = lambda m: f"{int(m) // 60:02d}:{int(m) % 60:02d}"
T_SHORT = {"where-are-you": "where are you?", "knock-knock": "knock knock", "garden-tend-growing": "tends", "garden-enjoy-growing": "enjoys",
           "welcome-back": "welcome back", "gift": "a gift", "say-hi": "a wave", "gift-asleep-peek": "a sleepy peek", "party-time": "the party",
           **{s: s.split("-")[0].replace("ice", "ice cream") for group in T_MEALS.values() for s in group}}


def t_day(seed, presses, title, note, friday=False, last_press=-600):
    """One day. presses: [(minute of the day, "start" | "wheel")]. last_press: the press before this day, in minutes from midnight."""
    rnd = random.Random(seed)
    ev, alone_spans, missed_spans = [], [], []
    last, latched, missed_at, alone_at = last_press, False, None, None
    minute_of = {h: rnd.randint(5, 55) for h in range(24)}
    # A generator of their own, so that adding a meal does not move the other events of the day.
    meal_rnd = random.Random(seed + 1000)
    meal_at = {begins + meal_rnd.randint(0, 14): meal_rnd.choice(T_MEALS[begins]) for begins in sorted(T_MEALS)}
    for t in range(1440):
        h, m = divmod(t, 60)
        night = h >= 22 or h < 7
        alone = t - last >= 120
        if t - last >= 360 and not latched:
            latched, missed_at = True, t
        if alone and alone_at is None:
            alone_at = t
        if m == 0 and not night:
            ev.append((t, "clock", "good-morning" if h == 7 else "hour-cheer") if h != 17 else (t, "party", "party-time"))
        if m == minute_of[h] and not night:
            draw = []
            if h < 12:
                draw += [("garden", "garden-tend-growing" if h % 2 else "garden-enjoy-growing")] * 2
            if alone and h % 2 == 0:
                draw += [("alone", s) for s in T_ALONE]
            if draw:
                ev.append((t,) + rnd.choice(draw))
        if t in meal_at:
            ev.append((t, "meal", meal_at[t]))
        for p in presses:
            if p[0] != t:
                continue
            if p[1] == "wheel":
                if not night:
                    ev.append((t, "press", "say-hi"))
            elif night:
                ev.append((t, "press", "gift-asleep-peek"))
            elif latched:
                ev.append((t, "press", "welcome-back"))
                missed_spans.append((missed_at, t))
                latched = False
            else:
                ev.append((t, "press", "gift"))
            last = t
            if alone_at is not None:
                alone_spans.append((alone_at, t))
                alone_at = None
    if alone_at is not None:
        alone_spans.append((alone_at, 1440))
    if latched:
        missed_spans.append((missed_at, 1440))

    lanes = [("night", "Night", "22:00 to 07:00"), ("idle", "Keeping busy", "all day, in turns"), ("clock", "Hourly cheer", "on the hour"),
             ("party", "The party", "17:00, every day"), ("meal", "Meals and treats", "lunch, ice cream, snack, dinner"), ("garden", "The garden", "mornings, once an hour"), ("alone", "Looking for you", "every second hour, if left alone"),
             ("press", "Your presses", "Start and the wheel"), ("flags", "Left alone", "2 h: alone. 6 h: missed")]
    top, height = 34, 34 + T_LANE * len(lanes) + 8
    s = [f'<svg viewBox="0 0 {T_X0 + T_W + 24} {height}" role="img" aria-label="{html.escape(title)}: a timeline of the day">']
    for i in range(len(lanes)):
        s.append(f'<rect x="0" y="{top + i * T_LANE}" width="{T_X0 + T_W + 24}" height="{T_LANE}" class="tl-lane{i % 2}"/>')
    for h in range(25):
        x = t_px(h * 60)
        s.append(f'<line x1="{x}" y1="24" x2="{x}" y2="{height - 8}" class="tl-grid{" tl-major" if h % 6 == 0 else ""}"/>')
        if h < 24:
            s.append(f'<text x="{x + 3}" y="17" class="tl-hour">{h:02d}</text>')
    for i, (key, name, sub) in enumerate(lanes):
        y = top + i * T_LANE
        s.append(f'<text x="10" y="{y + 25}" class="tl-name">{name}</text><text x="10" y="{y + 41}" class="tl-sub">{sub}</text>')
        if key == "night":
            sid, words = ("campfire", "by the campfire") if friday else ("asleep", "asleep")
            s.append(f'<a href="scenarios.html#asleep"><rect x="{t_px(0)}" y="{y + 13}" width="{t_px(420) - t_px(0)}" height="{T_LANE - 26}" rx="5" fill="{T_COL["night"]}" opacity=".55"><title>asleep, 00:00 to 07:00</title></rect></a>')
            s.append(f'<text x="{t_px(10)}" y="{y + 33}" class="tl-in">asleep</text>')
            s.append(f'<a href="scenarios.html#{sid}"><rect x="{t_px(1320)}" y="{y + 13}" width="{t_px(1440) - t_px(1320)}" height="{T_LANE - 26}" rx="5" fill="{T_COL["camp" if friday else "night"]}" opacity=".6"><title>{words}, from 22:00</title></rect></a>')
            s.append(f'<text x="{t_px(1320) - 6}" y="{y + 33}" class="tl-in" text-anchor="end">{words}</text>')
        elif key == "idle":
            s.append(f'<rect x="{t_px(420)}" y="{y + 13}" width="{t_px(1320) - t_px(420)}" height="{T_LANE - 26}" rx="5" fill="{T_COL["idle"]}" opacity=".22"><title>07:00 to 22:00</title></rect>')
            s.append(f'<text x="{t_px(430)}" y="{y + 33}" class="tl-in">{len(T_IDLE)} small scenarios take turns. Everything below cuts in for a few seconds</text>')
        elif key == "flags":
            for spans, dy, colour, word in ((alone_spans, 12, T_COL["alone"], "alone"), (missed_spans, 31, T_COL["welcome"], "missed")):
                for a, b in spans:
                    a = max(a, 0)
                    if b > a:
                        s.append(f'<rect x="{t_px(a)}" y="{y + dy}" width="{t_px(b) - t_px(a)}" height="14" rx="4" fill="{colour}" opacity=".45"><title>{word}: {t_hm(a)} to {t_hm(b % 1440)}</title></rect>')
                        if t_px(b) - t_px(a) > 50:
                            s.append(f'<text x="{t_px(a) + 6}" y="{y + dy + 11}" class="tl-tiny">{word}</text>')
        else:
            k = 0
            for t, lane, sid in ev:
                if lane != key:
                    continue
                k += 1
                x = t_px(t)
                colour = T_COL["welcome" if sid == "welcome-back" else "hi" if sid == "say-hi" else "gift" if lane == "press" else lane]
                s.append(f'<a href="scenarios.html#{sid}"><title>{t_hm(t)}  {sid}, {T_SEC[sid]:.1f} s</title><line x1="{x}" y1="{y + 9}" x2="{x}" y2="{y + T_LANE - 7}" stroke="{colour}" stroke-width="3" stroke-linecap="round"/><circle cx="{x}" cy="{y + 10}" r="4.5" fill="{colour}"/></a>')
                if sid in T_SHORT:
                    late = t > 1290
                    s.append(f'<text x="{x - 7 if late else x + 7}" y="{y + (22, 36, 50)[(k - 1) % 3]}" class="tl-evt"{' text-anchor="end"' if late else ""}>{t_hm(t)} {T_SHORT[sid]}</text>')
    s.append("</svg>")
    why = {"clock": "The clock", "party": "The clock", "garden": "A random minute of the hour", "meal": "A random minute in its quarter of an hour", "alone": "A random minute, after two hours alone", "press": "A button press"}
    row = lambda when, sid, text: f'<tr><td>{when}</td><td><img src="gifs/{sid}.gif" alt="" width="144" height="32" loading="lazy"></td><td><a href="scenarios.html#{sid}"><code>{sid}</code></a></td><td>{T_SEC[sid]:.1f} s</td><td>{text}</td></tr>'
    cheers = [t for t, _, sid in ev if sid == "hour-cheer"]
    # The cheer is the same every hour: one row for all of them, then everything else in order.
    rows = row(f"{t_hm(cheers[0])} to {t_hm(cheers[-1])}", "hour-cheer", f"Every hour on the hour, {len(cheers)} times") + "".join(row(t_hm(t), sid, why[lane]) for t, lane, sid in ev if sid != "hour-cheer")
    count = lambda lane: sum(1 for e in ev if e[1] == lane)
    anchor = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    TL_PAGE.append((f"#{anchor}", title))
    return (f'<h2 id="{anchor}">{html.escape(title)}</h2>\n<p>{note}</p>\n<div class="tl-scroll">{"".join(s)}</div>\n'
            f'<details><summary>The events of this day, with their recordings</summary><table class="tl-events"><tr><th>Time</th><th></th><th>Scenario</th><th>Length</th><th>Started by</th></tr>{rows}</table></details>\n')


def t_zoom(seed, total=360):
    """A few minutes of the daytime rotation, to scale."""
    rnd = random.Random(seed)
    palette = ["#8CCBF2", "#FFD966", "#7CE38B", "#FF5A8A", "#C9925A", "#B9A4FF", "#FF9A62", "#5F7FB0", "#E8E8E8", "#6FD6C9", "#D98BD0"]
    t, items, deck, last = 0.0, [], [], None
    while t < total:
        if not deck:
            deck = T_IDLE[:]
            rnd.shuffle(deck)
            if deck[0] == last:
                deck.append(deck.pop(0))
        last = deck.pop(0)
        items.append((t, T_SEC[last], last, True))
        t += T_SEC[last] + 0.4
        r = rnd.choice(T_REST)
        items.append((t, T_SEC[r], r, False))
        t += T_SEC[r] + 0.4
    width, x_of = T_X0 + T_W + 24, lambda sec: 12 + sec * (T_X0 + T_W) / total
    s = [f'<svg viewBox="0 0 {width} 84" role="img" aria-label="Six minutes of the daytime scenarios, to scale">']
    for sec in range(0, total, 30):
        s.append(f'<line x1="{x_of(sec)}" y1="24" x2="{x_of(sec)}" y2="76" class="tl-grid"/><text x="{x_of(sec) + 3}" y="17" class="tl-hour">{sec // 60}:{sec % 60:02d}</text>')
    for a, d, sid, idle in items:
        if a < total:
            fill = palette[T_IDLE.index(sid) % len(palette)] if idle else "#3a404a"
            s.append(f'<a href="scenarios.html#{sid}"><rect x="{x_of(a)}" y="34" width="{(min(a + d, total) - a) * (T_X0 + T_W) / total}" height="34" rx="4" fill="{fill}"><title>{sid}, {d:.1f} s</title></rect></a>')
    s.append("</svg>")
    key = "".join(f'<li><span class="sw" style="background:{palette[i % len(palette)]}"></span><a href="scenarios.html#{sid}"><code>{sid}</code></a> {T_SEC[sid]:.1f} s</li>' for i, sid in enumerate(T_IDLE))
    return "".join(s), key + '<li><span class="sw" style="background:#3a404a"></span>a rest, 2 to 2.5 s</li>'


t_strip, t_key = t_zoom(5)
t_round = sum(T_SEC[s] for s in T_IDLE) + len(T_IDLE) * (sum(T_SEC[r] for r in T_REST) / len(T_REST) + 0.8)
tl_body = f"""<style>
  .tl-scroll {{ overflow-x: auto; border: 1px solid #2a2e36; border-radius: 8px; background: #0b0c0e; margin: 10px 0 8px; }}
  .tl-scroll svg {{ display: block; min-width: 1080px; width: 100%; height: auto; }}
  .tl-lane0 {{ fill: #0b0c0e; }} .tl-lane1 {{ fill: #14161a; }}
  .tl-grid {{ stroke: #20242b; stroke-width: 1; }} .tl-major {{ stroke: #3a404a; }}
  .tl-hour {{ font-size: 11px; fill: #8b93a1; }}
  .tl-name {{ font-size: 13px; font-weight: 600; fill: #d9dde3; }} .tl-sub {{ font-size: 10.5px; fill: #8b93a1; }}
  .tl-in {{ font-size: 11.5px; fill: #c9d6e2; }} .tl-evt {{ font-size: 10.5px; fill: #d9dde3; }} .tl-tiny {{ font-size: 10px; fill: #f2e6e0; }}
  .tl-key {{ display: flex; flex-wrap: wrap; gap: 4px 20px; list-style: none; padding: 0; margin: 10px 0 0; font-size: 13.5px; }}
  .tl-key .sw {{ border-radius: 50%; }} .tl-key li {{ margin: 0; }}
  .tl-events img {{ display: block; background: #000; border-radius: 3px; image-rendering: pixelated; }}
  .tl-events td {{ vertical-align: middle; }}
  details {{ margin: 6px 0 4px; }} summary {{ cursor: pointer; color: #8CCBF2; }}
  h2 {{ max-width: none; }}
  .tl-rules td:first-child {{ white-space: nowrap; font-weight: 600; }}
</style>
<h1>A day with Pip</h1>
<p class="sub">Three example days, hour by hour. A pin is a scenario a few seconds long: hover it for the time, select it for the recording.</p>
<ul class="tl-key">
<li><span class="sw" style="background:{T_COL['clock']}"></span>Hourly cheer</li><li><span class="sw" style="background:{T_COL['party']}"></span>The party, and the welcome back</li>
<li><span class="sw" style="background:{T_COL['garden']}"></span>A garden visit</li><li><span class="sw" style="background:{T_COL['alone']}"></span>Looking for you</li>
<li><span class="sw" style="background:{T_COL['meal']}"></span>A meal or a treat</li><li><span class="sw" style="background:{T_COL['gift']}"></span>A gift</li><li><span class="sw" style="background:{T_COL['hi']}"></span>A wave</li>
</ul>
{t_day(11, [], "A day nobody touches the bar", "Last press: 14:00 the day before. Every second hour Pip looks for you.", last_press=-600)}
{t_day(23, [(520, "start"), (521, "start"), (795, "wheel"), (1170, "start")], "A day you drop by a few times", "Start at 08:40 and 08:41, the wheel at 13:15, Start at 19:30. After six hours without a press, Start gets a welcome back.", last_press=-90)}
{t_day(37, [(1400, "start")], "A Friday, with one press at night", "From 22:00 Pip camps by a fire. Start at 23:20 gets a sleepy reaction, and the welcome back waits for the morning.", friday=True, last_press=-900)}
<h2 id="keeping-busy">Six minutes of keeping busy, to scale</h2>
<p>Each of the {len(T_IDLE)} daytime scenarios plays once, in a shuffled order, before any repeats. A round takes about {t_round / 60:.1f} minutes.</p>
<div class="tl-scroll">{t_strip}</div>
<ul class="tl-key">{t_key}</ul>
<h2 id="rules">The rules</h2>
<table class="tl-rules">
<tr><th>What</th><th>When</th><th>Length</th></tr>
<tr><td>Keeping busy</td><td>07:00 to 22:00, whenever nothing else is happening</td><td>{min(T_SEC[s] for s in T_IDLE):.0f} to {max(T_SEC[s] for s in T_IDLE):.0f} s each</td></tr>
<tr><td>Hourly cheer</td><td>Every hour on the hour, by day</td><td>{T_SEC['hour-cheer']:.1f} s</td></tr>
<tr><td>Good morning</td><td>07:00</td><td>{T_SEC['good-morning']:.1f} s</td></tr>
<tr><td>The party</td><td>17:00, every day</td><td>{T_SEC['party-time']:.1f} s</td></tr>
{"".join(f"<tr><td>{' or '.join(sorted(set(T_SHORT[s] for s in T_MEALS[b]))).capitalize()}</td><td>Once a day, at a random minute from {t_hm(b)} to {t_hm(b + 14)}{', with one of ' + str(len(T_MEALS[b])) + ' guests' if len(T_MEALS[b]) > 1 else ''}</td><td>{' or '.join(sorted(set(f'{T_SEC[s]:.1f}' for s in T_MEALS[b])))} s</td></tr>" for b in sorted(T_MEALS))}
<tr><td>Garden visit</td><td>07:00 to 12:00, once an hour at a random minute</td><td>9 to 15 s</td></tr>
<tr><td>Looking for you</td><td>By day, after two hours without a press: every second hour, at a random minute</td><td>{' or '.join(f'{T_SEC[s]:.1f}' for s in T_ALONE)} s</td></tr>
<tr><td>Welcome back</td><td>The first Start press by day, after six hours without a press. Once</td><td>{T_SEC['welcome-back']:.1f} s</td></tr>
<tr><td>A gift</td><td>Start, at any other time</td><td>2.5 to 4 s</td></tr>
<tr><td>A wave</td><td>The wheel's button, by day</td><td>{T_SEC['say-hi']:.1f} s</td></tr>
<tr><td>Night</td><td>22:00 to 07:00. A campfire on Friday and Saturday nights</td><td>all night</td></tr>
</table>
<p class="sub">Pip counts from the last button press, in memory, starting when the app starts. Nothing leaves the BUSY Bar.</p>"""
open(f"{project}/docs/timeline.html", "w").write(DOC.replace("__TITLE__", "Pip: a day, hour by hour").replace("__NAV__", site_menu("timeline.html", TL_PAGE + [("#keeping-busy", "Six minutes, to scale"), ("#rules", "The rules")])).replace("__BODY__", tl_body))
print("docs/timeline.html")
open(f"{project}/docs/.nojekyll", "w").write("")
