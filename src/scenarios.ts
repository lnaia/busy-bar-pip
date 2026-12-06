// What Pip does, and when. This file is data: adding a scenario needs no change to the engine.
//
// A scenario is a list of frames and the thing that starts it (`on`), optionally limited by flags
// (`if`, `unless`). The fields are described in engine.ts; the sprites and faces are in sprites.ts.
// The stage is the left 24x16 pixels. Pip is 9x8 and stands at x 5, y 8; a prop's x and y are display pixels,
// and from x 24 on it is over the clock. The small things Pip does (wave, hop, walk) are in actions.ts.

import type { Frame, Scenario, TimeWindow } from "./engine";
import { blink, breathe, cheer, glance, hop, lookAround, munch, place, repeat, wave, walk } from "./actions";

/**
 * Flags, each set between two times of day. A scenario names them in `if` and `unless`.
 * The optional companion program can set more while it is reachable: "party", and "camping" on any night.
 * The app sets some itself: "odd-hour" or "even-hour", and the garden's (garden.ts): "garden-new" before it is
 * planted, then "garden-growing", "garden-bloom" or "garden-decay", and "garden-boost" while a gift can speed it up;
 * and the holiday season's (season.ts): "asking", then "holiday" with "advent" (1 to 24 December) or "xmas" (the 25th).
 */
export const FLAGS: Record<string, TimeWindow> = {
  night: { from: "22:00", to: "07:00" },
  morning: { from: "07:00", to: "12:00" },
  // Friday and Saturday nights.
  camping: { from: "22:00", to: "07:00", days: [5, 6] },
};

const WHITE = "#FFFFFFFF";
const NIGHT = "#5F7FB0FF";
const CAMP = "#C9925AFF";
const PIP_BLUE = "#8CCBF2FF";
const SUNRISE = "#FFD966FF";
const PINK = "#FF5A8AFF";
const GREEN = "#7CE38BFF";

/** A prop on the stage. */
const at = (sprite: string, x: number, y: number) => ({ sprite, x, y });

/** Daytime idle scenarios step aside at night, while a party runs, and on the 25th of December in the season. */
const DAY = ["night", "party", "xmas"];

// The birth: the hole the bird leaves in the clock, and the three pieces that fall out of it.
const hole = (size: number) => at(`damage-${size}`, 32, 4);
const PIECE_A = at("chunk", 1, 14);
const PIECE_B = at("chunk", 21, 14);
const PIECE_C = at("chunk", 16, 14);
/** Where Pip stands to put a piece back. */
const AT_CLOCK = 18;

/** Pip walks with a piece of the clock on its head. */
const carry = (from: number, to: number): Frame[] =>
  walk(from, to, 4).map((f) => ({
    ...f,
    arm: "up1",
    armLeft: "up1",
    props: [at("chunk", 9 + (f.x ?? 0), 6 + (f.y ?? 0))],
  }));

/**
 * Pip walks from `from` to stand at `stand` beside `piece`, lifts it, carries it to the clock and fits it in.
 * `size` is the hole before, `rest` the pieces still on the floor.
 */
function mend(from: number, stand: number, piece: { sprite: string; x: number; y: number }, size: number, rest: Frame["props"] = []): Frame[] {
  const look = piece.x < 5 + stand ? "left" : "right";
  const after = size > 1 ? [hole(size - 1)] : [];
  return [
    ...place({ props: [hole(size), ...rest, piece] }, [
      ...walk(from, stand, 4),
      { ms: 300, x: stand, look, mouth: "o" },
    ]),
    ...place({ props: [hole(size), ...rest] }, [
      { ms: 250, x: stand, eyes: "happy", arm: "up1", armLeft: "up1", props: [at("chunk", 9 + stand, 6)] },
      ...carry(stand, AT_CLOCK),
      { ms: 220, x: AT_CLOCK, y: -3, look: "right", mouth: "open", arm: "up2", armLeft: "up1", props: [at("chunk", 33, 5)] },
    ]),
    { ms: 300, x: AT_CLOCK, eyes: "happy", mouth: "open", arm: "up2", clock: SUNRISE, props: [...after, ...rest, at("spark", 31, 3), at("spark", 39, 2)] },
    { ms: 250, x: AT_CLOCK, look: "right", props: [...after, ...rest] },
  ];
}

/** One bar of dancing next to the speaker, with the friends Pip invited and more eyes in the dark. */
const DISCO: Frame[] = [
  { ms: 260, x: 4, eyes: "happy", arm: "up1", clock: PINK, props: [at("speaker", 0, 9), at("friend-pink", 0, 5), at("friend-green", 19, 12), at("friend-yellow", 18, 4), at("note", 7, 3), at("guest", 11, 0)] },
  { ms: 260, x: 5, y: 1, eyes: "happy", mouth: "open", armLeft: "up1", clock: SUNRISE, props: [at("speaker", 0, 8), at("friend-pink", 0, 3), at("friend-green", 19, 11), at("friend-yellow", 18, 5), at("note-pink", 8, 0), at("guest", 11, 0)] },
  { ms: 260, x: 4, mouth: "open", arm: "up2", armLeft: "up2", clock: GREEN, props: [at("speaker", 0, 9), at("friend-pink", 0, 5), at("friend-green", 19, 12), at("friend-yellow", 18, 4), at("note", 6, 1), at("guest", 11, 1)] },
  { ms: 260, x: 5, y: 1, eyes: "happy", clock: PIP_BLUE, props: [at("speaker", 0, 8), at("friend-pink", 0, 3), at("friend-green", 19, 11), at("friend-yellow", 18, 5), at("note-pink", 9, 3), at("guest", 11, 0)] },
];

/** Pip by the campfire, with the tent behind. */
const camp = (fire: string, rest: Frame): Frame => ({
  x: -4,
  y: 1,
  ...rest,
  props: [at("moon", 20, 0), at("spark", 4, 2), at("spark", 13, 4), at("tent", 15, 11), at(fire, 11, 12), ...(rest.props ?? [])],
});

// ---- The garden ---------------------------------------------------------------------------------
// All day the garden is a small sprite at the left of the floor. During a visit (`wide`) it is the whole display,
// fourteen plants, and the clock is small in the top-right corner: nothing may go into x 50 and up, y 0 to 9,
// so Pip, who is 8 tall, goes no further right than offset 36.
// Pip walks along it; `o` below is Pip's offset from home.

/** Pip's quick walk along the garden. */
const go = (from: number, to: number): Frame[] => walk(from, to, 4);

/** Watering at offset `o`: the can tips to Pip's left and the drops fall. */
const waterAt = (o: number, times: number): Frame[] =>
  repeat(times, [
    { ms: 220, x: o, look: "left", armLeft: "up2", props: [at("can", o - 1, 7), at("drop", o - 2, 10), at("drop", o, 12)] },
    { ms: 220, x: o, look: "left", armLeft: "up2", mouth: "o", props: [at("can", o - 1, 8), at("drop", o - 3, 12), at("drop", o - 1, 11)] },
  ]);

/** Digging to the left of offset `o`, and a seed dropped in. */
const sowAt = (o: number): Frame[] => [
  ...repeat(3, [
    { ms: 180, x: o - 1, y: 1, look: "left", armLeft: "up2", props: [at("dirt", o - 4, 12)] },
    { ms: 180, x: o, look: "left", props: [at("dirt", o - 4, 9)] },
  ]),
  { ms: 300, x: o, look: "left", armLeft: "up1", mouth: "o", props: [at("seed", o - 3, 10)] },
  { ms: 250, x: o, look: "left", props: [at("seed", o - 3, 13)] },
  { ms: 160, x: o, y: 1, look: "left", armLeft: "up2" },
  { ms: 160, x: o, look: "left" },
];

