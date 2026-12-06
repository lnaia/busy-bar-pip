// The holiday season: 1 to 25 December, and only if the owner said yes.
// The app asks once, on screen, and keeps the answer. The "Holiday season" setting can say yes or no instead.

import type { Prop } from "./engine";

/** The saved answer ("yes", "no" or null: not asked yet) and the setting ("ask", "on" or "off"). */
export type Season = { answer: string | null; setting: string };

const KEY = "holiday";

/** What Pip wears, one a day, in turn. Names from WEAR in sprites.ts. */
const WEARS = ["santa-hat", "antlers", "scarf", "elf-hat", "red-nose", "earmuffs", "bell-collar", "star-top"];
/** What stands on the stage with Pip, one a day: a sprite and where it goes. */
const DECOR: [string, number, number][] = [["tree", 18, 9], ["lights", 0, 0], ["snowman", 19, 10], ["wreath", 18, 1], ["gift", 18, 12], ["snow", 0, 1], ["elf", 18, 10], ["stocking", 20, 2]];

export function loadSeason(): Season {
  return { answer: localStorage.getItem(KEY), setting: "ask" };
}

/** Keeps the owner's answer. Written once. */
export function answerSeason(s: Season, yes: boolean, keep: boolean): void {
  s.answer = yes ? "yes" : "no";
  if (keep) localStorage.setItem(KEY, s.answer);
}

/**
 * The flags of the season on `day` of `month` (1 to 12): "asking" while the owner has not answered,
 * then "holiday" with "advent" (1 to 24 December) or "xmas" (the 25th). None outside the season or after a no.
 */
export function seasonFlags(s: Season, month: number, day: number): string[] {
  if (month !== 12 || day > 25 || s.setting === "off") return [];
  if (s.setting !== "on" && s.answer === null) return ["asking"];
  if (s.setting !== "on" && s.answer !== "yes") return [];
  return ["holiday", day === 25 ? "xmas" : "advent"];
}

/** What Pip wears on `day` of December in the season: a different pairing of costume and decoration each day. */
export function seasonWear(day: number): string {
  return day >= 25 ? "santa" : WEARS[(day - 1) % WEARS.length];
}

/** The decoration of that day. The 25th has none: Pip's gifts have the stage. */
export function seasonDecor(day: number): Prop[] {
  if (day >= 25) return [];
  // Every eight days the decorations shift by three against the costumes, so no pairing comes twice.
  const d = DECOR[(day - 1 + 3 * Math.floor((day - 1) / WEARS.length)) % DECOR.length];
  return [{ sprite: d[0], x: d[1], y: d[2] }];
}
