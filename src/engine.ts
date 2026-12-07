// The scenario engine: what a scenario is, which one plays next, and how one frame becomes a picture.
// Nothing here knows about a particular scenario. Scenarios are data, in scenarios.ts.

import { ARMS, EYES, FEET, HEAD, LOOK, MOUTHS, PALETTE, PROPS, PUPILS, WEAR } from "./sprites";
import type { ArmName, EyesName, LookName, MouthName, SpriteName, WearName } from "./sprites";
import type { FlagName } from "./flags";

type Digit = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9";
/** What can start a scenario. The list is with `on`, below. */
export type Trigger = "idle" | "rest" | "launch" | "hour" | "hourly" | "dress" | `time:${Digit}${Digit}:${Digit}${Digit}` | `around:${Digit}${Digit}:${Digit}${Digit}` | "button:start" | "button:ok" | "wheel";
/** What a scenario can change when it ends. */
export type Effect = "garden:plant" | "garden:grow" | "holiday:dressed" | "birth:born";

/** A sprite from PROPS, placed by its top-left corner in display pixels. */
export type Prop = { sprite: SpriteName; x: number; y: number };

/** One step of a scenario: how Pip and the stage look, and for how long. */
export type Frame = {
  /** How long the frame stays, in milliseconds. */
  ms: number;
  /** A name from EYES. Default "open". */
  eyes?: EyesName;
  /** A name from MOUTHS. Default "smile". */
  mouth?: MouthName;
  /** A name from LOOK: where the pupils point, for eyes that have pupils. Default "forward". */
  look?: LookName;
  /** A name from ARMS, for Pip's right arm (the one next to the clock). Default "down". */
  arm?: ArmName;
  /** The same for the left arm. Default "down". */
  armLeft?: ArmName;
  /** Pip's offset from the home position, in pixels. Negative y is up. */
  x?: number;
  y?: number;
  /**
   * Sprites from PROPS, placed by their top-left corner in display pixels. x 0 to 23 is the stage;
   * from 24 on a prop is over the clock, which costs a second, larger picture: use it for a moment that needs it.
   */
  props?: Prop[];
  /** The clock's colour for this frame, "#RRGGBBAA". Default: the scenario's, then white. */
  clock?: string;
  /** Pip is not drawn: before hatching, or off stage. */
  hidden?: boolean;
  /** A name from WEAR that Pip wears in this frame in place of the season's costume, or "none". */
  wear?: WearName | "none" | "today";
  /** How far what stands behind Pip (the garden, the season's decoration) is on its way out, in pixels: down into the floor, or up if it hangs high. Set by the transitions between scenarios. */
  sink?: number;
};

export type Scenario = {
  id: string;
  /**
   * What starts it:
   * - "idle": whenever nothing else plays. The ones that fit take turns in a shuffled order;
   * - "rest": the short pause between two idle scenarios;
   * - "launch": the app started;
   * - "hour": the minute became :00;
   * - "hourly": once an hour, at a minute drawn at random from :05 to :55;
   * - "dress": after any scenario ends, while Pip has not put on the day's holiday costume;
   * - "time:HH:MM": that minute began;
   * - "around:HH:MM": once a day, at a minute drawn at random in the quarter of an hour that starts then. With several, one is drawn by weight;
   * - "button:start", "button:ok": a short press. With several for one button, one is drawn by weight;
   * - "wheel": the wheel turned.
   */
  on: Trigger;
  /** Flags that must all be set, e.g. ["night"]. */
  if?: FlagName[];
  /** Flags that must all be clear. */
  unless?: FlagName[];
  /** How often it is picked compared with the others that fit. Default 1. */
  weight?: number;
  /** The clock's colour while it plays. */
  clock?: string;
  /** Flags that are set while it plays, for what happens during it: a gift while "gardening". */
  sets?: FlagName[];
  /** What it changes when it ends: "garden:plant" plants the garden, "garden:grow" ages it by a day,
   * "holiday:dressed" notes that Pip has put on the day's holiday costume; "birth:born" notes that Pip has hatched, so the birth does not play again. */
  effect?: Effect;
  /** The garden is not drawn behind it: the scenario needs the whole floor. */
  bare?: boolean;
  /**
   * The garden covers the whole display while it plays, and the clock is small, in the top-right corner
   * with a pixel of black around it: keep everything out of x 50 and up, y 0 to 9.
   */
  wide?: boolean;
  /** Only the clock in the corner, as in `wide`, for a scenario that uses the whole display. */
  corner?: boolean;
  /** A "time:" scenario may cut this one short: for a scenario that fills its minute and hands over to the next. */
  yields?: boolean;
  /** A function that returns the frames, in order: `() => [ ... ]`. Called each time the scenario is about to play, so only what plays is in memory. */
  frames: () => Frame[];
};