/** Pip walks from `from` to `o`, tugs a dry stalk out of the ground there and throws it away. */
const pull = (from: number, o: number): Frame[] => [
  ...go(from, o).map((f) => ({ ...f, mouth: "flat" })),
  ...repeat(3, [
    { ms: 220, x: o - 2, look: "left", armLeft: "up2", mouth: "flat" },
    { ms: 220, x: o - 1, look: "left", armLeft: "up2", mouth: "open" },
  ]),
  { ms: 280, x: o + 1, y: -1, eyes: "closed", mouth: "o", armLeft: "up1", props: [at("stalk", o + 3, 6), at("dirt", o - 1, 11)] },
  { ms: 220, x: o, look: "upleft", armLeft: "up2", props: [at("stalk", o - 2, 3)] },
  { ms: 220, x: o, look: "upleft", props: [at("stalk", o - 7, 0)] },
  { ms: 500, x: o, look: "left", mouth: "frown" },
];

/** The seeds of the first `count` plants, already in the ground. */
const seeds = (count: number) => {
  const out = [];
  for (let i = 0; i < count; i++) out.push(at("seed", 2 + 5 * i, 15));
  return out;
};

/** A butterfly along a path, wings beating, over frames that last `ms` each. */
const flutter = (ms: number, path: number[][], pip: Partial<Frame>): Frame[] =>
  path.map((p, i) => ({ ...pip, ms, props: [at(i % 2 === 0 ? "fly-a" : "fly-b", p[0], p[1])] }));

/** Every garden visit: in the morning, once an hour, across the whole display. A gift during it is a garden gift. */
const GARDEN = { on: "hourly", sets: ["gardening"], wide: true, unless: ["xmas"] };

