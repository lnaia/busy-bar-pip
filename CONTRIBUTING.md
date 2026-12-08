# Contributing to Pip

Pip is a clock for the BUSY Bar with a character living next to the time. What Pip does is data: a contribution is usually a new scenario, and needs no change to the engine. The [manual](https://lnaia.github.io/busy-bar-pip/manual.html) shows every scenario that exists, recorded.

## Before anything else

Every contribution is accepted under two documents. Read them first:

- [Pip's code of ethics](./CODE_OF_ETHICS.md): who Pip is, and what Pip is never used for. Not negotiable.
- [The licences](./PIP_CHARACTER_LICENSE.md): the code is MIT, Pip the character has its own terms.

By opening a pull request you agree to both, and the pull request template asks you to say so.

## What makes a scenario

- **A scenario is a small story**, a few seconds to half a minute, with something happening in it: a visitor, a thing to do, a surprise, an ending. Pip is rarely alone in one.
- **An action is not a scenario.** A wave, a hop, a blink, a walk are actions (`src/actions.ts`): building blocks to use inside scenarios. A pull request that adds only an action as a scenario will be asked for a story.
- **It leaves the viewer a little better off.** Pip can fail, be puzzled or be sad for a moment, and the scenario ends kindly.
- **It fits the code of ethics**, and a parent would be content to see it next to a child.

## The rules of the display

1. **The time stays readable.** The clock is always on screen. A scenario may draw over it only briefly and for a reason, as the birth does. There is one exception, and it is not a precedent: for the two minutes around midnight on New Year's Eve the clock is dark, and it comes back at 00:01.
2. **A pixel of black around the clock, always.** In a `wide` or `corner` scenario the clock is small in the top-right corner: nothing goes into x 50 and up, y 0 to 9. Plants under it stand one pixel lower.
3. **No sound.** The app plays none.
4. **Stay on the stage when you can.** The left 24x16 pixels are cheap to draw. Anything right of x 24 costs a second, larger picture on every frame it changes: use it for moments that need it.
5. **No frame under 100 ms**: the engine holds a shorter one for 100 ms. Most frames here are 150 ms or longer. A BUSY Bar draws each frame with one request.
6. **Memory is small.** The whole app has 384 KiB. Build repeated frames with `repeat()`, `place()` and the actions rather than writing them out, and add a sprite only when no existing one will do.
7. **At most 31 colours** in the palette, shared by every sprite.
8. **Buttons:** Start is a gift, the wheel's button is a hello, Back leaves the app. Do not change what they mean.

## How to add a scenario

The README has the full format: [Add a scenario](./README.md#add-a-scenario). In short:

1. Add your sprites, if any, to `src/sprites.ts`.
2. Add the scenario to the file in `src/scenarios/` whose group fits: an `id`, what starts it (`on`), the flags that limit it (`if`, `unless`), and its `frames`. Above the `id`, write a `// about:` comment: one line saying what happens. The manual shows it.
3. Look at it: `python3 tools/preview.py your-scenario` writes one picture with every frame. Or watch it loop on BUSY Bar Emulator:

   ```sh
   busy-emulator settings set preview=your-scenario --restart
   busy-emulator settings set preview= --restart
   ```

4. Run `busy-emulator typecheck`, `python3 tools/check.py` and `busy-emulator build`, and read `busy-emulator logs` for the heap peak and for errors.
5. Regenerate the manual so your scenario is in it: see [`tools/README.md`](./tools/README.md).

## Checklist for a pull request

- [ ] It is a scenario with a story, not a lone action.
- [ ] It respects the code of ethics.
- [ ] The time stays readable, and nothing touches the black around the corner clock.
- [ ] It plays no sound and keeps the buttons' meaning.
- [ ] It was watched on BUSY Bar Emulator (or a BUSY Bar), start to end, with no error in the log.
- [ ] `busy-emulator typecheck`, `python3 tools/check.py` and `busy-emulator build` pass.
- [ ] The heap peak in the log leaves room: say what it was.
- [ ] The manual was regenerated, or you ask the maintainer to do it.
- [ ] If AI wrote part of it, the pull request says which part.

## Working with an AI agent

AI-written scenarios are welcome under the same rules. [AGENTS.md](./AGENTS.md) holds the recipe an agent should follow, and the [reference](./docs/reference.md) lists every name it can use. Ask the agent to look at the picture from `tools/preview.py` before it says it is done.

## Dependencies

The project builds with the official BUSY Bar template's packages, at the versions BUSY Bar Emulator ships. They are not bumped for their own sake. The repository has no `.npmrc`: the BUSY app catalog does not accept one. Keep npm settings of your own in a local `.npmrc`, which `.gitignore` leaves out.

## Changes to the engine

Open an issue first. The engine (`src/engine.ts`, `src/main.ts`) is kept small, and most ideas turn out to need only data.