/**
 * A flag that is set between two times of day, "HH:MM". `to` earlier than `from` means past midnight.
 * `days` limits it to the weekdays it starts on (0 is Sunday): a Friday night lasts into Saturday morning.
 */
export type TimeWindow = { from: string; to: string; days?: number[] };

export type Flags = Record<string, boolean>;

/** The stage: the left part of the 72x16 display. The clock has the rest. */
export const STAGE_W = 24;
export const STAGE_H = 16;
/** The whole display's width. What is right of the stage is drawn over the clock. */
const DISPLAY_W = 72;
/** Pip's home position on the stage: standing on the bottom row. */
const HOME_X = 5;
const HOME_Y = 8;
/** Pip's width: the left arm mirrors the right one across it. */
const PIP_W = 9;

const minutesOf = (hhmm: string): number => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** The time-of-day flags that are set at `minuteOfDay` (0 to 1439) of `weekday` (0 is Sunday). */
export function timeFlags(windows: Record<string, TimeWindow>, minuteOfDay: number, weekday: number): Flags {
  const flags: Flags = {};
  for (const name of Object.keys(windows)) {
    const w = windows[name];
    const from = minutesOf(w.from);
    const to = minutesOf(w.to);
    const pastMidnight = from > to;
    let set = pastMidnight ? minuteOfDay >= from || minuteOfDay < to : minuteOfDay >= from && minuteOfDay < to;
    if (set && w.days !== undefined) {
      // After midnight the window is still the one that began the day before.
      const began = pastMidnight && minuteOfDay < to ? (weekday + 6) % 7 : weekday;
      set = w.days.indexOf(began) >= 0;
    }
    flags[name] = set;
  }
  return flags;
}

function allowed(s: Scenario, flags: Flags): boolean {
  for (const f of s.if ?? []) if (!flags[f]) return false;
  for (const f of s.unless ?? []) if (flags[f]) return false;
  return true;
}

/**
 * The scenario to play for `on`, or null when none fits the flags. With several, one is drawn by weight;
 * `avoid` (the one that just played) is left out when there is another choice.
 */
/** The scenarios that `on` starts and the flags allow, in the order they are written. */
export function fitting(all: Scenario[], on: string, flags: Flags): Scenario[] {
  return all.filter((s) => s.on === on && allowed(s, flags));
}

/**
 * The ids in a new random order: not the same order as `previous`, and not starting with `last`,
 * so that a round of idle scenarios neither repeats the round before nor plays one scenario twice in a row.
 */
export function shuffled(ids: string[], previous: string[], last: string): string[] {
  const order = ids.slice();
  for (let attempt = 0; attempt < 6; attempt++) {
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = order[i];
      order[i] = order[j];
      order[j] = t;
    }
    if (order.length < 2 || (order[0] !== last && (order.length < 3 || order.join(",") !== previous.join(",")))) break;
  }
  if (order.length > 1 && order[0] === last) {
    order[0] = order[1];
    order[1] = last;
  }
  return order;
}

/** How a scenario uses the display, and the clock's colour in one of its frames. */
export type Layout = { bare: boolean; wide: boolean; corner: boolean; color: string };

const BLACK = "#000000FF";

/** A colour between two "#RRGGBBAA" colours: `t` 0 is `a`, 1 is `b`. */
export function mix(a: string, b: string, t: number): string {
  let out = "#";
  for (let i = 1; i < 7; i += 2) {
    const x = parseInt(a.slice(i, i + 2), 16);
    const y = parseInt(b.slice(i, i + 2), 16);
    const v = Math.round(x + (y - x) * t).toString(16);
    out += v.length < 2 ? "0" + v : v;
  }
  return (out + "FF").toUpperCase();
}