const GARDEN_SCENARIOS: Scenario[] = [
  // Before there is a garden, whatever the hour: Pip digs and sows along the whole floor, and waters.
  {
    id: "garden-plant",
    ...GARDEN,
    if: ["morning", "garden-new"],
    effect: "garden:plant",
    frames: [
      { ms: 700, look: "right", mouth: "o" },
      ...go(0, 8),
      ...sowAt(8),
      ...place({ props: seeds(5) }, [...go(8, 22), ...sowAt(22)]),
      ...place({ props: seeds(10) }, [...go(22, 36), ...sowAt(36)]),
      ...place({ props: seeds(14) }, [
        { ms: 500, x: 36, look: "left", eyes: "happy" },
        ...waterAt(36, 3),
        ...go(36, 26),
        ...waterAt(26, 3),
        ...place({ x: 26 }, cheer(3)),
        ...go(26, 0),
        { ms: 500, eyes: "happy" },
      ]),
    ],
  },

  // ---- Odd hours: Pip tends the garden ----
  {
    id: "garden-tend-growing",
    ...GARDEN,
    if: ["morning", "odd-hour", "garden-growing"],
    frames: [
      { ms: 500, look: "right", mouth: "o" },
      ...go(0, 8),
      ...waterAt(8, 4),
      ...go(8, 22),
      ...waterAt(22, 4),
      { ms: 500, x: 22, look: "left", eyes: "happy", props: [at("spark", 22, 9), at("spark", 27, 8)] },
      ...go(22, 36),
      ...waterAt(36, 4),
      { ms: 600, x: 36, eyes: "closed", mouth: "o", arm: "up1" },
      { ms: 500, x: 36, look: "left", props: [at("spark", 12, 9), at("spark", 32, 8), at("spark", 42, 9)] },
      ...place({ x: 36 }, cheer(2)),
      ...go(36, 0),
      { ms: 500, eyes: "happy" },
    ],
  },
  {
    id: "garden-tend-bloom",
    ...GARDEN,
    if: ["morning", "odd-hour", "garden-bloom"],
    frames: [
      { ms: 500, look: "right", eyes: "happy" },
      ...go(0, 8),
      ...waterAt(8, 3),
      { ms: 300, x: 8, look: "left", mouth: "o", props: [at("spark", 1, 6), at("spark", 6, 5)] },
      ...go(8, 22),
      ...waterAt(22, 3),
      { ms: 300, x: 22, look: "left", mouth: "open", props: [at("star", 21, 3), at("spark", 27, 5)] },
      ...go(22, 36),
      ...waterAt(36, 3),
      { ms: 350, x: 36, look: "upleft", eyes: "happy", props: [at("heart", 39, 3), at("spark", 16, 4)] },
      { ms: 350, x: 36, look: "upleft", eyes: "happy", props: [at("heart", 39, 1), at("heart", 14, 3)] },
      { ms: 350, x: 36, eyes: "happy", props: [at("heart", 14, 0)] },
      ...go(36, 26),
      ...place({ x: 26 }, [...hop(1), ...cheer(3)]),
      ...go(26, 0),
      { ms: 500, eyes: "happy" },
    ],
  },
  {
    id: "garden-tend-decay",
    ...GARDEN,
    if: ["morning", "odd-hour", "garden-decay"],
    frames: [
      { ms: 800, look: "right", mouth: "frown" },
      // Twice along the garden, Pip pulls a dry stalk out and throws it away.
      ...pull(0, 20),
      ...pull(20, 36),
      // And puts a seed in, for the next garden.
      { ms: 300, x: 36, look: "left", armLeft: "up1", mouth: "flat", props: [at("seed", 33, 10)] },
      { ms: 250, x: 36, look: "left", mouth: "flat", props: [at("seed", 33, 13)] },
      { ms: 160, x: 36, y: 1, look: "left", armLeft: "up2", mouth: "flat" },
      { ms: 700, x: 36, y: 1, eyes: "sleepy", mouth: "o" },
      ...go(36, 0).map((f) => ({ ...f, mouth: "flat" })),
      { ms: 500, mouth: "flat" },
    ],
  },

  // ---- Even hours: Pip keeps the garden company ----
  {
    id: "garden-enjoy-growing",
    ...GARDEN,
    if: ["morning", "even-hour", "garden-growing"],
    frames: [
      ...go(0, 24),
      // Pip crouches and watches. Nothing happens. Then, far to the right, something does.
      ...place({ x: 24 }, [
        { ms: 1000, y: 1, look: "left", mouth: "flat" },
        { ms: 150, y: 1, eyes: "closed", mouth: "flat" },
        { ms: 1000, y: 1, look: "right", mouth: "flat" },
        { ms: 150, y: 1, eyes: "closed", mouth: "flat" },
        { ms: 600, y: 1, eyes: "sleepy", mouth: "flat" },
        { ms: 300, y: 1, eyes: "sleepy", mouth: "flat", props: [at("spark", 47, 11)] },
        { ms: 250, look: "right", mouth: "o", props: [at("spark", 47, 10), at("spark", 52, 11)] },
        { ms: 160, y: -3, look: "right", mouth: "open", arm: "up1", armLeft: "up1", props: [at("spark", 52, 10)] },
      ]),
      ...go(24, 34).map((f) => ({ ...f, mouth: "open" })),
      // Pip measures it against an arm.
      ...place({ x: 34 }, [
        { ms: 400, look: "left", armLeft: "up2", mouth: "o" },
        { ms: 700, look: "left", armLeft: "up1", mouth: "o" },
        { ms: 400, eyes: "happy", armLeft: "up1" },
        ...hop(2),
        ...cheer(3),
      ]),
      ...go(34, 0),
      { ms: 500, eyes: "happy" },
    ],
  },
  {
    id: "garden-enjoy-bloom",
    ...GARDEN,
    if: ["morning", "even-hour", "garden-bloom"],
    frames: [
      ...go(0, 12),
      // Pip smells the flowers.
      ...place({ x: 12 }, [
        { ms: 600, look: "left", mouth: "o" },
        ...repeat(2, [
          { ms: 300, x: -1, y: 1, eyes: "closed", mouth: "o" },
          { ms: 300, x: -1, eyes: "closed", mouth: "flat" },
        ]),
        { ms: 700, eyes: "happy" },
        // A butterfly comes along the garden and lands on Pip's head.
        ...flutter(170, [[36, 3], [42, 5], [38, 2], [34, 4], [30, 2], [27, 4], [24, 3], [21, 5]], { look: "right", mouth: "o" }),
        { ms: 900, look: "up", mouth: "o", props: [at("fly-a", 20, 6)] },
        { ms: 150, eyes: "closed", props: [at("fly-b", 20, 6)] },
        { ms: 700, look: "up", eyes: "happy", props: [at("fly-a", 20, 6)] },
        ...flutter(170, [[23, 4], [27, 5], [31, 3]], { look: "upright", mouth: "open" }),
      ]),
      // It flies off along the flowers, and Pip runs after it. A second one joins.
      ...go(12, 32).map((f, i) => ({ ...f, mouth: "open", props: [at(i % 2 === 0 ? "fly-b" : "fly-a", 35 + 2 * i, 4 - 2 * (i % 2))] })),
      ...place({ x: 32 }, [
        { ms: 160, y: -3, look: "up", mouth: "open", arm: "up2", props: [at("fly-a", 44, 1), at("fly-b", 30, 3)] },
        { ms: 200, look: "upleft", mouth: "o", props: [at("fly-b", 40, 3), at("fly-a", 25, 1)] },
        { ms: 160, y: -3, look: "up", mouth: "open", armLeft: "up2", props: [at("fly-a", 34, 1), at("fly-b", 20, 4)] },
        { ms: 200, look: "upleft", mouth: "o", props: [at("fly-b", 27, 3), at("fly-a", 13, 2)] },
        { ms: 200, look: "left", props: [at("fly-a", 18, 1), at("fly-b", 5, 3)] },
        { ms: 200, look: "left", props: [at("fly-b", 8, 2)] },
        ...wave(3),
      ]),
      ...go(32, 0),
      { ms: 600, eyes: "happy" },
    ],
  },
  {
    id: "garden-enjoy-decay",
    ...GARDEN,
    if: ["morning", "even-hour", "garden-decay"],
    frames: [
      { ms: 800, look: "right", mouth: "frown" },
      ...go(0, 26).map((f) => ({ ...f, mouth: "flat" })),
      // Pip pats the flowers. A petal falls anyway.
      ...place({ x: 26 }, [
        ...repeat(3, [
          { ms: 250, look: "left", armLeft: "up2", mouth: "flat" },
          { ms: 250, look: "left", mouth: "flat" },
        ]),
        { ms: 400, look: "left", mouth: "o", props: [at("petal", 25, 8)] },
        { ms: 400, look: "left", mouth: "o", props: [at("petal", 24, 11)] },
        { ms: 500, look: "left", mouth: "frown", props: [at("petal", 25, 14)] },
        { ms: 800, y: 1, eyes: "sleepy", mouth: "o", props: [at("petal", 25, 14)] },
        // Pip stays close for a while.
        { ms: 300, eyes: "closed", mouth: "flat", props: [at("petal", 25, 14)] },
        { ms: 1200, x: -1, eyes: "closed", mouth: "flat", props: [at("petal", 25, 14), at("heart", 24, 2)] },
        { ms: 500, look: "left", mouth: "flat" },
      ]),
      ...go(26, 0).map((f) => ({ ...f, mouth: "flat" })),
      { ms: 500, mouth: "flat" },
    ],
  },

  // ---- A gift during a visit ----
  // While the garden grows, the gift is a watering can, and the garden ages by a day. Once a day.
  {
    id: "garden-gift-grow",
    on: "button:start",
    if: ["gardening", "garden-boost"],
    effect: "garden:grow",
    wide: true,
    frames: [
      { ms: 300, look: "up", mouth: "o", props: [at("can", 9, -3)] },
      { ms: 200, look: "up", mouth: "open", arm: "up1", armLeft: "up1", props: [at("can", 9, 1)] },
      { ms: 400, eyes: "happy", arm: "up1", armLeft: "up1", props: [at("can", 9, 5)] },
      // Pip runs the length of the garden with it, and stars rise behind.
      ...go(0, 8),
      ...waterAt(8, 3),
      ...go(8, 22).map((f) => ({ ...f, props: [at("star", 2, 5), at("spark", 9, 7)] })),
      ...waterAt(22, 3).map((f) => ({ ...f, props: [...(f.props ?? []), at("star", 6, 4)] })),
      ...go(22, 36).map((f) => ({ ...f, props: [at("star", 16, 4), at("spark", 24, 6), at("spark", 4, 3)] })),
      ...waterAt(36, 3).map((f) => ({ ...f, props: [...(f.props ?? []), at("star", 26, 3), at("spark", 12, 5)] })),
      { ms: 250, x: 36, look: "left", mouth: "open", props: [at("star", 36, 4), at("spark", 20, 6), at("star", 4, 5)] },
      { ms: 250, x: 36, look: "left", mouth: "open", props: [at("spark", 30, 7), at("star", 14, 3), at("star", 42, 5)] },
      ...go(36, 30),
      ...place({ x: 30 }, [...hop(1), ...cheer(3)]),
      ...go(30, 0),
      { ms: 500, eyes: "happy" },
    ],
  },
  // Otherwise it is a bag of seeds, and changes nothing.
  {
    id: "garden-gift",
    on: "button:start",
    if: ["gardening"],
    unless: ["garden-boost"],
    frames: [
      { ms: 300, look: "up", mouth: "o", props: [at("bag", 15, -3)] },
      { ms: 200, look: "upright", mouth: "o", props: [at("bag", 15, 3)] },
      { ms: 200, look: "right", mouth: "open", props: [at("bag", 15, 9)] },
      { ms: 500, look: "right", eyes: "happy", props: [at("bag", 15, 13)] },
      { ms: 300, x: 1, look: "right", arm: "up2", props: [at("bag", 15, 13), at("seed", 17, 11)] },
      { ms: 300, x: 1, look: "right", mouth: "open", props: [at("bag", 15, 13), at("seed", 19, 9), at("seed", 14, 10)] },
      { ms: 350, eyes: "happy", props: [at("bag", 15, 13), at("heart", 16, 7)] },
      { ms: 350, eyes: "happy", props: [at("bag", 15, 13), at("heart", 16, 4)] },
      ...cheer(2).map((f) => ({ ...f, props: [at("bag", 15, 13)] })),
    ],
  },
];

// ---- The holiday season -------------------------------------------------------------------------
// From 1 to 24 December Pip wears something different each day and the stage has a decoration: the engine
// draws both over every scenario, so nothing here is needed for that. These are the season's own scenarios.

const TREE = at("tree", 17, 9);

