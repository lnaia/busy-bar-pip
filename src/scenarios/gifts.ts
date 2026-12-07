// The Start button: a gift from the sky, by day and while Pip sleeps.

import type { Frame, Scenario } from "../engine";
import { munch, repeat } from "../actions";
import { NIGHT, at } from "./shared";

export const GIFT_SCENARIOS: Scenario[] = [
  // ---- A gift from the sky: the Start button. One of these, by chance ------------------------
  // group: Start button: a gift from the sky :: By day one of three gifts is drawn by weight. At night one of four reactions is drawn.
  {
    // about: A gift box falls. Pip reaches up, catches it on the head, hops with it, and it turns into a heart.
    id: "gift",
    on: "button:start",
    unless: ["night", "gardening", "playing", "missed"],
    weight: 2,
    frames: () => [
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
    // about: An apple lands on the floor. Pip walks over, opens wide, eats it and is content.
    id: "gift-apple",
    on: "button:start",
    unless: ["night", "gardening", "playing", "missed"],
    weight: 2,
    frames: () => [
      { ms: 250, look: "up", mouth: "o", props: [at("apple", 17, -2)] },
      { ms: 200, look: "upright", mouth: "o", props: [at("apple", 17, 4)] },
      { ms: 200, look: "right", mouth: "o", props: [at("apple", 17, 11)] },
      { ms: 200, look: "right", mouth: "open", props: [at("apple", 17, 13)] },
      { ms: 300, x: 2, y: 1, look: "right", mouth: "open", props: [at("apple", 17, 13)] },
      { ms: 300, x: 4, look: "right", mouth: "yawn", arm: "up2", props: [at("apple", 17, 12)] },
      { ms: 250, x: 4, eyes: "closed", mouth: "open", props: [at("apple", 15, 12)] },
      ...munch().map((f): Frame => ({ ...f, x: 4 })),
      { ms: 300, x: 4, y: 1, eyes: "happy" },
      { ms: 300, x: 4, eyes: "happy", mouth: "open", props: [at("heart", 11, 2)] },
      { ms: 300, x: 2, y: 1, eyes: "happy" },
      { ms: 400, eyes: "wink" },
    ],
  },
  {
    // about: A shower of stars. Pip watches with an open mouth, then cheers with both arms.
    id: "gift-stars",
    on: "button:start",
    unless: ["night", "gardening", "playing", "missed"],
    weight: 1,
    frames: () => [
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
    // about: The gift lands on sleeping Pip and rolls off. Pip frowns in its sleep and keeps sleeping.
    id: "gift-asleep-snore",
    on: "button:start",
    if: ["night"],
    weight: 3,
    clock: NIGHT,
    frames: () => [
      { ms: 250, eyes: "closed", mouth: "o", y: 2, props: [at("gift", 7, -3)] },
      { ms: 200, eyes: "closed", mouth: "o", y: 2, props: [at("gift", 7, 2)] },
      { ms: 250, eyes: "closed", mouth: "flat", y: 3, props: [at("gift", 7, 6)] },
      { ms: 300, eyes: "closed", mouth: "frown", y: 2, props: [at("gift", 13, 10)] },
      { ms: 900, eyes: "closed", mouth: "o", y: 2, props: [at("gift", 16, 12), at("z", 15, 5)] },
      { ms: 900, eyes: "closed", mouth: "flat", y: 1, props: [at("gift", 16, 12), at("zz", 19, 0)] },
    ],
  },
  {
    // about: The gift rolls off. One eye opens, looks at it, and closes again.
    id: "gift-asleep-peek",
    on: "button:start",
    if: ["night"],
    weight: 2,
    clock: NIGHT,
    frames: () => [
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
    // about: The gift rolls off. Both eyes half open, Pip looks at it, frowns, yawns and goes back to sleep.
    id: "gift-asleep-look",
    on: "button:start",
    if: ["night"],
    weight: 2,
    clock: NIGHT,
    frames: () => [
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
    // about: Pip wakes, takes the gift, celebrates with a heart, yawns and goes back to sleep.
    id: "gift-asleep-take",
    on: "button:start",
    if: ["night"],
    weight: 1,
    clock: NIGHT,
    frames: () => [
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
];
