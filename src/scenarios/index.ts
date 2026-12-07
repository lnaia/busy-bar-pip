// What Pip does, and when. This file is data: adding a scenario needs no change to the engine.
//
// A scenario is a function that returns its frames, and the thing that starts it (`on`), optionally limited by flags
// (`if`, `unless`). The fields are described in engine.ts; the sprites and faces are in sprites.ts.
// The stage is the left 24x16 pixels. Pip is 9x8 and stands at x 5, y 8; a prop's x and y are display pixels,
// and from x 24 on it is over the clock. The small things Pip does (wave, hop, walk) are in actions.ts.
// One file per group of scenarios; this one puts them together. A new group is a new file and one line here.

import { GARDEN_SCENARIOS } from "./garden";
import { HOLIDAY_SCENARIOS } from "./holiday";
import { DAY_SCENARIOS } from "./day";
import { PLAY_SCENARIOS } from "./play";
import { NEW_YEAR_SCENARIOS } from "./newyear";
import { BIRTH_SCENARIOS } from "./birth";
import { TIME_SCENARIOS } from "./time";
import { GIFT_SCENARIOS } from "./gifts";
import { ALONE_SCENARIOS } from "./alone";
import { MEAL_SCENARIOS } from "./meals";
import type { Scenario } from "../engine";
import { WHITE, built } from "./shared";

export { FLAGS } from "../flags";
export { build } from "./shared";

export const SCENARIOS: Scenario[] = [
  ...GARDEN_SCENARIOS,
  ...HOLIDAY_SCENARIOS,
  ...DAY_SCENARIOS,
  ...PLAY_SCENARIOS,
  ...NEW_YEAR_SCENARIOS,
  ...BIRTH_SCENARIOS,
  ...TIME_SCENARIOS,
  ...GIFT_SCENARIOS,
  ...ALONE_SCENARIOS,
  ...MEAL_SCENARIOS,
];
built();

/** The clock's colour when a scenario names none. */
export const CLOCK_COLOR = WHITE;
