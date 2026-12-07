// New Year's Eve: the one time the clock goes dark. From 23:59 on 31 December Pip and three friends share food and
// juice and count the last ten seconds down. At 00:00 the fireworks start. At 00:01 the friends go home and the
// clock comes back, a little brighter with each step. Always on: it is not part of the holiday season's setting.
//
// The long stretches are short loops repeated: repeat() puts the same few frames in the list again and again, so a
// minute of party costs the memory of a handful of frames.

import type { Frame, Prop, Scenario } from "../engine";
import type { SpriteName } from "../sprites";
import { repeat } from "../actions";
import { at } from "./shared";

/** The clock is black on black for the party, and comes back through these on the way to the night's blue. */
const DARK = "#000000FF";
const FADE = ["#18202CFF", "#304058FF", "#475F84FF", "#5F7FB0FF"];

/** The table with cookies, an apple and three glasses of juice, in the middle of the display. */
const TABLE: Prop[] = [at("table", 27, 12), at("cookies", 28, 10), at("apple", 35, 9)];
/** The friends, to the right of the table. `up` lifts them by a pixel in turn: 1 pink, 2 green, 3 yellow, 4 all. */
const friends = (up = 0): Prop[] => [
  at("friend-pink", 18, up === 1 || up === 4 ? 11 : 12),
  at("friend-green", 43, up === 2 || up === 4 ? 11 : 12),
  at("friend-yellow", 51, up === 3 || up === 4 ? 11 : 12),
];
/** A glass of juice by each friend and one by Pip. `raised` lifts them for a toast. */
const juice = (raised: boolean): Prop[] => [at("juice", 15, raised ? 7 : 9), at("juice", 24, raised ? 8 : 10), at("juice", 40, raised ? 8 : 10), at("juice", 57, raised ? 8 : 10)];
const party = (up: number, raised: boolean, more: Prop[] = []): Prop[] => TABLE.concat(friends(up), juice(raised), more);

/** The seconds left, above the table. */
const count = (n: number): Prop[] => (n > 9 ? [at("n1", 30, 2), at("n0", 34, 2)] : [at(`n${n}` as SpriteName, 32, 2)]);
const countdown = (): Frame[] => {
  const frames: Frame[] = [];
  for (let n = 10; n > 0; n--) {
    const even = n % 2 === 0;
    frames.push({ ms: 1000, y: even ? 0 : -1, look: "upright", mouth: "open", arm: even ? "up1" : "up2", armLeft: even ? "up1" : "up2", props: party(even ? 0 : 4, !even, count(n)) });
  }
  return frames;
};

/** One bar of eating and drinking: 1.2 s. */
const feast = (): Frame[] => [
  { ms: 300, eyes: "happy", mouth: "open", props: party(1, false) },
  { ms: 300, eyes: "happy", mouth: "flat", arm: "up1", props: party(2, true) },
  { ms: 300, eyes: "happy", mouth: "open", props: party(3, false) },
  { ms: 300, look: "right", mouth: "flat", arm: "up1", props: party(0, true) },
];
/** Waiting for it: everybody looks up, and the dark above twinkles. 1 s. */
const wait = (): Frame[] => [
  { ms: 500, look: "upright", mouth: "o", props: party(0, false, [at("spark", 31, 2), at("spark", 47, 4)]) },
  { ms: 500, y: 1, look: "upright", mouth: "o", props: party(4, false, [at("spark", 37, 1), at("spark", 22, 3)]) },
];

/** One round of fireworks: rockets climb, burst small, bloom wide and fall as sparks, while everybody jumps. 2 s. */
const rocket = (x: number, y: number): Prop[] => [at("spark", x, y), at("spark", x, y + 2)];
const fireworks = (): Frame[] => [
  { ms: 250, look: "upright", mouth: "o", props: party(0, false, [...rocket(30, 8), ...rocket(58, 10)]) },
  { ms: 250, look: "upright", mouth: "open", arm: "up1", armLeft: "up1", props: party(4, true, [at("boom-y", 28, 2), ...rocket(58, 5), ...rocket(10, 6)]) },
  { ms: 250, y: -2, eyes: "happy", mouth: "open", arm: "up2", armLeft: "up2", props: party(0, true, [at("bloom-y", 27, 0), at("boom-h", 56, 1), ...rocket(10, 2)]) },
  { ms: 250, eyes: "happy", mouth: "open", arm: "up1", armLeft: "up1", props: party(4, false, [at("spark", 28, 6), at("spark", 33, 7), at("bloom-h", 55, 0), at("boom-n", 8, 0), ...rocket(46, 8)]) },
  { ms: 250, y: -2, eyes: "happy", mouth: "open", arm: "up2", armLeft: "up2", props: party(0, true, [at("spark", 56, 7), at("spark", 61, 6), at("bloom-z", 43, 0), ...rocket(20, 6), ...rocket(66, 8)]) },
  { ms: 250, eyes: "happy", mouth: "open", arm: "up1", armLeft: "up1", props: party(4, true, [at("spark", 44, 7), at("spark", 49, 6), at("boom-h", 18, 1), at("boom-y", 64, 2), ...rocket(36, 7)]) },
  { ms: 250, y: -2, eyes: "happy", mouth: "open", arm: "up2", armLeft: "up2", props: party(0, false, [at("bloom-h", 17, 0), at("bloom-y", 63, 0), at("boom-n", 34, 1)]) },
  { ms: 250, eyes: "happy", props: party(4, false, [at("spark", 19, 7), at("spark", 66, 7), at("bloom-z", 33, 0)]) },
];

