// ---- The garden ---------------------------------------------------------------------------------
// All day the garden is a small sprite at the left of the floor. During a visit (`wide`) it is the whole display,
// fourteen plants, and the clock is small in the top-right corner: nothing may go into x 50 and up, y 0 to 9,
// so Pip, who is 8 tall, goes no further right than offset 36.
// Pip walks along it; `o` below is Pip's offset from home.

import type { Frame, Scenario } from "../engine";
import { cheer, hop, place, repeat, wave, walk } from "../actions";
import { at } from "./shared";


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
  ...go(from, o).map((f): Frame => ({ ...f, mouth: "flat" })),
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
// The weight of 2 keeps half of the turns for the garden in the hours it shares with the two "alone" scenarios.
const GARDEN: Pick<Scenario, "on" | "sets" | "wide" | "unless" | "weight"> = { on: "hourly", sets: ["gardening"], wide: true, unless: ["xmas"], weight: 2 };

export const GARDEN_SCENARIOS: Scenario[] = [
  // Before there is a garden, whatever the hour: Pip digs and sows along the whole floor, and waters.
  // group: The garden :: Morning visits, 07:00 to 12:00, once an hour at a minute drawn at random from :05 to :55. Odd hours (07, 09, 11) Pip tends the garden, even hours (08, 10) Pip keeps it company. Each has one variant per phase of the garden. During a visit the garden covers the whole display and the clock is small, in the top-right corner.
  {
    // about: Before there is a garden, at the first morning visit, whatever the hour. Pip walks the length of the display, digging and sowing at three stops; the seeds stay in the ground behind. Then Pip waters twice on the way back and cheers. The garden starts its cycle today. Recorded with no garden.
    id: "garden-plant",
    ...GARDEN,
    if: ["morning", "garden-new"],
    effect: "garden:plant",
    frames: () => [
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
    // about: Odd hours, growing phase. Pip walks along the garden and waters at three stops, wipes its brow at the far end, and cheers as the sprouts sparkle. Recorded on day 2 of the cycle.
    id: "garden-tend-growing",
    ...GARDEN,
    if: ["morning", "odd-hour", "garden-growing"],
    frames: () => [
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
    // about: Odd hours, bloom phase. Pip waters at three stops; the flowers sparkle and hearts rise along the garden. Pip hops and cheers in the middle. Recorded on day 5.
    id: "garden-tend-bloom",
    ...GARDEN,
    if: ["morning", "odd-hour", "garden-bloom"],
    frames: () => [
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
    // about: Odd hours, decay phase. Twice along the garden Pip tugs a dry stalk out and throws it away, then puts a seed in for the next garden and sighs. Recorded on day 8.
    id: "garden-tend-decay",
    ...GARDEN,
    if: ["morning", "odd-hour", "garden-decay"],
    frames: () => [
      { ms: 800, look: "right", mouth: "frown" },
      // Twice along the garden, Pip pulls a dry stalk out and throws it away.
      ...pull(0, 20),
      ...pull(20, 36),
      // And puts a seed in, for the next garden.
      { ms: 300, x: 36, look: "left", armLeft: "up1", mouth: "flat", props: [at("seed", 33, 10)] },
      { ms: 250, x: 36, look: "left", mouth: "flat", props: [at("seed", 33, 13)] },
      { ms: 160, x: 36, y: 1, look: "left", armLeft: "up2", mouth: "flat" },
      { ms: 700, x: 36, y: 1, eyes: "sleepy", mouth: "o" },
      ...go(36, 0).map((f): Frame => ({ ...f, mouth: "flat" })),
      { ms: 500, mouth: "flat" },
    ],
  },

  // ---- Even hours: Pip keeps the garden company ----
  {
    // about: Even hours, growing phase. Pip crouches in the middle and watches. Nothing happens, Pip gets drowsy, then a sprout far to the right moves: Pip jumps, runs over, measures it against an arm, hops and cheers. Recorded on day 3.
    id: "garden-enjoy-growing",
    ...GARDEN,
    if: ["morning", "even-hour", "garden-growing"],
    frames: () => [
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
      ...go(24, 34).map((f): Frame => ({ ...f, mouth: "open" })),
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
    // about: Even hours, bloom phase. Pip smells the flowers. A butterfly comes along the garden and lands on Pip's head, then flies off; Pip runs after it, a second one joins, and both leave over the flowers. Pip waves. Recorded on day 6.
    id: "garden-enjoy-bloom",
    ...GARDEN,
    if: ["morning", "even-hour", "garden-bloom"],
    frames: () => [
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
      ...go(12, 32).map((f, i): Frame => ({ ...f, mouth: "open", props: [at(i % 2 === 0 ? "fly-b" : "fly-a", 35 + 2 * i, 4 - 2 * (i % 2))] })),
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
    // about: Even hours, decay phase. Pip walks to the middle, pats the drooping flowers, a petal falls anyway, Pip sighs and stays close with eyes closed. Recorded on day 7.
    id: "garden-enjoy-decay",
    ...GARDEN,
    if: ["morning", "even-hour", "garden-decay"],
    frames: () => [
      { ms: 800, look: "right", mouth: "frown" },
      ...go(0, 26).map((f): Frame => ({ ...f, mouth: "flat" })),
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
      ...go(26, 0).map((f): Frame => ({ ...f, mouth: "flat" })),
      { ms: 500, mouth: "flat" },
    ],
  },

  // ---- A gift during a visit ----
  // While the garden grows, the gift is a watering can, and the garden ages by a day. Once a day.
  {
    // about: Start pressed during a garden visit while the garden is growing. A watering can falls, Pip runs the length of the garden watering, stars rise behind, and the garden ages by one day. Once a day. Recorded on day 2: the garden is a day older when the scenario ends.
    id: "garden-gift-grow",
    on: "button:start",
    if: ["gardening", "garden-boost"],
    effect: "garden:grow",
    wide: true,
    frames: () => [
      { ms: 300, look: "up", mouth: "o", props: [at("can", 9, -3)] },
      { ms: 200, look: "up", mouth: "open", arm: "up1", armLeft: "up1", props: [at("can", 9, 1)] },
      { ms: 400, eyes: "happy", arm: "up1", armLeft: "up1", props: [at("can", 9, 5)] },
      // Pip runs the length of the garden with it, and stars rise behind.
      ...go(0, 8),
      ...waterAt(8, 3),
      ...go(8, 22).map((f): Frame => ({ ...f, props: [at("star", 2, 5), at("spark", 9, 7)] })),
      ...waterAt(22, 3).map((f): Frame => ({ ...f, props: [...(f.props ?? []), at("star", 6, 4)] })),
      ...go(22, 36).map((f): Frame => ({ ...f, props: [at("star", 16, 4), at("spark", 24, 6), at("spark", 4, 3)] })),
      ...waterAt(36, 3).map((f): Frame => ({ ...f, props: [...(f.props ?? []), at("star", 26, 3), at("spark", 12, 5)] })),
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
    // about: Start pressed during a garden visit at any other time. A bag of seeds lands, Pip opens it and is pleased. The garden does not change. Recorded on day 5.
    id: "garden-gift",
    on: "button:start",
    if: ["gardening"],
    unless: ["garden-boost"],
    frames: () => [
      { ms: 300, look: "up", mouth: "o", props: [at("bag", 15, -3)] },
      { ms: 200, look: "upright", mouth: "o", props: [at("bag", 15, 3)] },
      { ms: 200, look: "right", mouth: "open", props: [at("bag", 15, 9)] },
      { ms: 500, look: "right", eyes: "happy", props: [at("bag", 15, 13)] },
      { ms: 300, x: 1, look: "right", arm: "up2", props: [at("bag", 15, 13), at("seed", 17, 11)] },
      { ms: 300, x: 1, look: "right", mouth: "open", props: [at("bag", 15, 13), at("seed", 19, 9), at("seed", 14, 10)] },
      { ms: 350, eyes: "happy", props: [at("bag", 15, 13), at("heart", 16, 7)] },
      { ms: 350, eyes: "happy", props: [at("bag", 15, 13), at("heart", 16, 4)] },
      ...cheer(2).map((f): Frame => ({ ...f, props: [at("bag", 15, 13)] })),
    ],
  },
];
