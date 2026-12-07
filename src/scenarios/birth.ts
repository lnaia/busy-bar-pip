// The birth: the hole the bird leaves in the clock, and the three pieces that fall out of it.

import type { Frame, Prop, Scenario } from "../engine";
import type { SpriteName } from "../sprites";
import { blink, cheer, glance, hop, lookAround, place, wave, walk } from "../actions";
import { PIP_BLUE, SUNRISE, PINK, GREEN, at } from "./shared";

const hole = (size: number) => at(`damage-${size}` as SpriteName, 32, 4);
const PIECE_A = at("chunk", 1, 14);
const PIECE_B = at("chunk", 21, 14);
const PIECE_C = at("chunk", 16, 14);
/** Where Pip stands to put a piece back. */
const AT_CLOCK = 18;

/** Pip walks with a piece of the clock on its head. */
const carry = (from: number, to: number): Frame[] =>
  walk(from, to, 4).map((f): Frame => ({
    ...f,
    arm: "up1",
    armLeft: "up1",
    props: [at("chunk", 9 + (f.x ?? 0), 6 + (f.y ?? 0))],
  }));

/**
 * Pip walks from `from` to stand at `stand` beside `piece`, lifts it, carries it to the clock and fits it in.
 * `size` is the hole before, `rest` the pieces still on the floor.
 */
function mend(from: number, stand: number, piece: Prop, size: number, rest: Frame["props"] = []): Frame[] {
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

export const BIRTH_SCENARIOS: Scenario[] = [
  // ---- Launch: a bird crashes into the clock and breaks it. Pip hatches and mends it ----------
  // group: Launch
  {
    // about: The first time the app runs by day, and never again. A bird flies in and crashes into the clock: a part of the first digit breaks off in three pieces, which land on the floor. The dazed bird leaves an egg and fades away. The egg wobbles, cracks and opens. Pip rises out, looks left, right and all around, hops and cheers. Then Pip sees the broken clock, picks the pieces up one by one, carries each on its head to the clock and fits it back. With the last piece in, the clock changes colour and Pip celebrates, walks home and waves.
    id: "birth",
    bare: true,
    on: "launch",
    unless: ["night", "born"],
    effect: "birth:born",
    frames: () => [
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
        ...cheer(2).map((f, i): Frame => ({ ...f, clock: [SUNRISE, GREEN, PINK, PIP_BLUE][i], props: [at("star", 14 + 5 * i, i % 2), at("spark", 36 - 4 * i, 2)] })),
        ...hop(2).map((f): Frame => ({ ...f, clock: PIP_BLUE })),
      ]),
      ...walk(AT_CLOCK, 0, 4),
      ...wave(),
      { ms: 600, eyes: "happy" },
    ],
  },
];
