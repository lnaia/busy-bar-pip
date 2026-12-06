// The holiday season: 1 to 25 December, unless the owner turned the "Holiday season" setting off.
// Each day until the 24th Pip puts on that day's costume once, the first time the app has the stage that day.

import type { Prop } from "./engine";
import type { SpriteName } from "./sprites";

/** Whether the season is on (the setting), and the day number on which Pip last dressed up (null: never). */
export type Season = { on: boolean; dressed: number | null };

const KEY = "dressed";

/** What Pip wears, one a day, in turn. Names from WEAR in sprites.ts. */
const WEARS = ["santa-hat", "antlers", "scarf", "elf-hat", "red-nose", "earmuffs", "bell-collar", "star-top"];
/** What stands on the stage with Pip, one a day: a sprite and where it goes. */
const DECOR: [SpriteName, number, number][] = [["tree", 18, 9], ["lights", 0, 0], ["snowman", 19, 10], ["wreath", 18, 1], ["gift", 18, 12], ["snow", 0, 1], ["elf", 18, 10], ["stocking", 20, 2]];

export function loadSeason(): Season {
  const saved = Number(localStorage.getItem(KEY));
  return { on: true, dressed: saved > 0 ? saved : null };
}

/** Pip put on today's costume. Written once a day. */
export function dressSeason(s: Season, today: number, keep: boolean): void {
  s.dressed = today;
  if (keep) localStorage.setItem(KEY, String(today));
}

/**
 * The flags of the season on `day` of `month` (1 to 12): "holiday" with "advent" (1 to 24 December) or "xmas"
 * (the 25th), and "dress-up" on an advent day until Pip has put on that day's costume. None outside the season.
 */
export function seasonFlags(s: Season, month: number, day: number, today: number): string[] {
  if (month !== 12 || day > 25 || !s.on) return [];
  if (day === 25) return ["holiday", "xmas"];
  return s.dressed === today ? ["holiday", "advent"] : ["holiday", "advent", "dress-up"];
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
