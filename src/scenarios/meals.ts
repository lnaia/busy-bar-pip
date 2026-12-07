// Meals and treats: lunch, an afternoon snack, dinner and ice cream, each with somebody to share it with.
// Each starts at a minute drawn at random in a quarter of an hour, and each meal has several guests: one is drawn a day.

import type { Frame, Prop, Scenario } from "../engine";
import type { SpriteName } from "../sprites";
import { place, repeat, walk } from "../actions";
import { CAMP, at, DAY } from "./shared";

/** Who comes to eat, and where they stand: by the right of the table, on the floor. */
type Guest = { sprite: SpriteName; x: number; y: number };
/** What is served, and where it sits on the table. */
type Food = { sprite: SpriteName; x: number; y: number };

/**
 * A meal at the small table: Pip steps aside, the table drops in, the guest hops in from the right, the food
 * lands, they eat, something happens that only this meal has (`twist`), a heart, and the guest leaves.
 * `twist` gets the guest (moved by dx, dy) and the food on the table. `extra` stands on the table all along.
 */
function meal(guest: Guest, food: Food, twist: (g: (dx?: number, dy?: number) => Prop, f: Prop) => Frame[], extra: Prop[] = []): Frame[] {
  const g = (dx = 0, dy = 0): Prop => at(guest.sprite, guest.x + dx, guest.y + dy);
  const f = at(food.sprite, food.x, food.y);
  return [
    ...walk(0, -4),
    { ms: 220, x: -4, look: "up", mouth: "o", props: [at("side-table", 11, 5)] },
    { ms: 220, x: -4, look: "right", props: [at("side-table", 11, 10)] },
    ...place({ x: -4, props: [at("side-table", 11, 13), ...extra] }, [
      { ms: 300, look: "right", mouth: "o" },
      { ms: 220, look: "right", arm: "up1", props: [g(6, 0)] },
      { ms: 220, look: "right", arm: "up2", props: [g(3, -2)] },
      { ms: 350, eyes: "happy", props: [g()] },
      { ms: 220, look: "up", mouth: "o", props: [g(), at(food.sprite, food.x, food.y - 8)] },
      { ms: 220, look: "right", mouth: "open", props: [g(), at(food.sprite, food.x, food.y - 3)] },
      { ms: 400, eyes: "happy", props: [g(), f, at("spark", food.x - 1, food.y - 2), at("spark", food.x + 5, food.y - 1)] },
      ...repeat(3, [
        { ms: 200, eyes: "happy", mouth: "open", arm: "up1", props: [g(0, -1), f] },
        { ms: 200, eyes: "happy", mouth: "flat", props: [g(), f] },
      ]),
      ...twist(g, f),
      { ms: 700, eyes: "happy", props: [g(0, -1), at("heart", 12, 5)] },
      { ms: 250, look: "right", arm: "up1", props: [g(3, -2)] },
      { ms: 250, look: "right", arm: "up2", props: [g(6, 0)] },
      { ms: 500, eyes: "happy", arm: "up1" },
    ]),
  ];
}

/** When the meals run. The whole floor is theirs. */
const MEAL: Pick<Scenario, "unless" | "bare"> = { unless: DAY, bare: true };

