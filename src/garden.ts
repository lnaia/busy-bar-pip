// Pip's garden: the one thing the app remembers between launches.
// It lives on a nine-day cycle, counted in calendar days from the day it was planted:
// three days growing, three in bloom, three decaying, and then it starts over.

import type { Prop } from "./engine";
import type { SpriteName } from "./sprites";

/** The day the garden was planted and the day a gift last sped it up, as day numbers. Null: not yet. */
export type Garden = { start: number | null; boosted: number | null };

const KEY = "garden";
const CYCLE = 9;
const PHASES = ["garden-growing", "garden-bloom", "garden-decay"];

/** The local calendar day as a number that grows by one each midnight. */
export function dayNumber(date: Date): number {
  return Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / 86400000);
}

export function loadGarden(): Garden {
  const parts = (localStorage.getItem(KEY) ?? "").split(",");
  const start = parts[0] === "" ? NaN : Number(parts[0]);
  const boosted = parts.length < 2 || parts[1] === "" ? NaN : Number(parts[1]);
  return { start: isNaN(start) ? null : start, boosted: isNaN(boosted) ? null : boosted };
}

// Written when the garden is planted and when a gift speeds it up: at most once a day.
function save(g: Garden): void {
  localStorage.setItem(KEY, `${g.start ?? ""},${g.boosted ?? ""}`);
}

/** The garden's day in its cycle, 0 to 8, or -1 before it is planted. */
export function gardenDay(g: Garden, today: number): number {
  if (g.start === null) return -1;
  return (((today - g.start) % CYCLE) + CYCLE) % CYCLE;
}

/** The garden as it is drawn all day: one small sprite at the left end of the floor. Empty before it is planted. */
export function smallGarden(g: Garden, today: number): Prop[] {
  const day = gardenDay(g, today);
  return day < 0 ? [] : [{ sprite: `garden-${day}` as SpriteName, x: 0, y: 10 }];
}

const HEADS: SpriteName[] = ["head-pink", "head-yellow", "head-red"];
const BUDS: SpriteName[] = ["petal", "spark", "bud-red"];
/** The plants of the wide garden: this many, this far apart, and from this x on they stand under the clock. */
const PLANTS = 14;
const PLANT_STEP = 5;
const UNDER_CLOCK = 50;
const FLOOR = 15;
/** The tallest a plant under the clock may be, so a row of black stays between them. */
const UNDER_CLOCK_MAX = 6;

/**
 * The same garden across the whole display, as a garden visit shows it: fourteen plants, each a stem and a head.
 * A plant under the corner clock is one pixel lower than it would be elsewhere.
 */
export function wideGarden(g: Garden, today: number): Prop[] {
  const day = gardenDay(g, today);
  const out: Prop[] = [];
  if (day < 0) return out;
  for (let i = 0; i < PLANTS; i++) {
    const x = 2 + i * PLANT_STEP;
    const low = x >= UNDER_CLOCK ? 1 : 0;
    const kind = i % 3;
    if (day === 0) {
      out.push({ sprite: "seed", x, y: FLOOR });
    } else if (day === 1) {
      out.push({ sprite: `stem-${2 - low}` as SpriteName, x, y: FLOOR - 1 + low });
    } else if (day === 2) {
      const h = 3 + (kind === 0 ? 1 : 0) - low;
      out.push({ sprite: `stem-${h}` as SpriteName, x, y: FLOOR + 1 - h }, { sprite: BUDS[kind], x, y: FLOOR - h });
    } else if (day <= 6) {
      // In bloom: the first day a pixel shorter. Day 6, the first of decay: the head hangs to one side.
      const tall = 6 + kind - low - (day === 3 ? 1 : 0) - (day === 6 ? 1 : 0);
      const h = low === 1 ? Math.min(tall, UNDER_CLOCK_MAX) : tall;
      const top = FLOOR + 1 - h;
      out.push({ sprite: `stem-${h - 3}` as SpriteName, x, y: top + 3 }, { sprite: HEADS[kind], x: day === 6 ? x : x - 1, y: day === 6 ? top + 1 : top });
    } else if (day === 7) {
      const h = 3 + kind - low;
      out.push({ sprite: `dry-${h}` as SpriteName, x, y: FLOOR + 1 - h }, { sprite: "husk", x: x + (i % 2 === 0 ? 1 : -1), y: FLOOR + 1 - h });
    } else {
      const h = 2 + (kind === 0 ? 1 : 0) - low;
      out.push({ sprite: `dry-${h}` as SpriteName, x, y: FLOOR + 1 - h });
    }
  }
  return out;
}

/**
 * The flags the garden sets: "garden-new" before it is planted, then its phase, and "garden-boost" while
 * a gift can still speed it up: in the growing phase, once a day.
 */
export function gardenFlags(g: Garden, today: number): string[] {
  const day = gardenDay(g, today);
  if (day < 0) return ["garden-new"];
  const phase = PHASES[Math.floor(day / 3)];
  return phase === PHASES[0] && g.boosted !== today ? [phase, "garden-boost"] : [phase];
}

/** What a scenario's `effect` does to the garden. `keep` false leaves the saved garden alone. */
export function gardenEffect(g: Garden, effect: string, today: number, keep: boolean): void {
  if (effect === "garden:plant") {
    g.start = today;
  } else if (effect === "garden:grow" && g.start !== null && g.boosted !== today) {
    g.start -= 1;
    g.boosted = today;
  } else {
    return;
  }
  if (keep) save(g);
}
