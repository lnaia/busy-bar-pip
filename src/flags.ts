// The flags a scenario can name in `if`, `unless` and `sets`.

import type { TimeWindow } from "./engine";

/**
 * Flags, each set between two times of day. A scenario names them in `if` and `unless`.
 * The optional companion program can set more while it is reachable: "party", and "camping" on any night.
 * The app sets some itself: "odd-hour" or "even-hour", and the garden's (garden.ts): "garden-new" before it is
 * planted, then "garden-growing", "garden-bloom" or "garden-decay", and "garden-boost" while a gift can speed it up;
 * and the holiday season's (season.ts): "holiday" with "advent" (1 to 24 December) or "xmas" (the 25th), and "dress-up" until the day's costume is on.
 */
export const FLAGS = {
  night: { from: "22:00", to: "07:00" },
  morning: { from: "07:00", to: "12:00" },
  // Friday and Saturday nights.
  camping: { from: "22:00", to: "07:00", days: [5, 6] },
} satisfies Record<string, TimeWindow>;

/** Every flag there is: the time windows above, and the ones the app, the garden, the season and the companion set. */
export type FlagName =
  | keyof typeof FLAGS
  | "odd-hour" | "even-hour"
  | "garden-new" | "garden-growing" | "garden-bloom" | "garden-decay" | "garden-boost" | "gardening"
  | "holiday" | "advent" | "xmas" | "dress-up"
  | "born"
  | "playing" | "picnic" | "frog" | "bunny" | "bugs"
  | "new-year-eve" | "new-year-day"
  | "party" | "away";
