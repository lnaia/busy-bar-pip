// When nobody has pressed a button for hours: Pip looks for the owner, and greets them when they are back.

import type { Scenario } from "../engine";
import { lookAround, repeat, walk, wave } from "../actions";
import { at, DAY } from "./shared";

export const ALONE_SCENARIOS: Scenario[] = [
  // Somebody is back: the first Start press after six hours without one, by day.
  // group: When nobody is around :: After hours without a button press, Pip looks for you, and welcomes you back.
  {
    // about: The first Start press after six hours without any button press, by day, in place of the gift, also while friends are on stage. Pip, still looking left and right, spots you, jumps, waves both arms and sends a heart.
    id: "welcome-back",
    on: "button:start",
    if: ["missed"],
    unless: ["night", "gardening"],
    frames: () => [
      { ms: 350, look: "left", mouth: "flat" },
      { ms: 350, look: "right", mouth: "flat" },
      { ms: 400, mouth: "o", props: [at("bang", 9, 1)] },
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
  // Nobody pressed a button for two hours: every second hour, at the hour's random minute, Pip looks for the owner.
  // Both fit in even hours and one is drawn. In the morning the garden visit is in the same draw with a weight of 2,
  // so it keeps half of the turns.
  {
    // about: By day, after two hours without a button press, every second hour at a random minute. Pip looks around, wonders where you are, walks to the clock, calls out twice, wonders again, and walks home with a smile.
    id: "where-are-you",
    on: "hourly",
    if: ["alone", "even-hour"],
    unless: DAY,
    frames: () => [
      { ms: 400, mouth: "o" },
      ...lookAround(),
      { ms: 600, look: "up", mouth: "o", props: [at("what", 8, 1)] },
      ...walk(0, 8),
      { ms: 500, x: 8, look: "right", mouth: "o" },
      ...repeat(2, [
        { ms: 300, x: 8, y: -1, look: "right", mouth: "open", arm: "up1", armLeft: "up1" },
        { ms: 400, x: 8, look: "right", mouth: "o" },
      ]),
      { ms: 700, x: 8, look: "upright", mouth: "flat", props: [at("what", 16, 1)] },
      ...walk(8, 0),
      { ms: 500, mouth: "flat" },
      { ms: 600, eyes: "happy" },
    ],
  },
  {
    // about: By day, after two hours without a button press, every second hour at a random minute. Pip leans in and knocks on the glass three times, listens left and right, knocks again, waves, and settles with a smile.
    id: "knock-knock",
    on: "hourly",
    if: ["alone", "even-hour"],
    unless: DAY,
    frames: () => [
      { ms: 400 },
      { ms: 300, y: 1 },
      ...repeat(3, [
        { ms: 150, y: 1, arm: "up1", props: [at("spark", 16, 8)] },
        { ms: 150, y: 1, arm: "up2" },
      ]),
      { ms: 600, y: 1, look: "left", mouth: "o" },
      { ms: 600, y: 1, look: "right", mouth: "o" },
      ...repeat(3, [
        { ms: 150, y: 1, arm: "up1", props: [at("spark", 16, 8)] },
        { ms: 150, y: 1, arm: "up2" },
      ]),
      { ms: 400, mouth: "o" },
      ...wave(3),
      { ms: 500, mouth: "flat" },
      { ms: 600, eyes: "happy" },
    ],
  },
];
