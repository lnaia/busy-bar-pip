"""Records one looping GIF per scenario from BUSY Bar Emulator, using the app's "Preview scenario" setting.

    python3 tools/record.py              every scenario
    python3 tools/record.py dig birth    only these

Needs BUSY Bar Emulator running with this app installed (busy-emulator dev --once) and ImageMagick (magick).
Writes docs/gifs/<id>.gif and each scenario's length to tools/durations.txt. It sets the emulator's clock and the
app's preview setting while it runs, and puts both back at the end.
"""
import os, re, subprocess, sys, tempfile, time

project = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = f"{project}/docs/gifs"
work = tempfile.mkdtemp(prefix="pip-record-")
E = os.path.expanduser("~/.busy-emulator/bin/busy-emulator")
sys.path.insert(0, f"{project}/tools")
import pipsrc

ids = [s["id"] for s in pipsrc.scenarios()]
only = sys.argv[1:]
if only:
    ids = [i for i in ids if i in only]

NIGHT = {"asleep", "campfire", "gift-asleep-snore", "gift-asleep-peek", "gift-asleep-look", "gift-asleep-take"}
DAYS = {"garden-plant": "new", "garden-tend-growing": 1, "garden-tend-bloom": 4, "garden-tend-decay": 7, "garden-enjoy-growing": 2,
        "garden-enjoy-bloom": 5, "garden-enjoy-decay": 6, "garden-gift-grow": 1, "garden-gift": 4}
DATES = {"holiday-dress": "12-01", "new-year-eve": "12-31", "new-year": "01-01", "new-year-clock": "01-01", **{k: "12-25" for k in ["santa-eve", "santa-cookies", "santa-morning", "santa-gifts", "santa-friend-green", "santa-friend-pink", "santa-friend-yellow", "santa-friend-elf"]}}
TIMES = {"new-year-eve": "23:59:02", "new-year": "00:00:02", "new-year-clock": "00:01:02", "good-morning": "07:00:20", "hour-cheer": "15:00:20", "party-time": "17:00:20",
         "lunch-soup": "12:35:20", "lunch-sandwich": "12:35:20", "lunch-pizza": "12:35:20", "snack-cookies": "15:35:20", "snack-apple": "15:35:20",
         "ice-cream-cart": "14:20:20", "dinner-with-cat": "19:35:20"}


def run(*args):
    return subprocess.run([E, *args], cwd=project, capture_output=True, text=True).stdout


os.makedirs(out, exist_ok=True)
os.makedirs(f"{work}/raw", exist_ok=True)
durations = {}
for sid in ids:
    run("restart-bar")
    run("time", "set", TIMES.get(sid, "23:10:20" if sid in NIGHT else "10:10:20"))
    run("settings", "set", f"preview={sid}:{DAYS[sid]}" if sid in DAYS else f"preview={sid}@{DATES[sid]}" if sid in DATES else f"preview={sid}", "--restart")
    time.sleep(1.5)
    m = re.search(rf"preview {re.escape(sid)}: \d+ frames, (\d+) ms", run("logs", "--since-run"))
    if not m:
        print(sid, "NO PREVIEW LINE", flush=True)
        continue
    ms = int(m.group(1))
    durations[sid] = ms
    raw = f"{work}/raw/{sid}.gif"
    # The emulator records at most 750 frames into a GIF: a long scenario is recorded at fewer frames a second.
    seconds = ms // 1000 + 1
    run("record", "--gif", "--seconds", str(seconds), *(["--fps", str(750 // seconds)] if seconds * 25 > 750 else []), "--out", raw)
    delays = [int(x) for x in subprocess.run(["magick", "identify", "-format", "%T\n", raw], capture_output=True, text=True).stdout.split()]
    target, acc, keep, last = round(ms / 10), 0, len(delays) - 1, delays[-1] if delays else 2
    for i, d in enumerate(delays):
        if acc + d >= target:
            keep, last = i, target - acc
            break
        acc += d
    subprocess.run(["magick", f"{raw}[0-{keep}]", "-coalesce", "(", "-clone", str(keep), "-set", "delay", str(max(last, 2)), ")",
                    "-delete", str(keep), "-loop", "0", "-layers", "Optimize", f"{out}/{sid}.gif"])
    print(sid, ms, keep + 1, flush=True)

known = {}
path = f"{project}/tools/durations.txt"
if os.path.exists(path):
    known = dict(line.split() for line in open(path))
known.update({k: str(v) for k, v in durations.items()})
open(path, "w").write("".join(f"{k} {v}\n" for k, v in sorted(known.items())))
run("restart-bar")
run("time", "reset")
run("settings", "set", "preview=", "--restart")
print("done", len(durations), flush=True)
