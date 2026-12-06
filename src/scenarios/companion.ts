// Idle fooling around, and the scenarios the optional companion program cues.

import type { Scenario } from "../engine";
import { lookAround, repeat, walk, wave } from "../actions";
import { GREEN, at, DAY } from "./shared";

export const COMPANION_SCENARIOS: Scenario[] = [
  // ---- With the companion ---------------------------------------------------------------------
  // While nobody is at the computer, Pip fools around.
  // group: Idle, by day :: Played whenever nothing else is, with the rest in between.
  {
    // about: Pip juggles three stars and drops them.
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
    // about: Pip ducks below the stage, peeks out, ducks again and jumps up.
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
  // group: With the companion :: These need the optional companion program. Without it they never play.
  {
    // about: Companion only. Played when the owner returns to the computer: Pip, still looking left and right, spots them, jumps, waves both arms and sends a heart.
    id: "welcome-back",
    on: "cue",
    unless: ["night"],
    frames: [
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
  // Nobody is at the computer: Pip tries to get the owner's attention.
  {
    // about: Companion only. Idle, by day, while nobody is at the computer. Pip looks around, wonders where the owner is, walks to the clock, calls out twice, wonders again, and walks home with a smile.
    id: "where-are-you",
    on: "idle",
    if: ["away"],
    unless: DAY,
    frames: [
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
    // about: Companion only. Idle, by day, while nobody is at the computer. Pip leans in and knocks on the glass three times, listens left and right, knocks again, waves, and settles with a smile.
    id: "knock-knock",
    on: "idle",
    if: ["away"],
    unless: DAY,
    frames: [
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
  // A BUSY session ended while the app was closed.
  {
    // about: Companion only. Played when the app is next opened after a BUSY session ended: a cheer with stars.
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
