# Tools

Scripts that check and show scenarios, and build the site in [`docs/`](../docs), which GitHub Pages serves from the main branch.

| Script | Does | Needs |
| --- | --- | --- |
| `python3 tools/check.py` | Checks the scenarios as text: descriptions, groups, recordings, duplicate ids, frames under 100 ms, the corner clock's area. CI runs it | Python 3 |
| `python3 tools/preview.py <id>` | Plays one scenario on the emulator and writes `media/preview-<id>.png`, one tile per frame in order. `<id>:5` sets the garden's day, `<id>@12-25` the date, `--time 23:10:20` the clock | BUSY Bar Emulator running, ImageMagick |
| `python3 tools/record.py [id ...]` | Records one looping GIF per scenario into `docs/gifs/` and its length into `tools/durations.txt`. With ids, only those | BUSY Bar Emulator running with the app installed (`busy-emulator dev --once`), ImageMagick |
| `python3 tools/heap.py [id ...]` | Plays every scenario once on the emulator, or only the ones named, and prints the heap peak of each. Reports an error line, an unknown id and a length that differs from `tools/durations.txt` | BUSY Bar Emulator running |
| `node tools/frames_check.mjs` | Builds the frames of every scenario once and fails on one that throws, is empty or names a missing sprite. Part of `busy-emulator typecheck` and of CI | Run through the type check |
| `python3 tools/make_docs.py` | Writes `docs/reference.md` and `docs/llms.txt` for AI agents, `docs/ai.html` from the first section of `AGENTS.md`, `docs/index.html` (the home page, from `tools/landing_template.html`), `docs/manual.html` (every scenario, read from `src/`, with its recording) and the contribution guide, code of ethics and character licence as pages | Python 3 |

After adding or changing a scenario:

```sh
busy-emulator dev --once
python3 tools/record.py your-scenario
python3 tools/make_docs.py
```

`make_docs.py` stops if a scenario has no description or no recording. The description is the `// about:` comment above the scenario's `id` in `src/scenarios/`, and its group is the nearest `// group: Title :: intro` comment above it. `pipsrc.py` is the shared reader of those files.

The recorder drives the emulator: it restarts the emulated bar, sets its clock and the app's "Preview scenario" setting for each recording, and puts the clock and the setting back at the end. A scenario that depends on the garden's day or on a date is listed in `DAYS` or `DATES` in the script.
