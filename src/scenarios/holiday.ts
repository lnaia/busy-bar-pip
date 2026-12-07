// ---- The holiday season -------------------------------------------------------------------------
// From 1 to 24 December Pip wears something different each day and the stage has a decoration: the engine
// draws both over every scenario, so nothing here is needed for that. These are the season's own scenarios.

import type { Frame, Scenario } from "../engine";
import type { SpriteName } from "../sprites";
import { cheer, hop, munch, place, repeat, wave, walk } from "../actions";
import { CAMP, SUNRISE, at } from "./shared";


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
function santaFriend(sprite: SpriteName, h: number, left: boolean): Frame[] {
  const spot = left ? 0 : 19;
  const from = left ? -6 : 26;
  const look = left ? "left" : "right";
  const floor = 16 - h;
  const pip = left ? 2 : 1;
  const path = [from, Math.round((2 * from + spot) / 3), Math.round((from + 2 * spot) / 3), spot];
  const reach: Partial<Frame> = left ? { armLeft: "up2" } : { arm: "up2" };
  return [
    { ms: 500, look, mouth: "o" },
    ...path.map((x, i): Frame => ({ ms: 260, look, mouth: i > 1 ? "open" : "o", props: [at(sprite, x, floor - (i % 2))] })),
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
      .map((x, i): Frame => ({ ms: 260, x: pip, look, props: [at(sprite, x, floor - (i % 2)), at("gift", x, floor - 4 - (i % 2))] })),
    ...place({ x: pip }, wave(2)),
    { ms: 400, eyes: "happy" },
  ];
}

const SANTA_DAY: Pick<Scenario, "on" | "if" | "unless"> = { on: "idle", if: ["xmas"], unless: ["night"] };

export const HOLIDAY_SCENARIOS: Scenario[] = [
  // ---- Once a day until the 24th: a parcel drops in, and Pip comes out of it wearing the day's costume ----
  // group: The holiday season: dressing up
  {
    // about: Once a day from 1 to 24 December, after whatever was playing when the app first has the stage that day (after 07:00 if it ran through the night). Until then Pip wears nothing festive. A parcel drops onto Pip, sparks, and Pip comes out wearing the day's costume, hops and cheers. Recorded with the date pretended to be 1 December.
    id: "holiday-dress",
    on: "dress",
    if: ["advent"],
    unless: ["night"],
    effect: "holiday:dressed",
    frames: () => [
      { ms: 250, look: "up", mouth: "o", wear: "none", props: [at("gift", 7, -3)] },
      { ms: 200, look: "up", mouth: "open", wear: "none", props: [at("gift", 7, 1)] },
      { ms: 250, eyes: "closed", wear: "none", props: [at("spark", 5, 2), at("spark", 13, 1), at("spark", 9, 0)] },
      ...place({ wear: "today", props: [at("spark", 3, 3), at("spark", 15, 4)] }, [{ ms: 400, eyes: "happy" }, ...hop(1), ...cheer(3)]),
      { ms: 400, eyes: "wink", wear: "today", props: [at("star", 15, 1)] },
    ],
  },

  // ---- The 25th at 00:00: Pip sneaks off, the reindeer pass, and Pip is back as Santa ----
  // group: The holiday season: the 25th :: The night scenario plays once at 00:00, then cookies and milk loop until 07:00, then the gift loop runs all day with a friend coming by four times in seven on average. The garden visits and the 17:00 party step aside on the 25th. Recorded with the date pretended to be 25 December.
  {
    // about: The 25th at 00:00. Pip, without a costume, narrows its eyes, tiptoes to the left edge, looks back with a wink and slips out of sight. Sparks. Two reindeer and a sleigh cross the display and climb away into the sky. Pip walks back in as Santa and cheers. The clock is small in the corner for this one.
    id: "santa-eve",
    on: "time:00:00",
    if: ["xmas"],
    bare: true,
    corner: true,
    frames: () => [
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
      ...[-12, -8, -4, 0].map((x, i): Frame => ({ ms: 220, x, y: i % 2, look: "right", eyes: "happy" })),
      ...cheer(2),
      { ms: 600, y: 1, eyes: "happy" },
    ],
  },
  // Until 07:00: cookies and milk.
  {
    // about: The 25th until 07:00, in place of sleep. Santa Pip sits with a plate of cookies and a glass of milk: takes a cookie, munches, takes a sip, rests.
    id: "santa-cookies",
    on: "idle",
    if: ["xmas", "night"],
    clock: CAMP,
    frames: () => place({ y: 1, props: [at("cookies", 16, 14), at("milk", 22, 12)] }, [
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
    // about: The 25th at 07:00, in place of the usual wake-up. Santa Pip yawns and stretches, a sack drops in, Pip hops and cheers.
    id: "santa-morning",
    on: "time:07:00",
    if: ["xmas"],
    clock: SUNRISE,
    frames: () => [
      { ms: 600, y: 1, eyes: "closed", mouth: "flat" },
      { ms: 800, eyes: "closed", mouth: "yawn", arm: "up1", armLeft: "up1" },
      { ms: 300, look: "upright", mouth: "o", props: [at("sack", 16, -4)] },
      { ms: 200, look: "right", mouth: "o", props: [at("sack", 16, 4)] },
      ...place({ props: [at("sack", 16, 11)] }, [{ ms: 400, look: "right", eyes: "happy" }, ...hop(1), ...cheer(3), { ms: 500, eyes: "wink" }]),
    ],
  },
  // The whole day: Santa Pip sets gifts down, right and left.
  {
    // about: The 25th from 07:00 to 22:00, in place of the daytime rotation. Santa Pip walks right and sets a gift down, walks back and sets one down on the left, cheers, and the gifts turn into hearts.
    id: "santa-gifts",
    ...SANTA_DAY,
    weight: 3,
    frames: () => [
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
  // about: The 25th, mixed into the gift loop. The green friend walks in from the right. Santa Pip holds out a gift, the friend takes it on its head, hops twice, and leaves with it. Pip waves.
  { id: "santa-friend-green", ...SANTA_DAY, frames: () => santaFriend("friend-green", 4, false) },
  // about: The same from the left, with the pink friend.
  { id: "santa-friend-pink", ...SANTA_DAY, frames: () => santaFriend("friend-pink", 4, true) },
  // about: The same from the right, with the yellow friend.
  { id: "santa-friend-yellow", ...SANTA_DAY, frames: () => santaFriend("friend-yellow", 4, false) },
  // about: The same from the left, with the elf.
  { id: "santa-friend-elf", ...SANTA_DAY, frames: () => santaFriend("elf", 6, true) },
];
