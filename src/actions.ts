// Actions: the small things Pip does, as frames. An action is not a scenario: a scenario (scenarios.ts) is a
// longer piece with something happening in it, built out of these and of frames of its own.

import type { Frame } from "./engine";

/** The same frames `times` times over. */
export function repeat(times: number, frames: Frame[]): Frame[] {
  const out: Frame[] = [];
  for (let i = 0; i < times; i++) for (const f of frames) out.push(f);
  return out;
}

/**
 * Frames played somewhere else, or with company: `base`'s x and y are added to each frame's, its props are put
 * behind each frame's own, and its other fields apply where a frame does not set them.
 */
export function place(base: Partial<Frame>, frames: Frame[]): Frame[] {
  return frames.map((f) => ({
    ...base,
    ...f,
    x: (base.x ?? 0) + (f.x ?? 0),
    y: (base.y ?? 0) + (f.y ?? 0),
    props: [...(base.props ?? []), ...(f.props ?? [])],
  }));
}

/** One slow breath. */
export const breathe = (): Frame[] => [{ ms: 900 }, { ms: 600, y: 1 }, { ms: 900 }];

export const blink = (): Frame[] => [{ ms: 150, eyes: "closed" }];

/** A look to the left and to the right. */
export const glance = (): Frame[] => [
  { ms: 500, look: "left", mouth: "o" },
  { ms: 500, look: "right", mouth: "o" },
];

/** The eyes roll all the way around, twice. */
export const lookAround = (): Frame[] =>
  repeat(2, [
    { ms: 150, look: "upleft", mouth: "o" },
    { ms: 150, look: "upright", mouth: "o" },
    { ms: 150, look: "right", mouth: "o" },
    { ms: 150, look: "left", mouth: "o" },
  ]);

/** A wave with the right arm. */
export const wave = (times = 4): Frame[] =>
  repeat(times, [
    { ms: 220, arm: "up1" },
    { ms: 220, arm: "up2" },
  ]);

/** Hops on the spot, arms up at the top. */
export const hop = (times = 2): Frame[] =>
  repeat(times, [
    { ms: 200, y: 1 },
    { ms: 140, y: -2, look: "up" },
    { ms: 180, y: -4, look: "up", arm: "up1", armLeft: "up1", mouth: "open" },
    { ms: 140, y: -2, eyes: "happy" },
  ]);

/** Both arms shake in the air. */
export const cheer = (times = 4): Frame[] =>
  repeat(times, [
    { ms: 160, eyes: "happy", mouth: "open", arm: "up1", armLeft: "up1" },
    { ms: 160, eyes: "happy", mouth: "open", arm: "up2", armLeft: "up2" },
  ]);

/** Chewing. */
export const munch = (times = 3): Frame[] =>
  repeat(times, [
    { ms: 180, eyes: "happy", mouth: "open" },
    { ms: 180, eyes: "happy", mouth: "flat" },
  ]);

/** Steps from offset `from` to offset `to`, looking where Pip goes. The first frame is one step in. */
export function walk(from: number, to: number, step = 2): Frame[] {
  const out: Frame[] = [];
  const right = to > from;
  let x = from;
  while (x !== to) {
    x = right ? Math.min(to, x + step) : Math.max(to, x - step);
    out.push({ ms: 180, x, y: out.length % 2 === 0 ? 1 : 0, look: right ? "right" : "left" });
  }
  return out;
}
