# Tools

Two scripts that build the manual in [`docs/`](../docs), which GitHub Pages serves from the main branch.

| Script | Does | Needs |
| --- | --- | --- |
| `python3 tools/record.py [id ...]` | Records one looping GIF per scenario into `docs/gifs/` and its length into `tools/durations.txt`. With ids, only those | BUSY Bar Emulator running with the app installed (`busy-emulator dev --once`), ImageMagick |
| `python3 tools/make_docs.py` | Writes `docs/index.html` (the home page, from `tools/landing_template.html`), `docs/manual.html` (every scenario, read from `src/`, with its recording) and the contribution guide, code of ethics and character licence as pages | Python 3 |

After adding or changing a scenario:

```sh
busy-emulator dev --once
python3 tools/record.py your-scenario
python3 tools/make_docs.py
```

`make_docs.py` stops if a scenario has no description or no recording: add its text to `TEXT` and its place to `GROUPS` at the top of the script.

The recorder drives the emulator: it restarts the emulated bar, sets its clock and the app's "Preview scenario" setting for each recording, and puts the clock and the setting back at the end. A scenario that depends on the garden's day or on a date is listed in `DAYS` or `DATES` in the script.
