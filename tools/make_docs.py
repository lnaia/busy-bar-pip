"""Builds the pages in docs/: the home page (Pip's story, from landing_template.html), the manual (every scenario
with its recording, read from the source) and the contribution guide, the code of ethics and the character licence, from their Markdown files.

    python3 tools/make_docs.py

Run tools/record.py first for a new or changed scenario. Needs nothing but Python 3.
"""
import html, json, os, re

project = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tools = f"{project}/tools"
out = f"{project}/docs/manual.html"
dur = dict(line.split() for line in open(f"{tools}/durations.txt"))
src = open(f"{project}/src/scenarios.ts").read()
sprites = open(f"{project}/src/sprites.ts").read()

# ---- The scenarios' triggers and conditions, from the source ----
body = src[src.index("const GARDEN_SCENARIOS"):]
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
    }
colours = dict(re.findall(r'const ([A-Z_]+) = "(#[0-9A-F]{6})FF";', src))

TEXT = {
    "holiday-ask": "The question, in place of everything idle, from 1 to 25 December until it is answered. Pip stands by a small tree with a question mark over it, looks at it, looks at you and waves. Start says yes, the wheel's button says no. Back leaves the app as always, and the question comes again next time.",
    "holiday-yes": "Start pressed at the question. A Santa hat falls onto Pip, the tree sparkles, Pip hops and cheers. The answer is saved and the season begins.",
    "holiday-no": "The wheel's button pressed at the question. Pip shrugs, the tree goes away, Pip smiles and waves. The answer is saved and nothing festive is shown.",
    "santa-eve": "The 25th at 00:00. Pip, without a costume, narrows its eyes, tiptoes to the left edge, looks back with a wink and slips out of sight. Sparks. Two reindeer and a sleigh cross the display and climb away into the sky. Pip walks back in as Santa and cheers. The clock is small in the corner for this one.",
    "santa-cookies": "The 25th until 07:00, in place of sleep. Santa Pip sits with a plate of cookies and a glass of milk: takes a cookie, munches, takes a sip, rests.",
    "santa-morning": "The 25th at 07:00, in place of the usual wake-up. Santa Pip yawns and stretches, a sack drops in, Pip hops and cheers.",
    "santa-gifts": "The 25th from 07:00 to 22:00, in place of the daytime rotation. Santa Pip walks right and sets a gift down, walks back and sets one down on the left, cheers, and the gifts turn into hearts.",
    "santa-friend-green": "The 25th, mixed into the gift loop. The green friend walks in from the right. Santa Pip holds out a gift, the friend takes it on its head, hops twice, and leaves with it. Pip waves.",
    "santa-friend-pink": "The same from the left, with the pink friend.",
    "santa-friend-yellow": "The same from the right, with the yellow friend.",
    "santa-friend-elf": "The same from the left, with the elf.",
    "garden-plant": "Before there is a garden, at the first morning visit, whatever the hour. Pip walks the length of the display, digging and sowing at three stops; the seeds stay in the ground behind. Then Pip waters twice on the way back and cheers. The garden starts its cycle today. Recorded with no garden.",
    "garden-tend-growing": "Odd hours, growing phase. Pip walks along the garden and waters at three stops, wipes its brow at the far end, and cheers as the sprouts sparkle. Recorded on day 2 of the cycle.",
    "garden-tend-bloom": "Odd hours, bloom phase. Pip waters at three stops; the flowers sparkle and hearts rise along the garden. Pip hops and cheers in the middle. Recorded on day 5.",
    "garden-tend-decay": "Odd hours, decay phase. Twice along the garden Pip tugs a dry stalk out and throws it away, then puts a seed in for the next garden and sighs. Recorded on day 8.",
    "garden-enjoy-growing": "Even hours, growing phase. Pip crouches in the middle and watches. Nothing happens, Pip gets drowsy, then a sprout far to the right moves: Pip jumps, runs over, measures it against an arm, hops and cheers. Recorded on day 3.",
    "garden-enjoy-bloom": "Even hours, bloom phase. Pip smells the flowers. A butterfly comes along the garden and lands on Pip's head, then flies off; Pip runs after it, a second one joins, and both leave over the flowers. Pip waves. Recorded on day 6.",
    "garden-enjoy-decay": "Even hours, decay phase. Pip walks to the middle, pats the drooping flowers, a petal falls anyway, Pip sighs and stays close with eyes closed. Recorded on day 7.",
    "garden-gift-grow": "Start pressed during a garden visit while the garden is growing. A watering can falls, Pip runs the length of the garden watering, stars rise behind, and the garden ages by one day. Once a day. Recorded on day 2: the garden is a day older when the scenario ends.",
    "garden-gift": "Start pressed during a garden visit at any other time. A bag of seeds lands, Pip opens it and is pleased. The garden does not change. Recorded on day 5.",
    "rest": "The pause between two idle scenarios: one slow breath and a blink. Built from the breathe and blink actions.",
    "nibble-the-clock": "Pip walks to the clock, opens wide and bites it twice. The clock flashes and does not give. Pip frowns, shakes its head and walks back.",
    "dig": "Pip digs at the ground, a root comes up, Pip eats it and is content.",
    "little-clock": "A small clock appears. Pip pushes it across the stage, hops beside it, winks, and it sparkles away.",
    "say-hi": "The wheel's button. Pip waves back and winks.",
    "birth": "The app starts. A bird flies in and crashes into the clock: a part of the first digit breaks off in three pieces, which land on the floor. The dazed bird leaves an egg and fades away. The egg wobbles, cracks and opens. Pip rises out, looks left, right and all around, hops and cheers. Then Pip sees the broken clock, picks the pieces up one by one, carries each on its head to the clock and fits it back. With the last piece in, the clock changes colour and Pip celebrates, walks home and waves.",
    "hour-cheer": "The minute becomes :00. Three hops with both arms up and stars. The clock turns Pip's blue.",
    "party-time": "A speaker drops in. Pip paces while the friends it invited arrive: a green one walks in, a pink one lands on the speaker, a yellow one floats in, and eyes appear in the dark. Then everybody dances while the clock changes colour on the beat.",
    "disco": "Companion only. While the companion's party flag is set, the dancing repeats instead of the daytime idle scenarios.",
    "asleep": "Replaces every daytime idle scenario. Eyes closed, slow breathing, the mouth opens on the out-breath, z's rise. The clock dims.",
    "campfire": "Friday and Saturday nights. Pip sits by a fire with a tent, the moon and stars, eyes half closed, and dozes off.",
    "good-morning": "Wakes with half-closed eyes, yawns with both arms stretched, waves. The clock turns yellow. Replaces the hour cheer at 07:00.",
    "gift": "A gift box falls. Pip reaches up, catches it on the head, hops with it, and it turns into a heart.",
    "gift-apple": "An apple lands on the floor. Pip walks over, opens wide, eats it and is content.",
    "gift-stars": "A shower of stars. Pip watches with an open mouth, then cheers with both arms.",
    "gift-asleep-snore": "The gift lands on sleeping Pip and rolls off. Pip frowns in its sleep and keeps sleeping.",
    "gift-asleep-peek": "The gift rolls off. One eye opens, looks at it, and closes again.",
    "gift-asleep-look": "The gift rolls off. Both eyes half open, Pip looks at it, frowns, yawns and goes back to sleep.",
    "gift-asleep-take": "Pip wakes, takes the gift, celebrates with a heart, yawns and goes back to sleep.",
    "juggle": "Pip juggles three stars and drops them.",
    "peekaboo": "Pip ducks below the stage, peeks out, ducks again and jumps up.",
    "welcome-back": "Companion only. Played when the owner returns to the computer: a jump, both arms waving, a heart.",
    "focus-done": "Companion only. Played when the app is next opened after a BUSY session ended: a cheer with stars.",
}
GROUPS = [
    ("The holiday season: the question", "", ["holiday-ask", "holiday-yes", "holiday-no"]),
    ("The holiday season: the 25th", "The night scenario plays once at 00:00, then cookies and milk loop until 07:00, then the gift loop runs all day with a friend coming by four times in seven on average. The garden visits and the 17:00 party step aside on the 25th. Recorded with the date pretended to be 25 December.",
     ["santa-eve", "santa-cookies", "santa-morning", "santa-gifts", "santa-friend-green", "santa-friend-pink", "santa-friend-yellow", "santa-friend-elf"]),
    ("The garden", "Morning visits, 07:00 to 12:00, once an hour at a minute drawn at random from :05 to :55. Odd hours (07, 09, 11) Pip tends the garden, even hours (08, 10) Pip keeps it company. Each has one variant per phase of the garden. During a visit the garden covers the whole display and the clock is small, in the top-right corner.",
     ["garden-plant", "garden-tend-growing", "garden-tend-bloom", "garden-tend-decay", "garden-enjoy-growing", "garden-enjoy-bloom", "garden-enjoy-decay", "garden-gift-grow", "garden-gift"]),
    ("Launch", "", ["birth"]),
    ("Idle, by day", "Played whenever nothing else is, with the rest in between.",
     ["rest", "nibble-the-clock", "dig", "little-clock", "juggle", "peekaboo"]),
    ("Time", "Started by the BUSY Bar's clock.", ["hour-cheer", "party-time", "asleep", "campfire", "good-morning"]),
    ("Start button: a gift from the sky", "By day one of three gifts is drawn by weight. At night one of four reactions is drawn.",
     ["gift", "gift-apple", "gift-stars", "gift-asleep-snore", "gift-asleep-peek", "gift-asleep-look", "gift-asleep-take"]),
    ("Wheel button", "", ["say-hi"]),
    ("With the companion", "These need the optional companion program. Without it they never play.",
     ["disco", "welcome-back", "focus-done"]),
]

