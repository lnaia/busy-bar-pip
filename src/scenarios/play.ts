// Play: daytime idle scenarios in which Pip is never alone. Friends come by, and a gift during one is shared with them.
// Each sets "playing" and a flag of its own while it runs, so that the Start button's gift is the one for that company.

import type { Frame, Prop, Scenario } from "../engine";
import { cheer, hop, munch, place, walk, wave } from "../actions";
import { at, DAY } from "./shared";

/** When the play scenarios run: with the other daytime idle ones. */
const PLAY: Pick<Scenario, "on" | "unless"> = { on: "idle", unless: DAY };

// ---- The picnic: a blanket along the floor, a basket, and a friend on each side of Pip ----
const BLANKET = at("blanket", 0, 15);
const BASKET = at("basket", 16, 12);
/** The two friends on the blanket. `bob` 1 lifts the pink one, 2 the green one, 3 both. */
const guests = (bob = 0): Prop[] => [at("friend-pink", 0, bob % 2 === 1 ? 10 : 11), at("friend-green", 19, bob > 1 ? 10 : 11)];
const picnicCompany = (bob: number): Prop[] => [BLANKET, BASKET, ...guests(bob === 0 ? 0 : 3)];

// ---- The frog ----
const frog = (x: number, y: number, leap = false): Prop => at(leap ? "frog-leap" : "frog", x, y);
const frogCompany = (bob: number): Prop[] => [frog(18, bob === 0 ? 13 : 10, bob !== 0)];

// ---- The bunny and the ball ----
const bunny = (x: number, y: number): Prop => at("bunny", x, y);
const ball = (x: number, y: number): Prop => at("ball", x, y);
/** One pass of the ball from the bunny to Pip and back, Pip at offset -3 and the bunny at x 19. */
const rally = (): Frame[] => [
  { ms: 180, x: -3, look: "right", props: [bunny(19, 9), ball(16, 9)] },
  { ms: 180, x: -3, look: "upright", props: [bunny(19, 10), ball(14, 6)] },
  { ms: 180, x: -3, look: "right", arm: "up1", props: [bunny(19, 10), ball(12, 9)] },
  { ms: 200, x: -3, y: -1, eyes: "happy", arm: "up2", props: [bunny(19, 10), ball(12, 7)] },
  { ms: 180, x: -3, look: "upright", arm: "up1", props: [bunny(19, 10), ball(14, 5)] },
  { ms: 180, x: -3, look: "right", props: [bunny(19, 9), ball(16, 8)] },
  { ms: 220, x: -3, look: "right", props: [bunny(19, 10), ball(17, 13)] },
];
const bunnyCompany = (bob: number): Prop[] => [bunny(19, bob === 0 ? 10 : 8), ball(16, bob === 0 ? 13 : 11)];

// ---- The bugs ----
const bugs = (bx: number, by: number, lx: number, ly: number, flap: number): Prop[] => [at(flap % 2 === 0 ? "fly-a" : "fly-b", bx, by), at("ladybird", lx, ly)];
const bugCompany = (bob: number): Prop[] => bugs(17, bob === 0 ? 3 : 2, 1, bob === 0 ? 5 : 4, bob);

/** A gift from the sky during play: Pip catches it and everybody on stage hops with joy. */
function giftWith(company: (bob: number) => Prop[]): Frame[] {
  const f = (frame: Frame, bob = 0): Frame => ({ ...frame, props: [...company(bob), ...(frame.props ?? [])] });
  const out: Frame[] = [
    f({ ms: 250, look: "up", mouth: "o", props: [at("gift", 7, -3)] }),
    f({ ms: 200, look: "up", mouth: "open", arm: "up1", armLeft: "up1", props: [at("gift", 7, 1)] }),
    f({ ms: 300, y: 1, eyes: "closed", mouth: "flat", props: [at("gift", 7, 5)] }),
    f({ ms: 400, eyes: "happy", props: [at("gift", 7, 4)] }),
  ];
  for (let i = 0; i < 6; i++) {
    const up = i % 2 === 0;
    out.push(f({ ms: 180, y: up ? -2 : 0, eyes: "happy", mouth: "open", arm: up ? "up2" : "up1", armLeft: up ? "up2" : "up1", props: [at("gift", 7, up ? 2 : 4)] }, up ? 0 : 1));
  }
  out.push(f({ ms: 700, eyes: "happy", props: [at("heart", 7, 3), at("spark", 4, 1), at("spark", 14, 2)] }), f({ ms: 400, eyes: "wink" }));
  return out;
}