export const NEW_YEAR_SCENARIOS: Scenario[] = [
  // group: New Year's Eve :: From 23:59 on 31 December to 00:01, whatever the settings. The only scenarios in which the time is not shown: the clock is dark for the two minutes and comes back at 00:01. They wake Pip for it. Recorded with the date pretended.
  {
    // about: 31 December at 23:59. The clock goes dark. A table drops in with cookies, an apple and juice, three friends hop in, and everybody eats and drinks. In the last twenty seconds they look up and wait, and the last ten are counted down above the table.
    id: "new-year-eve",
    on: "time:23:59",
    if: ["new-year-eve"],
    bare: true,
    clock: DARK,
    yields: true,
    frames: () => [
      { ms: 600, look: "right", mouth: "o" },
      { ms: 300, look: "upright", mouth: "o", props: [at("table", 27, 2), at("spark", 31, 10)] },
      { ms: 300, look: "right", mouth: "open", props: [at("table", 27, 12), at("spark", 25, 13), at("spark", 39, 13)] },
      { ms: 400, eyes: "happy", props: TABLE },
      { ms: 250, look: "right", arm: "up1", props: [...TABLE, at("friend-pink", 72, 12)] },
      { ms: 250, look: "right", arm: "up2", props: [...TABLE, at("friend-pink", 60, 9)] },
      { ms: 250, look: "right", arm: "up1", props: [...TABLE, at("friend-pink", 46, 12), at("friend-green", 72, 12)] },
      { ms: 250, look: "right", arm: "up2", props: [...TABLE, at("friend-pink", 44, 5), at("friend-green", 60, 9)] },
      { ms: 250, look: "right", arm: "up1", props: [...TABLE, at("friend-pink", 22, 9), at("friend-green", 50, 12), at("friend-yellow", 72, 12)] },
      { ms: 250, look: "right", arm: "up2", props: [...TABLE, at("friend-pink", 18, 12), at("friend-green", 43, 9), at("friend-yellow", 62, 9)] },
      { ms: 250, look: "right", arm: "up1", props: [...TABLE, at("friend-pink", 18, 12), at("friend-green", 43, 12), at("friend-yellow", 54, 12)] },
      { ms: 400, eyes: "happy", props: [...TABLE, ...friends()] },
      { ms: 300, eyes: "happy", mouth: "open", props: party(4, false) },
      // 4 s so far. Then 36 s of feast, 10 s of waiting, and the 10 s of the countdown: one minute.
      ...repeat(30, feast()),
      ...repeat(10, wait()),
      ...countdown(),
      // Midnight starts the fireworks. If it is a moment late, everybody holds their breath.
      { ms: 3000, y: 1, eyes: "closed", mouth: "o", props: party(0, true) },
    ],
  },
  {
    // about: 1 January at 00:00. Fireworks across the whole dark display: rockets climb, burst and bloom in yellow, pink, green and blue while Pip and the friends jump with their glasses raised. It goes on until 00:01.
    id: "new-year",
    on: "time:00:00",
    if: ["new-year-day"],
    bare: true,
    clock: DARK,
    yields: true,
    frames: () => repeat(32, fireworks()),
  },
  {
    // about: 1 January at 00:01. The last sparks fall, the friends hop off home, Pip waves, and the clock comes back in four steps, from nearly black to the night's blue. Then Pip yawns and goes back to sleep.
    id: "new-year-clock",
    on: "time:00:01",
    if: ["new-year-day"],
    bare: true,
    clock: DARK,
    frames: () => [
      { ms: 400, eyes: "happy", props: party(0, false, [at("spark", 30, 5), at("spark", 58, 6), at("spark", 12, 4)]) },
      { ms: 300, look: "right", arm: "up1", props: [at("table", 27, 12), at("friend-pink", 30, 9), at("friend-green", 52, 12), at("friend-yellow", 60, 9), at("spark", 31, 9)] },
      { ms: 300, look: "right", arm: "up2", props: [at("friend-pink", 48, 12), at("friend-green", 62, 9), at("friend-yellow", 70, 12), at("spark", 33, 13)] },
      { ms: 300, look: "right", arm: "up1", props: [at("friend-pink", 62, 9)] },
      { ms: 300, look: "right", arm: "up2", props: [at("friend-pink", 72, 12)] },
      { ms: 600, look: "right", clock: FADE[0] },
      { ms: 600, eyes: "happy", clock: FADE[1] },
      { ms: 600, eyes: "sleepy", clock: FADE[2] },
      { ms: 900, eyes: "sleepy", mouth: "yawn", arm: "up2", armLeft: "up2", clock: FADE[3] },
      { ms: 600, eyes: "closed", mouth: "flat", y: 1, clock: FADE[3] },
    ],
  },
];