missing = [s for s in meta if s not in TEXT or not any(s in g[2] for g in GROUPS)]
assert not missing, missing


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

NAV = '<a href="index.html">Pip</a><a href="manual.html">Manual</a><a href="contributing.html">Contributing</a><a href="ethics.html">Code of ethics</a><a href="character-licence.html">Character licence</a><a href="https://github.com/lnaia/busy-bar-pip">Source</a>'
PAGE = open(f"{tools}/manual_template.html").read()
page = (PAGE.replace("__COUNT__", str(len(meta))).replace("__SECTIONS__", sections).replace("__NAV__", NAV)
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
LINKS = {"./CODE_OF_ETHICS.md": "ethics.html", "./PIP_CHARACTER_LICENSE.md": "character-licence.html", "./CONTRIBUTING.md": "contributing.html"}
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
        m = re.match(r"(#{1,3}) (.+)", line)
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
    return "\n".join(out)


DOC = open(f"{tools}/doc_template.html").read()
for name, page_name, title in [("CONTRIBUTING.md", "contributing.html", "Contributing to Pip"), ("CODE_OF_ETHICS.md", "ethics.html", "Pip's code of ethics"),
                               ("PIP_CHARACTER_LICENSE.md", "character-licence.html", "Pip character licence")]:
    body = markdown(open(f"{project}/{name}").read())
    open(f"{project}/docs/{page_name}", "w").write(DOC.replace("__TITLE__", title).replace("__NAV__", NAV).replace("__BODY__", body))
    print(f"docs/{page_name}")
open(f"{project}/docs/.nojekyll", "w").write("")