/** The reindeer and the sleigh come in from the left and climb away steeply, gone before they reach the corner clock. */
function reindeerPass(): Frame[] {
  const out: Frame[] = [];
  let y = 10;
  for (let lead = -8; lead - 20 < 50 && y > -16; lead += 6) {
    if (lead > 10) y -= 3;
    const legs = out.length % 2 === 0 ? "reindeer-a" : "reindeer-b";
    out.push({
      ms: 150,
      hidden: true,
      props: [at("sleigh", lead - 20, y + 2), at(legs, lead - 10, y + 1), at(legs, lead, y), at("spark", lead - 24, y + 5)],
    });
  }
  return out;
}

/**
 * A friend comes in from one side, gets a gift from Santa Pip, hops with it and leaves with it.
 * `h` is the friend's height in pixels.
 */
function santaFriend(sprite: string, h: number, left: boolean): Frame[] {
  const spot = left ? 0 : 19;
  const from = left ? -6 : 26;
  const look = left ? "left" : "right";
  const floor = 16 - h;
  const pip = left ? 2 : 1;
  const path = [from, Math.round((2 * from + spot) / 3), Math.round((from + 2 * spot) / 3), spot];
  const reach: Partial<Frame> = left ? { armLeft: "up2" } : { arm: "up2" };
  return [
    { ms: 500, look, mouth: "o" },
    ...path.map((x, i) => ({ ms: 260, look, mouth: i > 1 ? "open" : "o", props: [at(sprite, x, floor - (i % 2))] })),
    { ms: 400, x: pip, look, ...reach, props: [at(sprite, spot, floor), at("gift", left ? 4 : 14, 6)] },
    { ms: 300, x: pip, eyes: "happy", props: [at(sprite, spot, floor - 1), at("gift", spot, floor - 5)] },
    ...repeat(2, [
      { ms: 200, x: pip, eyes: "happy", mouth: "open", props: [at(sprite, spot, floor - 2), at("gift", spot, floor - 6)] },
      { ms: 200, x: pip, eyes: "happy", props: [at(sprite, spot, floor), at("gift", spot, floor - 4)] },
    ]),
    { ms: 500, x: pip, eyes: "happy", props: [at(sprite, spot, floor), at("gift", spot, floor - 4), at("heart", left ? 6 : 12, 1)] },
    ...path
      .slice(0, 3)
      .reverse()
      .map((x, i) => ({ ms: 260, x: pip, look, props: [at(sprite, x, floor - (i % 2)), at("gift", x, floor - 4 - (i % 2))] })),
    ...place({ x: pip }, wave(2)),
    { ms: 400, eyes: "happy" },
  ];
}

const SANTA_DAY = { on: "idle", if: ["xmas"], unless: ["night"] };

const HOLIDAY_SCENARIOS: Scenario[] = [
  // ---- The question, once: Start says yes, the wheel's button says no ----
  {
    id: "holiday-ask",
    on: "ask",
    frames: place({ props: [TREE] }, [
      { ms: 800, look: "right", mouth: "o", props: [at("ask", 18, 3)] },
      { ms: 500, mouth: "o" },
      { ms: 800, look: "right", props: [at("ask", 18, 3)] },
      { ms: 150, eyes: "closed" },
      ...wave(2).map((f) => ({ ...f, props: [at("ask", 18, 3)] })),
      { ms: 600, mouth: "o" },
    ]),
  },
  {
    id: "holiday-yes",
    on: "ask:start",
    effect: "holiday:yes",
    frames: place({ props: [TREE] }, [
      { ms: 250, look: "up", mouth: "o", props: [at("hat", 5, -3)] },
      { ms: 200, look: "up", mouth: "open", props: [at("hat", 5, 1)] },
      ...place({ wear: "santa-hat", props: [at("spark", 16, 8), at("spark", 22, 10)] }, [{ ms: 400, eyes: "happy" }, ...hop(1), ...cheer(3)]),
      { ms: 400, eyes: "wink", wear: "santa-hat", props: [at("star", 18, 5)] },
    ]),
  },
  {
    id: "holiday-no",
    on: "ask:ok",
    effect: "holiday:no",
    frames: [
      { ms: 500, look: "right", mouth: "flat", props: [TREE] },
      { ms: 400, mouth: "flat", arm: "up1", armLeft: "up1", props: [TREE] },
      { ms: 300, props: [at("spark", 19, 11), at("spark", 17, 13)] },
      { ms: 500, eyes: "happy" },
      ...wave(2),
    ],
  },

  // ---- The 25th at 00:00: Pip sneaks off, the reindeer pass, and Pip is back as Santa ----
  {
    id: "santa-eve",
    on: "time:00:00",
    if: ["xmas"],
    bare: true,
    corner: true,
    frames: [
      ...place({ wear: "none", eyes: "sleepy" }, [
        { ms: 800, look: "left" },
        { ms: 600 },
        { ms: 320, x: -2, y: -1, look: "left" },
        { ms: 320, x: -4, look: "left" },
        { ms: 320, x: -6, y: -1, look: "left" },
        { ms: 320, x: -8, look: "left" },
        { ms: 700, x: -8 },
        { ms: 150, x: -8, eyes: "wink" },
        { ms: 250, x: -11, look: "left" },
        { ms: 250, x: -15, look: "left" },
      ]),
      { ms: 500, hidden: true },
      { ms: 300, hidden: true, props: [at("spark", 1, 6)] },
      { ms: 300, hidden: true, props: [at("spark", 2, 9), at("spark", 0, 4)] },
      ...reindeerPass(),
      { ms: 300, hidden: true, props: [at("star", 30, 3), at("spark", 40, 5)] },
      { ms: 300, hidden: true, props: [at("spark", 34, 1), at("star", 44, 4)] },
      // Santa Pip walks in.
      ...[-12, -8, -4, 0].map((x, i) => ({ ms: 220, x, y: i % 2, look: "right", eyes: "happy" })),
      ...cheer(2),
      { ms: 600, y: 1, eyes: "happy" },
    ],
  },
  // Until 07:00: cookies and milk.
  {
    id: "santa-cookies",
    on: "idle",
    if: ["xmas", "night"],
    clock: CAMP,
    frames: place({ y: 1, props: [at("cookies", 16, 14), at("milk", 22, 12)] }, [
      { ms: 1000, look: "right" },
      { ms: 300, look: "right", arm: "up2", mouth: "o" },
      { ms: 300, arm: "up1", mouth: "open", props: [at("husk", 13, 13)] },
      ...munch(3),
      { ms: 800, eyes: "happy" },
      { ms: 300, look: "right", arm: "up2" },
      { ms: 600, eyes: "closed", mouth: "o", arm: "up1", props: [at("milk", 15, 9)] },
      { ms: 600, eyes: "closed", mouth: "o", arm: "up1", props: [at("milk", 15, 10)] },
      { ms: 700, eyes: "happy", mouth: "flat" },
      { ms: 150, eyes: "closed" },
      { ms: 1500 },
    ]),
  },
  // 07:00: Santa gets up and the sack arrives.
  {
    id: "santa-morning",
    on: "time:07:00",
    if: ["xmas"],
    clock: SUNRISE,
    frames: [
      { ms: 600, y: 1, eyes: "closed", mouth: "flat" },
      { ms: 800, eyes: "closed", mouth: "yawn", arm: "up1", armLeft: "up1" },
      { ms: 300, look: "upright", mouth: "o", props: [at("sack", 16, -4)] },
      { ms: 200, look: "right", mouth: "o", props: [at("sack", 16, 4)] },
      ...place({ props: [at("sack", 16, 11)] }, [{ ms: 400, look: "right", eyes: "happy" }, ...hop(1), ...cheer(3), { ms: 500, eyes: "wink" }]),
    ],
  },
  // The whole day: Santa Pip sets gifts down, right and left.
  {
    id: "santa-gifts",
    ...SANTA_DAY,
    weight: 3,
    frames: [
      { ms: 500, look: "right" },
      ...walk(0, 4),
      { ms: 350, x: 4, look: "right", arm: "up2", props: [at("gift", 19, 9)] },
      ...place({ props: [at("gift", 19, 12)] }, [
        { ms: 400, x: 4, eyes: "happy" },
        ...walk(4, 0),
        { ms: 350, look: "left", armLeft: "up2", props: [at("gift", 0, 9)] },
      ]),
      ...place({ props: [at("gift", 19, 12), at("gift", 0, 12)] }, [{ ms: 400, eyes: "happy" }, ...hop(1), ...cheer(2)]),
      { ms: 300, eyes: "happy", props: [at("heart", 19, 11), at("heart", 0, 11)] },
      { ms: 300, eyes: "happy", props: [at("spark", 21, 9), at("spark", 2, 9)] },
      { ms: 800 },
    ],
  },
  // Every now and then a friend comes by for one.
  { id: "santa-friend-green", ...SANTA_DAY, frames: santaFriend("friend-green", 4, false) },
  { id: "santa-friend-pink", ...SANTA_DAY, frames: santaFriend("friend-pink", 4, true) },
  { id: "santa-friend-yellow", ...SANTA_DAY, frames: santaFriend("friend-yellow", 4, false) },
  { id: "santa-friend-elf", ...SANTA_DAY, frames: santaFriend("elf", 6, true) },
];

