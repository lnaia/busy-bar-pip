"""Plays one scenario on BUSY Bar Emulator and writes every frame of it into one picture, in order.

    python3 tools/preview.py juggle
    python3 tools/preview.py garden-enjoy-bloom:5       the garden on day 5 of its cycle (0 to 8, or "new")
    python3 tools/preview.py santa-gifts@12-25          as if it were 25 December
    python3 tools/preview.py asleep --time 23:10:20     with the emulator's clock set

For looking at a scenario without watching it: an AI agent cannot watch a GIF, and a person sees every frame at once.
Needs BUSY Bar Emulator running and ImageMagick (magick). Builds and installs the app first. Writes
media/preview-<id>.png (not committed) and prints its path. Each tile is one frame as shown, with its number and
how long it stayed, measured from the recording, so about a twentieth of a second coarse. The scenario loops while
it is recorded: the first tile is its first frame, give or take one tile.
"""
import os, re, subprocess, sys, tempfile, time

project = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
E = os.path.expanduser("~/.busy-emulator/bin/busy-emulator")
args = sys.argv[1:]
clock = "10:10:20"
# Seconds by which the recording leads the scenario's loop, measured on one machine (negative: the scenario starts
# a little after the setting is set). PIP_LEAD overrides it if the first tile is not the first frame.
LEAD = float(os.environ.get("PIP_LEAD", "-0.45"))
if "--time" in args:
    i = args.index("--time")
    clock = args[i + 1]
    del args[i:i + 2]
if len(args) != 1:
    sys.exit(__doc__)
what = args[0]
sid = re.split("[:@]", what)[0]


def run(*a):
    r = subprocess.run([E, *a], cwd=project, capture_output=True, text=True)
    return r.stdout + r.stderr


built = run("dev", "--once")
if "is running" not in built:
    sys.exit(built.strip())
work = tempfile.mkdtemp(prefix="pip-preview-")
try:
    run("time", "set", clock)
    run("settings", "set", f"preview={what}", "--restart")
    began = time.time()
    time.sleep(1.5)
    log = run("logs", "--since-run")
    m = re.search(rf"preview {re.escape(sid)}: (\d+) frames, (\d+) ms", log)
    if not m:
        errors = [l for l in log.split("\n") if re.search(r"rror|xpected", l)]
        sys.exit(f"{sid} did not start: no scenario has that id, or the app failed.\n" + "\n".join(errors[-5:]))
    frames, ms = int(m.group(1)), int(m.group(2))
    raw = f"{work}/raw.gif"
    # The scenario loops. Wait for the start of a loop, so that the first tile is the first frame, give or take a tile.
    time.sleep((ms - (time.time() - began + LEAD) * 1000 % ms) / 1000)
    seconds = ms // 1000 + 1
    run("record", "--gif", "--seconds", str(seconds), *(["--fps", str(750 // seconds)] if seconds * 25 > 750 else []), "--out", raw)
    subprocess.run(["magick", raw, "-coalesce", "+repage", f"{work}/f-%04d.png"])
    info = subprocess.run(["magick", "identify", "-format", "%T %#\n", raw], capture_output=True, text=True).stdout.split("\n")
    names = sorted(f for f in os.listdir(work) if f.startswith("f-"))
    sigs = [subprocess.run(["magick", "identify", "-format", "%#", f"{work}/{n}"], capture_output=True, text=True).stdout for n in names]
    delays = [int(line.split()[0]) * 10 for line in info if line.strip()]
    tiles, total = [], 0
    for n, sig, d in zip(names, sigs, delays):
        if total >= ms:
            break
        if tiles and tiles[-1][1] == sig:
            tiles[-1][2] += d
        else:
            tiles.append([n, sig, d])
        total += d
    os.makedirs(f"{project}/media", exist_ok=True)
    out = f"{project}/media/preview-{sid}.png"
    fonts = [f for f in ["/System/Library/Fonts/Helvetica.ttc", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "C:/Windows/Fonts/arial.ttf"] if os.path.exists(f)]
    cmd = ["magick", "montage"] + (["-font", fonts[0]] if fonts else [])
    for k, (n, _, d) in enumerate(tiles):
        cmd += (["-label", f"{k + 1}: {d} ms"] if fonts else []) + [f"{work}/{n}"]
    cols = 2 if len(tiles) <= 12 else 3
    cmd += ["-tile", f"{cols}x", "-geometry", "432x96+6+4", "-filter", "point", "-background", "#222222", "-fill", "#dddddd", "-pointsize", "13", out]
    subprocess.run(cmd)
    errors = [l for l in run("logs", "--since-run").split("\n") if re.search(r"rror|xpected", l)]
    print(f"{out}\n{sid}: {frames} frames in the source, {ms} ms, {len(tiles)} different pictures on screen.")
    if errors:
        print("Errors in the app's log:\n" + "\n".join(errors[-5:]))
finally:
    run("time", "reset")
    run("settings", "set", "preview=", "--restart")