export const MEAL_SCENARIOS: Scenario[] = [
  // group: Meals and treats :: Lunch, a snack, dinner and ice cream. Each starts at a minute drawn at random in a quarter of an hour, so never at quite the same time. Lunch and the snack have several guests, and one is drawn a day.
  {
    // about: Lunch, at a minute between 12:30 and 12:44. A small table drops in and a green friend hops in. A bowl of soup lands. It is hot: steam rises and they both blow on it. Then they eat, a heart rises and the friend leaves.
    id: "lunch-soup",
    on: "around:12:30",
    ...MEAL,
    frames: () =>
      meal({ sprite: "friend-green", x: 19, y: 12 }, { sprite: "bowl", x: 12, y: 11 }, (g, f) => repeat(2, [
        { ms: 300, look: "right", mouth: "o", props: [g(), f, at("steam", 13, 7)] },
        { ms: 300, look: "right", mouth: "open", props: [g(0, -1), f, at("steam", 15, 6)] },
      ])),
  },
  {
    // about: Lunch, at a minute between 12:30 and 12:44. A frog hops in and a sandwich lands on the table. They eat, then the frog leaps onto the table, takes the sandwich and holds it up. Pip laughs. A heart rises and the frog leaves.
    id: "lunch-sandwich",
    on: "around:12:30",
    ...MEAL,
    frames: () =>
      meal({ sprite: "frog", x: 19, y: 13 }, { sprite: "sandwich", x: 12, y: 10 }, (g) => [
        { ms: 300, look: "right", mouth: "o", props: [at("frog-leap", 13, 8)] },
        { ms: 300, look: "right", mouth: "open", props: [g(), at("sandwich", 19, 9)] },
        { ms: 450, eyes: "happy", mouth: "open", props: [g(0, -1), at("sandwich", 19, 8)] },
      ]),
  },
  {
    // about: Lunch, at a minute between 12:30 and 12:44. The bunny hops in and a pizza lands on the table. They eat, then the pizza becomes a slice each, lifted in a toast. A heart rises and the bunny leaves.
    id: "lunch-pizza",
    on: "around:12:30",
    ...MEAL,
    frames: () =>
      meal({ sprite: "bunny", x: 19, y: 10 }, { sprite: "pizza", x: 13, y: 10 }, (g) => [
        { ms: 300, look: "right", arm: "up1", props: [g(), at("pizza", 11, 9), at("pizza", 15, 9)] },
        { ms: 450, eyes: "happy", mouth: "open", arm: "up2", props: [g(0, -2), at("pizza", 11, 7), at("pizza", 15, 6)] },
        { ms: 300, eyes: "happy", mouth: "flat", arm: "up1", props: [g(), at("pizza", 11, 9), at("pizza", 15, 9)] },
      ]),
  },
  {
    // about: A snack, at a minute between 15:30 and 15:44. A mouse scurries in and cookies land on the table. They eat, then the mouse lifts a crumb to take home. A heart rises and the mouse leaves.
    id: "snack-cookies",
    on: "around:15:30",
    ...MEAL,
    frames: () =>
      meal({ sprite: "mouse", x: 19, y: 13 }, { sprite: "cookies", x: 12, y: 11 }, (g, f) => [
        { ms: 300, look: "right", props: [g(-1, 0), f] },
        { ms: 300, look: "right", mouth: "o", props: [g(), f, at("crumb", 20, 11)] },
        { ms: 450, eyes: "happy", props: [g(0, -1), f, at("crumb", 20, 9)] },
      ]),
  },
  {
    // about: A snack, at a minute between 15:30 and 15:44. A ladybird walks in and an apple lands on the table. They eat, then the ladybird flies up and sits on the apple. A heart rises and the ladybird leaves.
    id: "snack-apple",
    on: "around:15:30",
    ...MEAL,
    frames: () =>
      meal({ sprite: "ladybird", x: 20, y: 14 }, { sprite: "apple", x: 13, y: 10 }, (_g, f) => [
        { ms: 300, look: "right", mouth: "o", props: [f, at("ladybird", 17, 10)] },
        { ms: 300, look: "right", eyes: "happy", props: [f, at("ladybird", 13, 8)] },
        { ms: 450, eyes: "happy", mouth: "open", props: [f, at("ladybird", 13, 8), at("spark", 17, 7)] },
      ]),
  },
  {
    // about: Dinner, at a minute between 19:30 and 19:44, by candlelight: the clock turns warm. A cat comes in and a plate of pasta lands on the table. They eat, then Pip gives the last meatball to the cat. A heart rises and the cat leaves.
    id: "dinner-with-cat",
    on: "around:19:30",
    ...MEAL,
    clock: CAMP,
    frames: () =>
      meal({ sprite: "cat", x: 18, y: 11 }, { sprite: "pasta", x: 11, y: 11 }, (g, f) => [
        { ms: 300, look: "right", arm: "up1", props: [g(), f, at("meatball", 13, 8)] },
        { ms: 300, look: "right", arm: "up2", props: [g(), f, at("meatball", 16, 7)] },
        { ms: 450, eyes: "happy", props: [g(0, -1), f, at("meatball", 19, 8)] },
      ], [at("candle", 16, 10)]),
  },
  {
    // about: Ice cream, at a minute between 14:15 and 14:29. A cart rolls in and Pip gets a cone with three scoops. The cart leaves, the top scoop wobbles and falls, and Pip is sad for a moment. A cat comes in and licks it up, Pip eats the rest, and a heart rises.
    id: "ice-cream-cart",
    on: "around:14:15",
    ...MEAL,
    frames: () => {
      const cart = (x: number): Prop => at("cart", x, 11);
      const cat = (x: number, dy = 0): Prop => at("cat", x, 11 + dy);
      const cone = at("cone", 10, 9);
      const one = [cone, at("scoop-h", 10, 7)];
      const two = [...one, at("scoop-n", 10, 5)];
      const fallen = at("scoop-s", 14, 14);
      return [
        ...walk(0, -5),
        ...place({ x: -5 }, [
          { ms: 250, look: "right", mouth: "o", props: [cart(24)] },
          { ms: 250, look: "right", props: [cart(20)] },
          { ms: 400, eyes: "happy", props: [cart(17)] },
          { ms: 300, look: "right", arm: "up1", props: [cart(17), cone] },
          { ms: 300, look: "right", arm: "up1", mouth: "open", props: [cart(17), ...one] },
          { ms: 300, look: "upright", arm: "up1", mouth: "open", props: [cart(17), ...two] },
          { ms: 500, look: "up", arm: "up1", mouth: "o", props: [cart(17), ...two, at("scoop-s", 10, 3)] },
          { ms: 250, eyes: "happy", arm: "up1", props: [cart(20), ...two, at("scoop-s", 10, 3)] },
          { ms: 250, eyes: "happy", arm: "up1", props: [cart(24), ...two, at("scoop-s", 10, 3)] },
          { ms: 250, look: "upright", arm: "up1", mouth: "o", props: [...two, at("scoop-s", 11, 3)] },
          { ms: 200, look: "right", arm: "up1", mouth: "o", props: [...two, at("scoop-s", 13, 8)] },
          { ms: 600, look: "right", arm: "up1", mouth: "frown", props: [...two, fallen] },
          { ms: 250, look: "right", arm: "up1", mouth: "frown", props: [...two, fallen, cat(24)] },
          { ms: 250, look: "right", arm: "up1", mouth: "o", props: [...two, fallen, cat(21, -2)] },
          { ms: 300, look: "right", arm: "up1", mouth: "o", props: [...two, fallen, cat(18)] },
          { ms: 350, look: "right", arm: "up1", props: [...two, cat(16)] },
          { ms: 400, eyes: "happy", arm: "up1", mouth: "open", props: [...two, cat(18, -1)] },
          { ms: 220, eyes: "happy", arm: "up1", mouth: "open", props: [...two, cat(18)] },
          { ms: 220, eyes: "happy", arm: "up1", mouth: "flat", props: [...one, cat(18, -1)] },
          { ms: 220, eyes: "happy", arm: "up1", mouth: "open", props: [...one, cat(18)] },
          { ms: 220, eyes: "happy", arm: "up1", mouth: "flat", props: [cone, cat(18, -1)] },
          { ms: 700, eyes: "happy", props: [cat(18), at("heart", 11, 3)] },
          { ms: 250, look: "right", arm: "up1", props: [cat(21, -2)] },
          { ms: 250, look: "right", arm: "up2", props: [cat(24)] },
          { ms: 500, eyes: "wink" },
        ]),
      ];
    },
  },
];
