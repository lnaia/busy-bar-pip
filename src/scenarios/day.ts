// Daytime: the rest between idle scenarios, what Pip does to keep busy, and the hello for the wheel's button.

import type { Scenario } from "../engine";
import { blink, breathe, glance, munch, repeat, wave } from "../actions";
import { SUNRISE, at, DAY } from "./shared";

export const DAY_SCENARIOS: Scenario[] = [
  // ---- The pause between two idle scenarios ---------------------------------------------------
  // group: Idle, by day :: Played whenever nothing else is, with the rest in between.
  // about: The pause between two idle scenarios: one slow breath and a blink. Built from the breathe and blink actions.
  { id: "rest", on: "rest", unless: DAY, frames: () => [...breathe(), ...blink()] },
  // about: The pause between two idle scenarios, second variant: Pip glances left and right, then blinks.
  { id: "rest-glance", on: "rest", unless: DAY, frames: () => [{ ms: 500 }, ...glance(), { ms: 400 }, ...blink(), { ms: 300 }] },
  // about: The pause between two idle scenarios, third variant: Pip settles, stretches both arms with a small yawn, and blinks.
  {
    id: "rest-stretch",
    on: "rest",
    unless: DAY,
    frames: () => [{ ms: 500, y: 1 }, { ms: 600, eyes: "closed", mouth: "yawn", arm: "up2", armLeft: "up2" }, { ms: 400, eyes: "happy" }, ...blink(), { ms: 400 }],
  },

  // ---- Day: Pip keeps busy -------------------------------------------------------------------
  // Hunger: Pip tries to eat the clock.
  {
    // about: Pip walks to the clock, opens wide and bites it twice. The clock flashes and does not give. Pip frowns, shakes its head and walks back.
    id: "nibble-the-clock",
    on: "idle",
    unless: DAY,
    weight: 1,
    frames: () => [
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
    // about: Pip digs at the ground, a root comes up, Pip eats it and is content.
    id: "dig",
    bare: true,
    on: "idle",
    unless: DAY,
    weight: 1,
    frames: () => [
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
    // about: A small clock appears. Pip pushes it across the stage, hops beside it, winks, and it sparkles away.
    id: "little-clock",
    on: "idle",
    unless: DAY,
    weight: 1,
    frames: () => [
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

  // Fooling around.
  {
    // about: Pip juggles three stars and drops them.
    id: "juggle",
    on: "idle",
    unless: DAY,
    frames: () => [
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
    frames: () => [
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

  // ---- The wheel's button: say hi -------------------------------------------------------------
  // group: Wheel button
  {
    // about: The wheel's button. Pip waves back and winks.
    id: "say-hi",
    on: "button:ok",
    unless: ["night"],
    frames: () => [{ ms: 200, y: 1, mouth: "o" }, ...wave(), { ms: 500, eyes: "wink" }],
  },
];
