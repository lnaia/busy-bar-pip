// What the clock starts: the hour, the 17:00 party, the night and the morning.

import type { Frame, Scenario } from "../engine";
import type { SpriteName } from "../sprites";
import { repeat, wave } from "../actions";
import { NIGHT, CAMP, PIP_BLUE, SUNRISE, PINK, GREEN, at } from "./shared";

/** One bar of dancing next to the speaker, with the friends Pip invited and more eyes in the dark. */
const DISCO: Frame[] = [
  { ms: 260, x: 4, eyes: "happy", arm: "up1", clock: PINK, props: [at("speaker", 0, 9), at("friend-pink", 0, 5), at("friend-green", 19, 12), at("friend-yellow", 18, 4), at("note", 7, 3), at("guest", 11, 0)] },
  { ms: 260, x: 5, y: 1, eyes: "happy", mouth: "open", armLeft: "up1", clock: SUNRISE, props: [at("speaker", 0, 8), at("friend-pink", 0, 3), at("friend-green", 19, 11), at("friend-yellow", 18, 5), at("note-pink", 8, 0), at("guest", 11, 0)] },
  { ms: 260, x: 4, mouth: "open", arm: "up2", armLeft: "up2", clock: GREEN, props: [at("speaker", 0, 9), at("friend-pink", 0, 5), at("friend-green", 19, 12), at("friend-yellow", 18, 4), at("note", 6, 1), at("guest", 11, 1)] },
  { ms: 260, x: 5, y: 1, eyes: "happy", clock: PIP_BLUE, props: [at("speaker", 0, 8), at("friend-pink", 0, 3), at("friend-green", 19, 11), at("friend-yellow", 18, 5), at("note-pink", 9, 3), at("guest", 11, 0)] },
];

/** Pip by the campfire, with the tent behind. */
const camp = (fire: SpriteName, rest: Frame): Frame => ({
  x: -4,
  y: 1,
  ...rest,
  props: [at("moon", 20, 0), at("spark", 4, 2), at("spark", 13, 4), at("tent", 15, 11), at(fire, 11, 12), ...(rest.props ?? [])],
});

export const TIME_SCENARIOS: Scenario[] = [
  // ---- On the hour ---------------------------------------------------------------------------
  // group: Time :: Started by the BUSY Bar's clock.
  {
    // about: The minute becomes :00. Three hops with both arms up and stars. The clock turns Pip's blue.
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
    // about: A speaker drops in. Pip paces while the friends it invited arrive: a green one walks in, a pink one lands on the speaker, a yellow one floats in, and eyes appear in the dark. Then everybody dances while the clock changes colour on the beat.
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
  // group: With the companion :: These need the optional companion program. Without it they never play.
  // about: Companion only. While the companion's party flag is set, the dancing repeats instead of the daytime idle scenarios.
  { id: "disco", on: "idle", if: ["party"], unless: ["night"], bare: true, frames: repeat(4, DISCO) },

  // ---- Night: Pip sleeps, and the clock dims -------------------------------------------------
  // group: Time :: Started by the BUSY Bar's clock.
  {
    // about: Replaces every daytime idle scenario. Eyes closed, slow breathing, the mouth opens on the out-breath, z's rise. The clock dims.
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
    // about: Friday and Saturday nights. Pip sits by a fire with a tent, the moon and stars, eyes half closed, and dozes off.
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
    // about: Wakes with half-closed eyes, yawns with both arms stretched, waves. The clock turns yellow. Replaces the hour cheer at 07:00.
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
];
