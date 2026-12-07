"""Plays every scenario once on BUSY Bar Emulator and prints the heap peak of each.

    python3 tools/heap.py                 every scenario, about a quarter of an hour
    python3 tools/heap.py birth picnic    only these

A scenario's frames are built when it is about to play, so the memory a scenario needs shows only while it plays.
This plays each one alone, as a preview, leaves the app with Back and reads the peak the app prints on exit. It
also reports a scenario that logs an error, that the app does not know, or whose length differs from
tools/durations.txt. Needs BUSY Bar Emulator running. Builds and installs the app first, and puts the emulator's
clock and the preview setting back when it ends.
"""
import os, re, subprocess, sys, time

project = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
E = os.path.expanduser("~/.busy-emulator/bin/busy-emulator")
HEAP = 384
FREE = 100


def run(*a):
    r = subprocess.run([E, *a], cwd=project, capture_output=True, text=True)
    return r.stdout + r.stderr


durations = dict((l.split()[0], int(l.split()[1])) for l in open(f"{project}/tools/durations.txt") if l.strip())
ids = sys.argv[1:] or list(durations)
unknown = [i for i in ids if i not in durations]
if unknown:
    sys.exit(f"Not in tools/durations.txt: {', '.join(unknown)}. Record it first: python3 tools/record.py <id>")
built = run("dev", "--once")
if "is running" not in built:
    sys.exit(built.strip())
problems, peaks = [], []
try:
    run("time", "set", "10:10:20")
    for sid in ids:
        run("settings", "set", f"preview={sid}", "--restart")
        time.sleep(durations[sid] / 1000 + 5)
        run("press", "back")
        time.sleep(2)
        log = run("logs", "--since-run", "--lines", "200")
        played = re.search(rf"preview {re.escape(sid)}: (\d+) frames, (\d+) ms", log)
        peak = re.findall(r"heap peak ([\d.]+)", log)
        errors = [l.strip() for l in log.split("\n") if re.search(r"rror|Uncaught|has no frames", l)]
        if played is None:
            problems.append(f"{sid}: the app did not play it")
        elif int(played.group(2)) != durations[sid]:
            problems.append(f"{sid}: {played.group(2)} ms, but tools/durations.txt says {durations[sid]}")
        if not peak:
            problems.append(f"{sid}: no heap peak in the log")
        else:
            peaks.append((float(peak[-1]), sid))
            if float(peak[-1]) > HEAP - FREE:
                problems.append(f"{sid}: heap peak {peak[-1]} KiB leaves less than {FREE} of {HEAP} KiB free")
        problems += [f"{sid}: {e}" for e in errors]
        print(f"{sid:24} {peak[-1] if peak else '?':>6} KiB  {played.group(1) if played else '?':>4} frames")
finally:
    run("settings", "set", "preview=", "--restart")
    run("time", "reset")
for p in problems:
    print(p)
if peaks:
    top = max(peaks)
    print(f"{len(peaks)} scenarios played. Highest heap peak: {top[0]} of {HEAP} KiB ({top[1]}). {len(problems)} problems.")
sys.exit(1 if problems else 0)
