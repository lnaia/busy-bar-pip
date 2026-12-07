// Builds the frames of every scenario once and checks them, without a BUSY Bar or the emulator.
// A scenario's frames are built when it is about to play, so a mistake in them does not show when the app starts.
// This runs with the type check (`busy-emulator typecheck`, and `npm run typecheck` in CI) and shows it there.

import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = mkdtempSync(join(tmpdir(), "pip-frames-"));
const files = ["engine.ts", "sprites.ts", "flags.ts", "actions.ts", ...readdirSync(join(root, "src/scenarios")).map((f) => "scenarios/" + f)];
for (const file of files) {
  const js = ts.transpileModule(readFileSync(join(root, "src", file), "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, verbatimModuleSyntax: true },
  }).outputText.replace(/(from\s+")(\.[^"]+)(")/g, "$1$2.mjs$3");
  const to = join(out, file.replace(/\.ts$/, ".mjs"));
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to, js);
}

const problems = [];
let count = 0;
let frameCount = 0;
try {
  const { PROPS } = await import(pathToFileURL(join(out, "sprites.mjs")).href);
  const { SCENARIOS, build } = await import(pathToFileURL(join(out, "scenarios/index.mjs")).href);
  for (const scenario of SCENARIOS) {
    count += 1;
    let frames;
    try {
      frames = build(scenario);
    } catch (err) {
      problems.push(`${scenario.id}: building its frames failed: ${err?.message ?? err}`);
      continue;
    }
    if (!Array.isArray(frames) || frames.length === 0) {
      problems.push(`${scenario.id}: no frames`);
      continue;
    }
    frameCount += frames.length;
    frames.forEach((frame, i) => {
      if (frame === null || typeof frame !== "object") problems.push(`${scenario.id}: frame ${i} is not a frame`);
      else if (typeof frame.ms !== "number" || !(frame.ms > 0)) problems.push(`${scenario.id}: frame ${i} has no duration`);
      else for (const prop of frame.props ?? []) if (PROPS[prop.sprite] === undefined) problems.push(`${scenario.id}: frame ${i} shows "${prop.sprite}", which is not a sprite`);
    });
  }
} finally {
  rmSync(out, { recursive: true, force: true });
}

for (const p of problems) console.error(p);
console.log(`${count} scenarios built, ${frameCount} frames, ${problems.length} problems.`);
process.exit(problems.length > 0 ? 1 : 0);