/** A prop on its way out, `part` (0 to 1) of the way: off the nearer side of the stage, or up and away if it is over the clock. */
function leaving(p: Prop, part: number): Prop {
  const rows = PROPS[p.sprite];
  const w = rows[0].length;
  if (p.x >= 0 && p.x + w <= STAGE_W) {
    const left = p.x + w / 2 < STAGE_W / 2;
    return { sprite: p.sprite, x: p.x + Math.round((left ? -(p.x + w) : STAGE_W - p.x) * part), y: p.y };
  }
  return { sprite: p.sprite, x: p.x, y: p.y - Math.round((p.y + rows.length) * part) };
}

/**
 * The frames that lead from one scenario's frame to the first frame of the next, so that nothing jumps:
 * props the next one does not show leave the stage, Pip walks to where the next one starts, the clock's colour
 * blends, and the garden sinks into the floor or rises out of it. Where the clock changes size it dims to black
 * in `out`, in the old layout, and brightens again in `into`, in the new one. Both are empty when nothing differs.
 * `quick` is for an event that cuts in: fewer and shorter steps.
 */
export function bridge(from: Frame, old: Layout, to: Frame, next: Layout, quick: boolean): { out: Frame[]; into: Frame[] } {
  const steps = quick ? 2 : 3;
  const ms = quick ? 100 : 120;
  const keep: Prop[] = [];
  const leave: Prop[] = [];
  for (const p of from.props ?? []) {
    let stays = false;
    for (const q of to.props ?? []) if (q.sprite === p.sprite) stays = true;
    (stays ? keep : leave).push(p);
  }

  const fx = from.x ?? 0;
  const tx = to.x ?? 0;
  const far = Math.abs(tx - fx);
  const walks = from.hidden !== true && to.hidden !== true && far > 0;
  const stride = Math.max(2, Math.ceil(far / (quick ? 3 : 6)));
  const resizes = old.corner !== next.corner;
  const target = resizes ? BLACK : next.color;
  // Which garden is behind Pip: none, the small one, or the one across the display.
  const gardenOld = old.wide ? 2 : old.bare ? 0 : 1;
  const gardenNew = next.wide ? 2 : next.bare ? 0 : 1;
  const sinks = gardenOld !== gardenNew && gardenOld !== 0;
  const rises = gardenOld !== gardenNew && gardenNew !== 0;

  const n = Math.max(leave.length > 0 ? steps : 0, walks ? Math.ceil(far / stride) : 0, old.color !== target ? 2 : 0, sinks ? 3 : 0);
  const out: Frame[] = [];
  for (let i = 1; i <= n; i++) {
    const props = keep.slice();
    if (i < steps) for (const p of leave) props.push(leaving(p, i / steps));
    const moved = Math.min(far, stride * i);
    out.push({
      ms,
      x: walks ? fx + (tx > fx ? moved : -moved) : fx,
      y: walks && moved < far ? i % 2 : 0,
      look: walks && moved < far ? (tx > fx ? "right" : "left") : "forward",
      hidden: from.hidden,
      props,
      clock: mix(old.color, target, i / n),
      sink: sinks ? Math.round(((gardenOld === 2 ? 12 : 6) * i) / n) : 0,
    });
  }

  const into: Frame[] = [];
  if (resizes || rises) {
    for (let j = 1; j <= steps; j++) {
      into.push({
        ms,
        x: tx,
        hidden: to.hidden,
        clock: resizes ? mix(BLACK, next.color, j / steps) : next.color,
        sink: rises ? Math.round((gardenNew === 2 ? 12 : 6) * (1 - j / steps)) : 0,
      });
    }
  }
  return { out, into };
}

export function pick(all: Scenario[], on: string, flags: Flags, avoid?: string): Scenario | null {
  let fit = all.filter((s) => s.on === on && allowed(s, flags));
  if (fit.length > 1 && avoid !== undefined) fit = fit.filter((s) => s.id !== avoid);
  if (fit.length === 0) return null;

  let total = 0;
  for (const s of fit) total += s.weight ?? 1;
  let roll = Math.random() * total;
  for (const s of fit) {
    roll -= s.weight ?? 1;
    if (roll < 0) return s;
  }
  return fit[fit.length - 1];
}

const COLORS = Object.keys(PALETTE);
const header = (width: number): string =>
  `! XPM2\n${width} ${STAGE_H} ${COLORS.length + 1} 1\n. c none\n` +
  COLORS.map((ch) => `${ch} c ${PALETTE[ch]}`).join("\n") +
  "\n";
