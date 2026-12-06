"""Checks the scenarios without running them. CI runs it; run it before a pull request.

    python3 tools/check.py

It reads the source as text, so it sees what is written out: ids, descriptions, groups, recordings, and the
numbers in literal frames and props. Frames that a helper function builds are not evaluated: watch those with
tools/preview.py. Names (sprites, faces, triggers, flags) are checked by the type check, not here.
"""
import os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pipsrc

project = pipsrc.project
errors = []
scenes = pipsrc.scenarios()
sprites = open(f"{project}/src/sprites.ts").read()
props = sprites[sprites.index("export const PROPS"):]
props = props[:props.index("\n};")]
size = {}
for name, rows in re.findall(r'^\s{2}"?([\w-]+)"?:\s*\[(.*?)\]', props, re.M | re.S):
    rows = re.findall(r'"([^"]*)"', rows)
    size[name] = (max(len(r) for r in rows), len(rows))
durations = dict(line.split() for line in open(f"{project}/tools/durations.txt"))

seen = {}
for s in scenes:
    where = f"{s['file']}:{s['line']}"
    sid = s["id"]
    if sid in seen:
        errors.append(f"{where}: id \"{sid}\" is already used at {seen[sid]}")
    seen[sid] = where
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", sid):
        errors.append(f"{where}: id \"{sid}\" must be lower-case letters, digits and hyphens")
    if not s["about"]:
        errors.append(f"{where}: {sid} has no \"// about:\" comment above its id (one line: what happens, for the manual)")
    if s["group"] is None:
        errors.append(f"{where}: {sid} comes before any \"// group:\" comment in its file")
    if not os.path.exists(f"{project}/docs/gifs/{sid}.gif") or sid not in durations:
        errors.append(f"{where}: {sid} has no recording: run python3 tools/record.py {sid}, then python3 tools/make_docs.py")
    block = s["block"].split("\n")
    corner = any(re.search(r"\.\.\.GARDEN\b|\bwide: true|\bcorner: true", line) for line in block[:12])
    for n, line in enumerate(block):
        at = f"{s['file']}:{s['line'] + n}"
        code = line.split("//")[0]
        for ms in re.findall(r"\bms: (\d+)", code):
            if int(ms) < 100:
                errors.append(f"{at}: {sid} has a frame of {ms} ms: the engine plays nothing shorter than 100 ms")
        if not corner:
            continue
        for name, x, y in re.findall(r'\bat\("([\w-]+)", (-?\d+), (-?\d+)\)', code):
            if name in size and int(x) + size[name][0] > 50 and int(y) < 10:
                errors.append(f"{at}: {sid} puts \"{name}\" at {x},{y}, inside the corner clock's area (x 50 and up, y 0 to 9)")
        for x in re.findall(r"(?<![\w.])x: (\d+)", code):
            if int(x) > 36:
                errors.append(f"{at}: {sid} moves Pip to offset {x}: past 36 Pip reaches the corner clock")

for e in errors:
    print(e)
print(f"{len(scenes)} scenarios in {len(pipsrc.scenario_files())} files, {len(errors)} problem{'' if len(errors) == 1 else 's'}. "
      "Literal frames only: frames built by helper functions are not evaluated.")
sys.exit(1 if errors else 0)
