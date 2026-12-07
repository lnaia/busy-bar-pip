// What the scenario files share: the clock's colours, the prop helper and the daytime condition.

import type { Frame, Prop, Scenario } from "../engine";
import type { FlagName } from "../flags";
import type { SpriteName } from "../sprites";

export const WHITE = "#FFFFFFFF";
export const NIGHT = "#5F7FB0FF";
export const CAMP = "#C9925AFF";
export const PIP_BLUE = "#8CCBF2FF";
export const SUNRISE = "#FFD966FF";
export const PINK = "#FF5A8AFF";
export const GREEN = "#7CE38BFF";

/** A prop on the stage. */
// The same sprite at the same place is one object, shared by every frame that shows it: a frame list is mostly
// repetition, and the bar has little memory. The table of them lives only while frames are being built.
let made: Record<string, Prop> | null = {};
export const at = (sprite: SpriteName, x: number, y: number): Prop => {
  if (made === null) return { sprite, x, y };
  const key = sprite + "," + x + "," + y;
  return made[key] ?? (made[key] = { sprite, x, y });
};
/**
 * Builds a scenario's frames. The engine calls this when the scenario is about to play and lets go of the frames
 * when it ends: only what is on stage is in memory, so a scenario costs its code however long it runs.
 */
export const build = (scenario: Scenario): Frame[] => {
  made = {};
  try {
    return scenario.frames();
  } finally {
    made = null;
  }
};
/** Called once every scenario file is loaded. */
export const built = (): void => {
  made = null;
};

/** Daytime idle scenarios step aside at night and on the 25th of December in the season. */
export const DAY: FlagName[] = ["night", "xmas"];