export const SCENARIOS: Scenario[] = [
  ...GARDEN_SCENARIOS,
  ...HOLIDAY_SCENARIOS,

  // ---- The pause between two idle scenarios ---------------------------------------------------
  { id: "rest", on: "rest", unless: DAY, frames: [...breathe(), ...blink()] },

  // ---- Day: Pip keeps busy -------------------------------------------------------------------
  // Hunger: Pip tries to eat the clock.
  {
    id: "nibble-the-clock",
    on: "idle",
    unless: DAY,
    weight: 1,
    frames: [
      { ms: 600, look: "right", mouth: "o" },
      { ms: 250, x: 2, y: 1, look: "right", mouth: "o" },
      { ms: 250, x: 4, look: "right", mouth: "open" },
      { ms: 250, x: 6, y: 1, look: "right", mouth: "yawn" },
      { ms: 300, x: 8, look: "right", mouth: "yawn", arm: "up2" },
      { ms: 200, x: 9, eyes: "closed", mouth: "flat", clock: SUNRISE, props: [at("spark", 22, 6)] },
      { ms: 200, x: 8, eyes: "closed", mouth: "yawn" },
      { ms: 200, x: 9, eyes: "closed", mouth: "flat", clock: SUNRISE, props: [at("spark", 22, 9)] },
      { ms: 700, x: 7, look: "right", mouth: "frown" },
      { ms: 250, x: 7, look: "left", mouth: "frown" },
      { ms: 250, x: 7, look: "right", mouth: "frown" },
      { ms: 250, x: 5, y: 1, mouth: "flat" },
      { ms: 250, x: 3, mouth: "flat" },
      { ms: 250, x: 1, y: 1 },
      { ms: 400 },
    ],
  },
  // Hunger: Pip digs up a root and eats it.
  {
    id: "dig",
    bare: true,
    on: "idle",
    unless: DAY,
    weight: 1,
    frames: [
      { ms: 500, look: "left", mouth: "o" },
      ...repeat(3, [
        { ms: 180, x: -1, y: 1, look: "left", armLeft: "up2", props: [at("dirt", 0, 12)] },
        { ms: 180, x: -1, look: "left", props: [at("dirt", 1, 9)] },
      ]),
      { ms: 500, look: "left", mouth: "open", props: [at("root", 0, 12)] },
      { ms: 300, x: -1, look: "left", mouth: "open", props: [at("root", 1, 12)] },
      { ms: 250, eyes: "happy", mouth: "open", props: [at("root", 3, 12)] },
      ...munch(),
      { ms: 300, eyes: "happy", y: 1 },
      { ms: 500, eyes: "happy" },
    ],
  },
  // Little clock: Pip makes a small clock of its own and pushes it around.
  {
    id: "little-clock",
    on: "idle",
    unless: DAY,
    weight: 1,
    frames: [
      { ms: 300, x: -3, look: "right", mouth: "o", props: [at("spark", 14, 12)] },
      { ms: 300, x: -3, look: "right", mouth: "o", props: [at("star", 12, 11)] },
      { ms: 700, x: -3, look: "right", mouth: "open", props: [at("mini-clock", 11, 11)] },
      { ms: 300, x: -3, eyes: "happy", props: [at("mini-clock", 11, 11)] },
      { ms: 300, x: -2, y: 1, look: "right", mouth: "flat", props: [at("mini-clock", 13, 11)] },
      { ms: 300, x: -1, look: "right", mouth: "flat", props: [at("mini-clock", 14, 11)] },
      { ms: 300, y: 1, look: "right", mouth: "flat", props: [at("mini-clock", 15, 11)] },
      { ms: 300, x: 1, look: "right", mouth: "flat", props: [at("mini-clock", 16, 11)] },
      { ms: 300, x: 2, y: 1, look: "right", mouth: "flat", props: [at("mini-clock", 17, 11)] },
      { ms: 500, x: 3, look: "right", props: [at("mini-clock", 18, 11)] },
      { ms: 160, x: 3, y: -2, eyes: "happy", mouth: "open", armLeft: "up1", props: [at("mini-clock", 18, 11)] },
      { ms: 160, x: 3, eyes: "happy", props: [at("mini-clock", 18, 11)] },
      { ms: 160, x: 3, y: -2, eyes: "happy", mouth: "open", armLeft: "up1", props: [at("mini-clock", 18, 11)] },
      { ms: 600, x: 3, eyes: "happy", props: [at("mini-clock", 18, 11)] },
      { ms: 300, x: 2, eyes: "wink", props: [at("star", 19, 12)] },
      { ms: 300, x: 1, props: [at("spark", 20, 13)] },
    ],
  },

  // ---- The wheel's button: say hi -------------------------------------------------------------
  {
    id: "say-hi",
    on: "button:ok",
    unless: ["night"],
    frames: [{ ms: 200, y: 1, mouth: "o" }, ...wave(), { ms: 500, eyes: "wink" }],
  },

  // ---- Launch: a bird crashes into the clock and breaks it. Pip hatches and mends it ----------
  {
    id: "birth",
    bare: true,
    on: "launch",
    unless: ["night"],
    frames: [
      { ms: 800, hidden: true },
      // The bird flies in from the left.
      { ms: 150, hidden: true, props: [at("bird-up", -5, 1)] },
      { ms: 150, hidden: true, props: [at("bird-down", -1, 0)] },
      { ms: 150, hidden: true, props: [at("bird-up", 3, 1)] },
      { ms: 150, hidden: true, props: [at("bird-down", 7, 0)] },
      { ms: 150, hidden: true, props: [at("bird-up", 11, 1)] },
      { ms: 150, hidden: true, props: [at("bird-dive", 17, 1)] },
      // It crashes into the clock. A part of the first digit breaks off, in three pieces.
      ...place({ hidden: true, props: [hole(3)] }, [
        { ms: 300, clock: SUNRISE, props: [at("chunk", 30, 6), at("chunk", 35, 1), at("chunk", 29, 10), at("bird-dive", 26, 2), at("star", 33, 0)] },
        { ms: 250, clock: PINK, props: [at("chunk", 14, 2), at("chunk", 24, 6), at("chunk", 22, 10), at("bird-dazed", 22, 0), at("spark", 31, 2)] },
        { ms: 250, props: [at("chunk", 8, 5), at("chunk", 22, 10), at("chunk", 18, 12), at("bird-tumble", 19, 4)] },
        // The bird tumbles to the floor, dazed, and the pieces land.
        { ms: 200, props: [at("chunk", 4, 9), at("chunk", 21, 13), PIECE_C, at("bird-dazed", 17, 7)] },
        { ms: 300, props: [at("chunk", 2, 12), PIECE_B, PIECE_C, at("bird-dazed", 17, 11), at("spark", 18, 10), at("spark", 23, 11)] },
      ]),
      ...place({ hidden: true, props: [hole(3), PIECE_A, PIECE_B, PIECE_C] }, [
        { ms: 300, props: [at("bird-dazed", 17, 11), at("spark", 20, 9), at("spark", 16, 12)] },
        { ms: 300, props: [at("bird-dazed", 17, 11), at("spark", 23, 10), at("spark", 18, 11)] },
        // An egg rolls out from behind it, and the bird fades away.
        { ms: 300, props: [at("egg", 13, 10), at("bird-dazed", 17, 11)] },
        { ms: 300, props: [at("egg", 10, 10), at("bird-dazed", 17, 11)] },
        { ms: 200, props: [at("egg", 7, 10)] },
        { ms: 200, props: [at("egg", 7, 10), at("bird-dazed", 17, 11)] },
        { ms: 200, props: [at("egg", 7, 10)] },
        { ms: 150, props: [at("egg", 7, 10), at("bird-dazed", 17, 11)] },
        { ms: 800, props: [at("egg", 7, 10)] },
        // The egg wobbles and cracks.
        { ms: 150, props: [at("egg", 8, 10)] },
        { ms: 150, props: [at("egg", 7, 10)] },
        { ms: 150, props: [at("egg", 8, 10)] },
        { ms: 600, props: [at("egg-crack1", 7, 10)] },
        { ms: 130, props: [at("egg-crack1", 8, 10)] },
        { ms: 130, props: [at("egg-crack1", 7, 10)] },
        { ms: 500, props: [at("egg-crack2", 7, 10)] },
        { ms: 110, props: [at("egg-crack2", 8, 10)] },
        { ms: 110, props: [at("egg-crack2", 7, 10)] },
        { ms: 110, props: [at("egg-crack2", 8, 10)] },
      ]),
      ...place({ props: [hole(3), PIECE_A, PIECE_B, PIECE_C] }, [
        // The top of the shell flies off, and Pip rises out of the rest.
        { ms: 200, y: 6, eyes: "closed", mouth: "flat", props: [at("shell-top", 5, 7), at("shell-bottom", 7, 13)] },
        { ms: 200, y: 4, eyes: "closed", mouth: "flat", props: [at("shell-top", 2, 3), at("shell-bottom", 7, 13)] },
        { ms: 200, y: 2, eyes: "closed", mouth: "flat", props: [at("shell-top", -1, 0), at("shell-bottom", 7, 13)] },
        { ms: 300, eyes: "closed", mouth: "flat", props: [at("shell-bottom", 7, 13)] },
        { ms: 400, eyes: "sleepy", mouth: "flat" },
        // Pip looks left, right, all around, then at you. Very happy to be born.
        ...glance(),
        ...lookAround(),
        { ms: 600, mouth: "o" },
        ...blink(),
        ...hop(2),
        ...cheer(2),
        // Then Pip sees the broken clock.
        { ms: 700, look: "right", mouth: "o" },
        { ms: 400, look: "left", mouth: "flat" },
      ]),
      // Pip picks the pieces up one by one and fits them back.
      ...mend(0, -2, PIECE_A, 3, [PIECE_B, PIECE_C]),
      ...mend(AT_CLOCK, 7, PIECE_B, 2, [PIECE_C]),
      ...mend(AT_CLOCK, 2, PIECE_C, 1),
      // The clock is whole again: a celebration.
      ...place({ x: AT_CLOCK }, [
        ...cheer(2).map((f, i) => ({ ...f, clock: [SUNRISE, GREEN, PINK, PIP_BLUE][i], props: [at("star", 14 + 5 * i, i % 2), at("spark", 36 - 4 * i, 2)] })),
        ...hop(2).map((f) => ({ ...f, clock: PIP_BLUE })),
      ]),
      ...walk(AT_CLOCK, 0, 4),
      ...wave(),
      { ms: 600, eyes: "happy" },
    ],
  },

  // ---- On the hour ---------------------------------------------------------------------------
  {
    id: "hour-cheer",
    on: "hour",
    unless: ["night", "party"],
    clock: PIP_BLUE,
    frames: [
      { ms: 400, look: "right", mouth: "o" },
      ...repeat(3, [
        { ms: 160, y: -2, arm: "up1", armLeft: "up1", eyes: "happy", mouth: "open", props: [at("spark", 1, 6)] },
        { ms: 200, y: -4, arm: "up2", armLeft: "up2", eyes: "happy", mouth: "open", props: [at("star", 0, 0), at("spark", 21, 7)] },
        { ms: 160, y: -2, arm: "up1", armLeft: "up1", eyes: "happy", props: [at("star", 20, 2)] },
        { ms: 220, y: 1, eyes: "happy" },
      ]),
      { ms: 600, look: "right" },
    ],
  },

  // ---- 17:00: the party ----------------------------------------------------------------------
  {
    id: "party-time",
    bare: true,
    on: "time:17:00",
    unless: ["xmas"],
    frames: [
      { ms: 300, look: "up", mouth: "o", props: [at("speaker", 0, -6)] },
      { ms: 200, x: 2, look: "left", mouth: "o", props: [at("speaker", 0, 0)] },
      { ms: 200, x: 4, look: "left", mouth: "open", props: [at("speaker", 0, 6)] },
      { ms: 300, x: 4, y: -1, eyes: "closed", mouth: "o", props: [at("speaker", 0, 9)] },
      // Pip paces while the friends it invited arrive, one by one.
      { ms: 500, x: 4, look: "left", props: [at("speaker", 0, 9), at("note", 7, 4)] },
      { ms: 400, x: 6, y: 1, look: "right", mouth: "flat", props: [at("speaker", 0, 9)] },
      { ms: 350, x: 6, look: "right", mouth: "o", props: [at("speaker", 0, 9), at("friend-green", 23, 12)] },
      { ms: 350, x: 5, y: 1, look: "right", mouth: "open", props: [at("speaker", 0, 9), at("friend-green", 21, 11)] },
      { ms: 400, x: 4, eyes: "happy", arm: "up1", props: [at("speaker", 0, 9), at("friend-green", 19, 12)] },
      { ms: 350, x: 4, look: "upleft", mouth: "o", props: [at("speaker", 0, 9), at("friend-green", 19, 12), at("friend-pink", 0, -2)] },
      { ms: 350, x: 4, look: "left", mouth: "open", props: [at("speaker", 0, 9), at("friend-green", 19, 11), at("friend-pink", 0, 3)] },
      { ms: 400, x: 4, eyes: "happy", armLeft: "up1", props: [at("speaker", 0, 9), at("friend-green", 19, 12), at("friend-pink", 0, 5)] },
      { ms: 350, x: 4, look: "upright", mouth: "o", props: [at("speaker", 0, 9), at("friend-green", 19, 12), at("friend-pink", 0, 5), at("friend-yellow", 18, -2)] },
      { ms: 400, x: 4, look: "up", mouth: "open", props: [at("speaker", 0, 9), at("friend-green", 19, 12), at("friend-pink", 0, 5), at("friend-yellow", 18, 4), at("guest", 11, 0)] },
      ...repeat(8, DISCO),
      { ms: 300, x: 4, eyes: "happy", props: [at("speaker", 0, 9), at("guest", 18, 1)] },
      { ms: 300, x: 2, eyes: "happy", props: [at("speaker", 0, 9)] },
      ...wave(),
      { ms: 500, eyes: "wink" },
    ],
  },
  // While the companion says "party", the dancing goes on.
  { id: "disco", on: "idle", if: ["party"], unless: ["night"], bare: true, frames: repeat(4, DISCO) },

  // ---- Night: Pip sleeps, and the clock dims -------------------------------------------------
  {
    id: "asleep",
    on: "idle",
    if: ["night"],
    unless: ["camping", "xmas"],
    clock: NIGHT,
    frames: [
      { ms: 1500, eyes: "closed", mouth: "flat", y: 1 },
      { ms: 1200, eyes: "closed", mouth: "o", y: 2, props: [at("z", 15, 6)] },
      { ms: 1200, eyes: "closed", mouth: "o", y: 2, props: [at("z", 16, 4), at("zz", 19, 0)] },
      { ms: 1200, eyes: "closed", mouth: "flat", y: 1, props: [at("zz", 19, 0)] },
    ],
  },
  // Friday and Saturday nights: camping by a fire instead.
  {
    id: "campfire",
    bare: true,
    on: "idle",
    if: ["night", "camping"],
    unless: ["xmas"],
    clock: CAMP,
    frames: [
      ...repeat(3, [
        camp("fire-a", { ms: 450, eyes: "sleepy", look: "right" }),
        camp("fire-b", { ms: 450, eyes: "sleepy", look: "right" }),
      ]),
      camp("fire-a", { ms: 450, eyes: "closed", mouth: "flat" }),
      camp("fire-b", { ms: 450, eyes: "closed", mouth: "o", props: [at("z", 2, 4)] }),
      camp("fire-a", { ms: 450, eyes: "closed", mouth: "o", props: [at("z", 2, 3)] }),
      camp("fire-b", { ms: 450, eyes: "sleepy", mouth: "yawn", look: "right" }),
    ],
  },
  {
    id: "good-morning",
    on: "time:07:00",
    unless: ["xmas"],
    clock: SUNRISE,
    frames: [
      { ms: 800, eyes: "closed", mouth: "flat", y: 2 },
      { ms: 500, eyes: "sleepy", mouth: "flat", y: 2 },
      { ms: 200, eyes: "closed", mouth: "flat", y: 1 },
      { ms: 600, eyes: "sleepy", y: 1, look: "up", mouth: "o" },
      { ms: 900, y: -1, arm: "up1", armLeft: "up1", eyes: "closed", mouth: "yawn" },
      { ms: 400, eyes: "sleepy", mouth: "flat" },
      { ms: 300 },
      ...wave(),
      { ms: 600, eyes: "happy" },
    ],
  },

  // ---- A gift from the sky: the Start button. One of these, by chance ------------------------
  {
    id: "gift",
    on: "button:start",
    unless: ["night", "gardening"],
    weight: 2,
    frames: [
      { ms: 250, look: "up", mouth: "o", props: [at("gift", 7, -3)] },
      { ms: 200, look: "up", mouth: "o", props: [at("gift", 7, 0)] },
      { ms: 200, look: "up", mouth: "open", arm: "up1", armLeft: "up1", props: [at("gift", 7, 2)] },
      { ms: 300, y: 1, eyes: "closed", mouth: "flat", props: [at("gift", 7, 5)] },
      { ms: 400, eyes: "happy", props: [at("gift", 7, 4)] },
      { ms: 160, y: -2, eyes: "happy", mouth: "open", arm: "up1", armLeft: "up1", props: [at("gift", 7, 2)] },
      { ms: 200, y: -3, eyes: "happy", mouth: "open", arm: "up2", armLeft: "up2", props: [at("gift", 7, 1)] },
      { ms: 160, y: -2, eyes: "happy", arm: "up1", armLeft: "up1", props: [at("gift", 7, 2)] },
      { ms: 300, y: 1, eyes: "happy", props: [at("gift", 7, 5)] },
      { ms: 300, eyes: "happy", props: [at("heart", 7, 3), at("spark", 3, 4), at("spark", 15, 2)] },
      { ms: 300, eyes: "happy", props: [at("heart", 7, 1), at("spark", 2, 2), at("spark", 16, 5)] },
      { ms: 300, eyes: "happy", props: [at("heart", 7, -1)] },
      { ms: 500, eyes: "wink" },
    ],
  },
  {
    id: "gift-apple",
    on: "button:start",
    unless: ["night", "gardening"],
    weight: 2,
    frames: [
      { ms: 250, look: "up", mouth: "o", props: [at("apple", 17, -2)] },
      { ms: 200, look: "upright", mouth: "o", props: [at("apple", 17, 4)] },
      { ms: 200, look: "right", mouth: "o", props: [at("apple", 17, 11)] },
      { ms: 200, look: "right", mouth: "open", props: [at("apple", 17, 13)] },
      { ms: 300, x: 2, y: 1, look: "right", mouth: "open", props: [at("apple", 17, 13)] },
      { ms: 300, x: 4, look: "right", mouth: "yawn", arm: "up2", props: [at("apple", 17, 12)] },
      { ms: 250, x: 4, eyes: "closed", mouth: "open", props: [at("apple", 15, 12)] },
      ...munch().map((f) => ({ ...f, x: 4 })),
      { ms: 300, x: 4, y: 1, eyes: "happy" },
      { ms: 300, x: 4, eyes: "happy", mouth: "open", props: [at("heart", 11, 2)] },
      { ms: 300, x: 2, y: 1, eyes: "happy" },
      { ms: 400, eyes: "wink" },
    ],
  },
  {
    id: "gift-stars",
    on: "button:start",
    unless: ["night", "gardening"],
    weight: 1,
    frames: [
      { ms: 250, look: "up", mouth: "o", props: [at("star", 2, -1), at("spark", 18, 0)] },
      { ms: 250, look: "upleft", mouth: "o", props: [at("star", 2, 3), at("spark", 18, 3), at("star", 10, -1)] },
      { ms: 250, look: "upright", mouth: "open", props: [at("star", 2, 7), at("spark", 18, 6), at("star", 10, 2), at("star", 19, -1)] },
      { ms: 250, look: "up", mouth: "open", arm: "up1", armLeft: "up1", props: [at("spark", 3, 11), at("star", 10, 4), at("star", 19, 3), at("spark", 1, 1)] },
      ...repeat(3, [
        { ms: 160, eyes: "happy", mouth: "open", arm: "up2", armLeft: "up2", props: [at("star", 19, 7), at("spark", 1, 5), at("spark", 12, 3)] },
        { ms: 160, y: -1, eyes: "happy", mouth: "open", arm: "up1", armLeft: "up1", props: [at("spark", 20, 11), at("spark", 1, 9), at("star", 9, 1)] },
      ]),
      { ms: 500, eyes: "happy" },
    ],
  },

  // ---- A gift while Pip sleeps: usually not enough to wake it --------------------------------
  {
    id: "gift-asleep-snore",
    on: "button:start",
    if: ["night"],
    weight: 3,
    clock: NIGHT,
    frames: [
      { ms: 250, eyes: "closed", mouth: "o", y: 2, props: [at("gift", 7, -3)] },
      { ms: 200, eyes: "closed", mouth: "o", y: 2, props: [at("gift", 7, 2)] },
      { ms: 250, eyes: "closed", mouth: "flat", y: 3, props: [at("gift", 7, 6)] },
      { ms: 300, eyes: "closed", mouth: "frown", y: 2, props: [at("gift", 13, 10)] },
      { ms: 900, eyes: "closed", mouth: "o", y: 2, props: [at("gift", 16, 12), at("z", 15, 5)] },
      { ms: 900, eyes: "closed", mouth: "flat", y: 1, props: [at("gift", 16, 12), at("zz", 19, 0)] },
    ],
  },
  {
    id: "gift-asleep-peek",
    on: "button:start",
    if: ["night"],
    weight: 2,
    clock: NIGHT,
    frames: [
      { ms: 250, eyes: "closed", mouth: "o", y: 2, props: [at("gift", 7, -3)] },
      { ms: 200, eyes: "closed", mouth: "o", y: 2, props: [at("gift", 7, 2)] },
      { ms: 250, eyes: "closed", mouth: "flat", y: 3, props: [at("gift", 7, 6)] },
      { ms: 300, eyes: "closed", mouth: "flat", y: 2, props: [at("gift", 14, 11)] },
      { ms: 900, eyes: "wink", look: "right", mouth: "flat", y: 1, props: [at("gift", 16, 12)] },
      { ms: 300, eyes: "closed", mouth: "flat", y: 1, props: [at("gift", 16, 12)] },
      { ms: 900, eyes: "closed", mouth: "o", y: 2, props: [at("gift", 16, 12), at("z", 15, 5)] },
    ],
  },
  {
    id: "gift-asleep-look",
    on: "button:start",
    if: ["night"],
    weight: 2,
    clock: NIGHT,
    frames: [
      { ms: 250, eyes: "closed", mouth: "o", y: 2, props: [at("gift", 7, -3)] },
      { ms: 200, eyes: "closed", mouth: "o", y: 2, props: [at("gift", 7, 1)] },
      { ms: 250, eyes: "closed", mouth: "flat", y: 3, props: [at("gift", 7, 6)] },
      { ms: 200, eyes: "sleepy", y: 1, look: "up", mouth: "o", props: [at("gift", 12, 8)] },
      { ms: 700, eyes: "sleepy", y: 1, look: "right", mouth: "flat", props: [at("gift", 16, 12)] },
      { ms: 200, eyes: "closed", mouth: "flat", y: 1, props: [at("gift", 16, 12)] },
      { ms: 600, eyes: "sleepy", y: 1, look: "left", mouth: "frown", props: [at("gift", 16, 12)] },
      { ms: 900, eyes: "closed", mouth: "yawn", y: 2, props: [at("gift", 16, 12), at("z", 15, 5)] },
    ],
  },
  {
    id: "gift-asleep-take",
    on: "button:start",
    if: ["night"],
    weight: 1,
    clock: NIGHT,
    frames: [
      { ms: 250, eyes: "closed", mouth: "o", y: 2, props: [at("gift", 7, -3)] },
      { ms: 200, eyes: "closed", mouth: "o", y: 2, props: [at("gift", 7, 2)] },
      { ms: 300, eyes: "sleepy", mouth: "o", y: 1, look: "up", props: [at("gift", 7, 4)] },
      { ms: 400, eyes: "open", mouth: "open", look: "up", props: [at("gift", 7, 4)] },
      { ms: 160, y: -2, eyes: "happy", mouth: "open", arm: "up1", armLeft: "up1", props: [at("gift", 7, 2)] },
      { ms: 160, y: 0, eyes: "happy", props: [at("gift", 7, 4)] },
      { ms: 160, y: -2, eyes: "happy", mouth: "open", arm: "up1", armLeft: "up1", props: [at("gift", 7, 2)] },
      { ms: 300, eyes: "happy", props: [at("heart", 7, 3)] },
      { ms: 300, eyes: "happy", props: [at("heart", 7, 0)] },
      { ms: 500, eyes: "sleepy", mouth: "yawn", y: 1 },
      { ms: 900, eyes: "closed", mouth: "flat", y: 2, props: [at("z", 15, 6)] },
    ],
  },

  // ---- With the companion ---------------------------------------------------------------------
  // While nobody is at the computer, Pip fools around.
  {
    id: "juggle",
    on: "idle",
    unless: DAY,
    frames: [
      ...repeat(4, [
        { ms: 180, look: "upleft", mouth: "o", armLeft: "up1", props: [at("star", 2, 3), at("star", 8, 0), at("star", 15, 4)] },
        { ms: 180, look: "up", mouth: "o", arm: "up1", props: [at("star", 4, 0), at("star", 12, 1), at("star", 14, 6)] },
        { ms: 180, look: "upright", mouth: "open", armLeft: "up2", props: [at("star", 8, 0), at("star", 15, 3), at("star", 1, 5)] },
      ]),
      { ms: 300, eyes: "closed", mouth: "frown", props: [at("star", 8, 5)] },
      { ms: 500, eyes: "happy", props: [at("spark", 3, 13), at("spark", 16, 13)] },
    ],
  },
  {
    id: "peekaboo",
    on: "idle",
    unless: DAY,
    frames: [
      { ms: 300, y: 3, look: "left" },
      { ms: 300, y: 6, eyes: "closed" },
      { ms: 900, hidden: true },
      { ms: 500, y: 5, look: "left", mouth: "flat" },
      { ms: 500, y: 5, look: "right", mouth: "flat" },
      { ms: 300, y: 6, eyes: "closed" },
      { ms: 600, hidden: true },
      { ms: 200, y: -2, eyes: "happy", mouth: "open", arm: "up1", armLeft: "up1" },
      { ms: 500, eyes: "happy", mouth: "open", arm: "up2", armLeft: "up2" },
    ],
  },
  // Somebody came back.
  {
    id: "welcome-back",
    on: "cue",
    unless: ["night"],
    frames: [
      { ms: 300, mouth: "o" },
      { ms: 160, y: -3, mouth: "open", arm: "up1", armLeft: "up1" },
      { ms: 200, y: 0, eyes: "happy", mouth: "open" },
      ...repeat(3, [
        { ms: 200, eyes: "happy", mouth: "open", arm: "up1", armLeft: "up2" },
        { ms: 200, eyes: "happy", mouth: "open", arm: "up2", armLeft: "up1" },
      ]),
      { ms: 300, eyes: "happy", props: [at("heart", 7, 3)] },
      { ms: 300, eyes: "happy", props: [at("heart", 7, 0)] },
      { ms: 400, eyes: "wink" },
    ],
  },
  // A BUSY session ended while the app was closed.
  {
    id: "focus-done",
    on: "cue",
    unless: ["night"],
    clock: GREEN,
    frames: [
      { ms: 300, mouth: "o" },
      ...repeat(4, [
        { ms: 180, y: -2, eyes: "happy", mouth: "open", arm: "up1", armLeft: "up1", props: [at("star", 0, 1), at("spark", 20, 5)] },
        { ms: 180, eyes: "happy", mouth: "open", arm: "up2", armLeft: "up2", props: [at("spark", 2, 6), at("star", 19, 0)] },
      ]),
      { ms: 600, eyes: "wink" },
    ],
  },
];

/** The clock's colour when a scenario names none. */
export const CLOCK_COLOR = WHITE;