const HEADER = header(STAGE_W);
const HEADER_OVER = header(DISPLAY_W - STAGE_W);

/** The picture over the clock when nothing is there: all transparent. */
export const EMPTY_OVER = (() => {
  let row = "";
  for (let x = STAGE_W; x < DISPLAY_W; x++) row += ".";
  let rows = "";
  for (let y = 0; y < STAGE_H; y++) rows += row + "\n";
  return HEADER_OVER + rows;
})();

function put(grid: string[][], x: number, y: number, ch: string): void {
  if (ch !== "." && y >= 0 && y < STAGE_H && x >= 0 && x < grid[y].length) grid[y][x] = ch;
}

function blit(grid: string[][], rows: string[] | undefined, x: number, y: number): void {
  if (rows === undefined) return;
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) put(grid, x + c, y + r, rows[r][c]);
  }
}

/**
 * One frame as two pictures, each XPM2 text for an `xpmbitmap` element: the stage, and what is over the clock.
 * Most frames leave the clock alone, and then `over` is EMPTY_OVER and only the stage is composed.
 * `backdrop` is drawn first, behind everything: the garden and the season's decoration.
 * `wear` is the season's costume, a name from WEAR or null.
 */
export function compose(f: Frame, backdrop: Prop[], wear: string | null): { stage: string; over: string } {
  let reach = f.hidden ? 0 : HOME_X + (f.x ?? 0) + PIP_W + 3;
  for (const list of [backdrop, f.props ?? []]) {
    for (const p of list) {
      const rows = PROPS[p.sprite];
      if (rows !== undefined && rows.length > 0) reach = Math.max(reach, p.x + rows[0].length);
    }
  }
  const width = reach > STAGE_W ? DISPLAY_W : STAGE_W;

  const grid: string[][] = [];
  for (let y = 0; y < STAGE_H; y++) {
    const row: string[] = [];
    for (let x = 0; x < width; x++) row.push(".");
    grid.push(row);
  }

  const sink = f.sink ?? 0;
  for (const p of backdrop) blit(grid, PROPS[p.sprite], p.x, p.y + (sink === 0 ? 0 : p.y < 6 ? -sink : sink));

  if (!f.hidden) {
    const px = HOME_X + (f.x ?? 0);
    const py = HOME_Y + (f.y ?? 0);
    const eyes = f.eyes ?? "open";
    const mouth = f.mouth ?? "smile";

    blit(grid, HEAD, px, py);
    blit(grid, EYES[eyes] ?? EYES.open, px, py + 2);
    blit(grid, MOUTHS[mouth] ?? MOUTHS.smile, px, py + 4);
    blit(grid, FEET, px, py + 6);

    const pupils = PUPILS[eyes];
    if (pupils !== undefined) {
      const look = LOOK[f.look ?? "forward"] ?? LOOK.forward;
      if (pupils.left) put(grid, px + 2 + look[0][0], py + 2 + (pupils.low ? 1 : look[0][1]), "P");
      if (pupils.right) put(grid, px + 5 + look[1][0], py + 2 + (pupils.low ? 1 : look[1][1]), "P");
    }

    for (const [ax, ay] of ARMS[f.arm ?? "down"] ?? []) put(grid, px + ax, py + ay, "B");
    for (const [ax, ay] of ARMS[f.armLeft ?? "down"] ?? []) put(grid, px + PIP_W - 1 - ax, py + ay, "B");

    // A frame's "today" is the day's costume, which the caller passes as `wear` for such a frame.
    const worn = (WEAR as Record<string, { dx: number; dy: number; rows: string[] } | undefined>)[(f.wear === "today" ? null : f.wear) ?? wear ?? "none"];
    if (worn !== undefined) blit(grid, worn.rows, px + worn.dx, py + worn.dy);
  }
  for (const p of f.props ?? []) blit(grid, PROPS[p.sprite], p.x, p.y);

  const stage = HEADER + grid.map((row) => row.slice(0, STAGE_W).join("")).join("\n") + "\n";
  if (width === STAGE_W) return { stage, over: EMPTY_OVER };
  return { stage, over: HEADER_OVER + grid.map((row) => row.slice(STAGE_W).join("")).join("\n") + "\n" };
}