export const PLAY_SCENARIOS: Scenario[] = [
  // group: Play, by day: Pip and friends :: Daytime idle scenarios in which Pip is never alone. The daytime idle scenarios play in a shuffled order, each once before any repeats. A gift during one of these is shared with whoever is on stage.
  {
    // about: Idle, by day. Pip walks in carrying a rolled blanket, spreads it along the floor and sets down a basket. A pink friend and a green friend arrive and sit on either side. An apple comes out of the basket, everybody munches, a heart rises, and the friends hop off home.
    id: "picnic",
    ...PLAY,
    bare: true,
    sets: ["playing", "picnic"],
    frames: () => [
      ...walk(-12, 1, 3).map((f): Frame => ({ ...f, arm: "up2", armLeft: "up2", props: [at("blanket-roll", (f.x ?? 0) + 8, 5 + (f.y ?? 0))] })),
      { ms: 400, x: 1, look: "right", mouth: "o", arm: "up2", armLeft: "up2", props: [at("blanket-roll", 9, 5)] },
      { ms: 250, x: 1, y: 1, look: "right", props: [at("blanket-roll", 17, 13)] },
      { ms: 250, x: 1, look: "right", mouth: "open", props: [at("blanket-half", 12, 15)] },
      { ms: 300, x: 1, look: "left", mouth: "open", props: [BLANKET, at("spark", 2, 13), at("spark", 21, 13)] },
      ...place({ x: 1, props: [BLANKET] }, hop(1)),
      { ms: 300, x: 1, look: "right", arm: "up1", props: [BLANKET, at("spark", 17, 11), at("spark", 16, 13)] },
      { ms: 400, x: 1, eyes: "happy", props: [BLANKET, BASKET] },
      // The pink friend hops in from the left, the green one from the right.
      ...place({ x: 1, props: [BLANKET, BASKET] }, [
        { ms: 220, look: "left", armLeft: "up1", props: [at("friend-pink", -4, 11)] },
        { ms: 220, look: "left", armLeft: "up2", props: [at("friend-pink", -2, 9)] },
        { ms: 220, look: "left", armLeft: "up1", props: [at("friend-pink", -1, 11)] },
        { ms: 220, look: "left", armLeft: "up2", props: [at("friend-pink", 0, 9)] },
        { ms: 350, eyes: "happy", props: [at("friend-pink", 0, 11)] },
        { ms: 220, look: "right", arm: "up1", props: [at("friend-pink", 0, 11), at("friend-green", 24, 11)] },
        { ms: 220, look: "right", arm: "up2", props: [at("friend-pink", 0, 11), at("friend-green", 22, 9)] },
        { ms: 220, look: "right", arm: "up1", props: [at("friend-pink", 0, 11), at("friend-green", 20, 11)] },
        { ms: 220, look: "right", arm: "up2", props: [at("friend-pink", 0, 11), at("friend-green", 19, 9)] },
      ]),
      ...place({ x: 1, props: [BLANKET, BASKET] }, [
        { ms: 400, eyes: "happy", props: guests() },
        { ms: 300, look: "right", mouth: "o", props: [...guests(), at("apple", 16, 8)] },
        { ms: 300, look: "upright", mouth: "open", props: [...guests(), at("apple", 16, 5), at("spark", 15, 9), at("spark", 18, 8)] },
        { ms: 300, look: "up", mouth: "open", props: [...guests(), at("spark", 3, 8), at("spark", 10, 5), at("spark", 21, 8)] },
        ...munch(4).map((f, i): Frame => ({ ...f, props: guests(1 + (i % 2)) })),
        { ms: 700, eyes: "happy", props: [...guests(), at("heart", 8, 2)] },
        ...hop(1).map((f, i): Frame => ({ ...f, props: [...guests(i % 2 === 1 ? 3 : 0), at("heart", 8, 1)] })),
        { ms: 500, eyes: "happy", props: guests() },
        // Home time: the friends hop off the way they came, and Pip waves.
        { ms: 220, look: "left", armLeft: "up1", props: [at("friend-pink", -1, 9), at("friend-green", 20, 9)] },
        { ms: 220, look: "left", armLeft: "up2", props: [at("friend-pink", -3, 11), at("friend-green", 22, 11)] },
        { ms: 220, look: "right", arm: "up1", props: [at("friend-pink", -5, 9), at("friend-green", 24, 9)] },
        { ms: 220, look: "right", arm: "up2" },
        { ms: 500, eyes: "wink" },
      ]),
      { ms: 300, x: 1, eyes: "happy", props: [at("blanket-half", 12, 15), at("spark", 3, 14)] },
      { ms: 300, x: 1, eyes: "happy", props: [at("blanket-roll", 17, 13), at("spark", 12, 14)] },
    ],
  },
  {
    // about: Idle, by day. A frog hops in. Pip goes after it, the frog leaps clean over Pip, Pip turns and follows, and the frog jumps onto Pip's head. Both hold still, pleased, then the frog hops away and Pip waves.
    id: "chase-the-frog",
    ...PLAY,
    sets: ["playing", "frog"],
    frames: () => [
      { ms: 400, look: "right", mouth: "o", props: [frog(22, 13)] },
      { ms: 220, look: "right", mouth: "o", props: [frog(20, 9, true)] },
      { ms: 400, look: "right", mouth: "open", props: [frog(18, 13)] },
      ...walk(0, 3, 1).map((f): Frame => ({ ...f, props: [frog(18, 13)] })),
      { ms: 220, x: 3, look: "upright", mouth: "o", arm: "up1", props: [frog(16, 6, true)] },
      { ms: 220, x: 3, look: "up", mouth: "o", props: [frog(10, 2, true)] },
      { ms: 220, x: 3, look: "upleft", mouth: "o", props: [frog(4, 5, true)] },
      { ms: 500, x: 3, look: "left", mouth: "open", props: [frog(0, 13)] },
      ...walk(3, 0, 1).map((f): Frame => ({ ...f, props: [frog(0, 13)] })),
      { ms: 220, look: "left", armLeft: "up2", props: [frog(1, 9, true)] },
      { ms: 220, look: "upleft", mouth: "o", props: [frog(4, 4, true)] },
      { ms: 600, look: "up", mouth: "o", props: [frog(7, 5)] },
      { ms: 700, eyes: "happy", props: [frog(7, 5), at("heart", 15, 1)] },
      { ms: 600, y: 1, eyes: "happy", props: [frog(7, 6), at("heart", 15, 1)] },
      { ms: 600, eyes: "happy", props: [frog(7, 5)] },
      { ms: 220, look: "upright", props: [frog(13, 3, true)] },
      { ms: 220, look: "right", props: [frog(18, 8, true)] },
      { ms: 300, look: "right", props: [frog(19, 13)] },
      { ms: 220, look: "right", arm: "up1", props: [frog(22, 9, true)] },
      ...wave(2).map((f): Frame => ({ ...f, look: "right" })),
      { ms: 400, eyes: "happy" },
    ],
  },
  {
    // about: Idle, by day. A bunny hops in with a ball. Pip and the bunny pass it back and forth until Pip misses and it flies off. The bunny leaps over Pip to fetch it, comes back with it, and both cheer.
    id: "bunny-ball",
    ...PLAY,
    sets: ["playing", "bunny"],
    frames: () => [
      { ms: 300, x: -1, look: "right", mouth: "o", props: [bunny(24, 10), ball(22, 13)] },
      { ms: 220, x: -2, look: "right", mouth: "o", props: [bunny(22, 8), ball(20, 11)] },
      { ms: 220, x: -3, look: "right", mouth: "open", props: [bunny(20, 10), ball(18, 13)] },
      { ms: 220, x: -3, look: "right", props: [bunny(19, 8), ball(17, 11)] },
      { ms: 400, x: -3, eyes: "happy", props: [bunny(19, 10), ball(17, 13)] },
      ...rally(),
      ...rally(),
      // The miss: the ball goes over Pip and away.
      { ms: 180, x: -3, look: "upright", props: [bunny(19, 9), ball(15, 7)] },
      { ms: 180, x: -3, look: "up", arm: "up2", armLeft: "up2", mouth: "o", props: [bunny(19, 10), ball(10, 2)] },
      { ms: 180, x: -3, look: "upleft", mouth: "o", props: [bunny(19, 10), ball(4, 0)] },
      { ms: 500, x: -3, look: "left", mouth: "o", props: [bunny(19, 10)] },
      { ms: 220, x: -3, look: "right", mouth: "flat", props: [bunny(17, 8)] },
      { ms: 220, x: -3, look: "upright", mouth: "o", props: [bunny(12, 2)] },
      { ms: 220, x: -3, look: "up", mouth: "o", props: [bunny(5, 1)] },
      { ms: 220, x: -3, look: "upleft", mouth: "o", props: [bunny(-2, 4)] },
      { ms: 600, x: -3, look: "left", mouth: "o" },
      { ms: 220, x: -3, look: "upleft", mouth: "open", props: [bunny(-2, 4), ball(-1, 2)] },
      { ms: 220, x: -3, look: "up", mouth: "open", props: [bunny(5, 1), ball(6, -1)] },
      { ms: 220, x: -3, look: "upright", mouth: "open", props: [bunny(12, 2), ball(13, 0)] },
      { ms: 220, x: -3, look: "right", eyes: "happy", props: [bunny(17, 8), ball(16, 6)] },
      { ms: 400, x: -3, eyes: "happy", props: [bunny(19, 10), ball(17, 13)] },
      ...cheer(3).map((f, i): Frame => ({ ...f, x: -3, props: [bunny(19, i % 2 === 0 ? 8 : 10), ball(17, i % 2 === 0 ? 13 : 11)] })),
      { ms: 600, x: -3, eyes: "happy", props: [bunny(19, 10), ball(17, 13), at("heart", 11, 4)] },
      { ms: 220, x: -3, look: "right", arm: "up1", props: [bunny(21, 8), ball(19, 11)] },
      { ms: 220, x: -3, look: "right", arm: "up2", props: [bunny(24, 10), ball(22, 13)] },
      ...wave(1).map((f): Frame => ({ ...f, x: -2, look: "right" })),
      { ms: 400, x: -1, eyes: "happy" },
    ],
  },
  {
    // about: Idle, by day. A butterfly and a ladybird fly in across the clock and loop over the stage. Pip runs after them one way and back the other, then holds still: the butterfly lands on Pip's head and the ladybird beside it. A heart, and they fly off over the clock while Pip waves.
    id: "bug-parade",
    ...PLAY,
    sets: ["playing", "bugs"],
    frames: () => [
      { ms: 300, look: "right", mouth: "o", props: bugs(60, 6, 66, 9, 0) },
      { ms: 250, look: "right", mouth: "o", props: bugs(52, 3, 58, 6, 1) },
      { ms: 250, look: "upright", mouth: "o", props: bugs(44, 7, 50, 10, 0) },
      { ms: 250, look: "upright", mouth: "open", props: bugs(36, 2, 42, 5, 1) },
      { ms: 250, look: "upright", mouth: "open", props: bugs(28, 6, 34, 8, 0) },
      { ms: 250, x: 2, y: 1, look: "upright", arm: "up2", props: bugs(21, 3, 27, 5, 1) },
      { ms: 220, x: 4, look: "up", arm: "up2", props: bugs(15, 1, 21, 4, 0) },
      { ms: 220, x: 6, y: 1, look: "up", arm: "up2", armLeft: "up2", props: bugs(9, 3, 16, 2, 1) },
      { ms: 220, x: 6, look: "upleft", mouth: "o", props: bugs(3, 1, 10, 4, 0) },
      { ms: 300, x: 6, look: "left", mouth: "o", props: bugs(0, 4, 5, 2, 1) },
      { ms: 220, x: 4, y: 1, look: "left", armLeft: "up2", props: bugs(2, 2, 3, 6, 0) },
      { ms: 220, x: 2, look: "upleft", armLeft: "up2", props: bugs(5, 4, 1, 3, 1) },
      { ms: 220, x: 0, y: 1, look: "up", props: bugs(9, 2, 4, 5, 0) },
      { ms: 400, look: "up", mouth: "o", props: bugs(9, 4, 9, 1, 1) },
      { ms: 600, eyes: "closed", mouth: "o", props: bugs(8, 6, 15, 6, 0) },
      { ms: 700, eyes: "happy", props: [...bugs(8, 6, 15, 6, 0), at("heart", 16, 0)] },
      { ms: 500, y: 1, eyes: "happy", props: [...bugs(8, 7, 15, 7, 0), at("heart", 16, 0)] },
      { ms: 500, eyes: "happy", props: bugs(8, 6, 15, 6, 0) },
      { ms: 250, look: "upright", props: bugs(14, 3, 20, 4, 1) },
      { ms: 250, look: "right", arm: "up1", props: bugs(26, 5, 32, 2, 0) },
      { ms: 250, look: "right", arm: "up2", props: bugs(40, 2, 46, 5, 1) },
      { ms: 250, look: "right", arm: "up1", props: bugs(54, 4, 60, 1, 0) },
      { ms: 250, look: "right", arm: "up2", props: bugs(68, 1, 74, 3, 1) },
      { ms: 400, eyes: "happy" },
    ],
  },

  // ---- A gift during play: shared with whoever is on stage ----
  // about: Start pressed during the picnic. The gift falls, Pip catches it, and Pip and both friends hop on the blanket until it turns into a heart.
  { id: "play-gift-picnic", on: "button:start", if: ["picnic"], unless: ["missed"], bare: true, frames: () => giftWith(picnicCompany) },
  // about: Start pressed while the frog is about. The gift falls, Pip catches it, and the frog leaps along with every hop.
  { id: "play-gift-frog", on: "button:start", if: ["frog"], unless: ["missed"], frames: () => giftWith(frogCompany) },
  // about: Start pressed during the ball game. The gift falls, Pip catches it, and the bunny and the ball bounce along.
  { id: "play-gift-bunny", on: "button:start", if: ["bunny"], unless: ["missed"], frames: () => giftWith(bunnyCompany) },
  // about: Start pressed while the bugs are about. The gift falls, Pip catches it, and the butterfly and the ladybird flutter around the celebration.
  { id: "play-gift-bugs", on: "button:start", if: ["bugs"], unless: ["missed"], frames: () => giftWith(bugCompany) },
];
