"""Reads Pip's scenarios out of the source, for the tools: which files, which scenarios, their descriptions and groups."""
import os, re

project = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def scenario_files():
    """The scenario files, in the order src/scenarios/index.ts puts them together."""
    index = open(f"{project}/src/scenarios/index.ts").read()
    return [f"src/scenarios/{name}.ts" for name in re.findall(r'^import \{ [A-Z_]+_SCENARIOS \} from "\./([a-z-]+)";', index, re.M)]


def scenarios():
    """Every scenario, in order: id, file, line, about, group (title, intro) and block (its source text)."""
    out, group = [], None
    for path in scenario_files():
        lines = open(f"{project}/{path}").read().split("\n")
        about, found = None, []
        for n, line in enumerate(lines):
            g = re.match(r"\s*// group: (.+)", line)
            a = re.match(r"\s*// about: (.+)", line)
            i = re.search(r'\bid: "([a-z0-9-]+)"', line)
            if g:
                title, _, intro = g.group(1).partition(" :: ")
                group = (title.strip(), intro.strip())
            elif a:
                about = a.group(1).strip()
            elif i:
                found.append({"id": i.group(1), "file": path, "line": n + 1, "about": about, "group": group})
                about = None
        for k, s in enumerate(found):
            end = found[k + 1]["line"] - 1 if k + 1 < len(found) else len(lines)
            s["block"] = "\n".join(lines[s["line"] - 1:end])
        out += found
    return out


def groups():
    """The groups in order of first appearance: (title, intro, [ids])."""
    out = []
    for s in scenarios():
        if s["group"] is None:
            continue
        title, intro = s["group"]
        for g in out:
            if g[0] == title:
                g[2].append(s["id"])
                break
        else:
            out.append((title, intro, [s["id"]]))
    return out
