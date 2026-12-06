# Pip

A clock for the BUSY Bar with a small character, Pip, who lives next to the time.

Pip is always doing something: a picnic on a blanket with two friends, a ball game with a bunny, chasing a frog, running after a butterfly and a ladybird, juggling, playing peekaboo, digging up a root, trying to eat the clock, pushing a little clock of its own around. These daytime scenarios play in a shuffled order, each once before any repeats. A few things get a reaction:

| When | What Pip does |
| --- | --- |
| The first time the app runs, by day | A bird crashes into the clock, breaks a piece off and leaves an egg. Pip hatches, picks up the pieces, mends the clock and celebrates |
| Every hour, on the hour | Cheers, and the clock turns Pip's blue |
| Mornings, once an hour | Visits its garden: plants it, waters it, watches it grow, smells the flowers, mourns them when they fade. During a visit the garden covers the whole display and the clock moves, small, to the top-right corner. The garden takes three days to grow, blooms for three and decays for three, then starts over |
| 17:00 | Throws a party: a speaker, the friends Pip invited, and a clock that changes colour on the beat |
| 22:00 to 07:00 | Sleeps, and the clock dims. On Friday and Saturday nights Pip camps by a fire instead |
| 07:00 | Wakes up, yawns, stretches and waves |
| 31 December, 23:59 to 00:01 | New Year's Eve, whatever the settings. The clock goes dark, three friends come for food and juice, the last ten seconds are counted down, fireworks fill the display from 00:00, and at 00:01 the clock fades back in. The only time the clock is not shown |
| 1 to 25 December, unless the Holiday season setting is off | Pip wears something different each day and the stage is decorated. On the 25th at midnight Pip sneaks off, reindeer pass, and Pip is Santa: cookies and milk until 07:00, then gifts for friends all day |
| Start button | A gift falls from the sky: a box, an apple or a shower of stars. At night it may or may not wake Pip. During a garden visit it is a watering can, and a growing garden grows a day faster, once a day |
| Wheel button | Pip waves back |
| Back button | Leaves the app |

The time is always on screen, in 24-hour form, from the BUSY Bar's own clock. The app makes no sound.

Between two scenarios nothing jumps: what is left on the stage slides off, Pip walks to where the next scenario starts, the clock's colour blends from one to the other, and the garden sinks into the floor or rises out of it. Where the clock changes size, it dims to black and brightens again. The pause between two daytime scenarios is one of three: a breath, a glance around, or a stretch.

## Settings

| Setting | Meaning | Default |
| --- | --- | --- |
| Holiday season | On: from 1 to 25 December Pip wears a different costume each day and is Santa on the 25th. Off: nothing festive | On |
| Companion address | Where the optional companion program listens, as `address:port` | empty |
| Preview scenario | A scenario's id: that scenario loops alone. For scenario authors | empty |

## Add a scenario

Everything Pip does is data in [`src/scenarios/`](./src/scenarios), one file per group of scenarios. A scenario is a list of frames and the thing that starts it. Adding one needs no change to the engine. The line above the `id` is its description for the manual:

```ts
{
  // about: Idle. Pip leans to the left, looks, blinks and smiles.
  id: "peek-left",
  on: "idle",              // what starts it
  unless: ["night"],       // flags that must be clear (`if`: flags that must be set)
  weight: 2,               // how often it is picked among the scenarios that fit
  frames: [
    { ms: 400 },
    { ms: 800, x: -2, look: "left", mouth: "o" },
    { ms: 150, x: -2, eyes: "closed" },
    { ms: 400, eyes: "happy" },
  ],
},
```

`on` is one of:

| `on` | Starts when |
| --- | --- |
| `idle` | Nothing else plays. One is drawn at random, by `weight` |
| `rest` | Between two idle scenarios: a short pause |
| `launch` | The app starts |
| `hour` | The minute becomes :00 |
| `hourly` | Once an hour, at a minute drawn at random from :05 to :55 |
| `time:HH:MM` | That minute begins, for example `time:07:00`. It replaces `hour` for that minute |
| `button:start`, `button:ok` | A short press. With several scenarios for one button, one is drawn by `weight` |
| `wheel` | The wheel turns |
| `cue` | Only when the companion names it |

A frame has:

| Field | Meaning | Default |
| --- | --- | --- |
| `ms` | How long it stays, in milliseconds | required |
| `eyes` | `open`, `closed`, `happy`, `sleepy` or `wink` | `open` |
| `mouth` | `smile`, `flat`, `o`, `open`, `frown` or `yawn` | `smile` |
| `look` | Where the pupils point: `forward`, `left`, `right`, `up`, `upleft` or `upright` | `forward` |
| `arm` | The right arm (next to the clock): `down`, `up1` or `up2` | `down` |
| `armLeft` | The left arm, same values | `down` |
| `x`, `y` | Pip's offset from home, in pixels. Negative `y` is up | 0 |
| `props` | Sprites, by their top-left corner in display pixels: `{ sprite, x, y }`. From x 24 on a prop is over the clock | none |
| `clock` | The clock's colour, `#RRGGBBAA` | the scenario's `clock`, then white |
| `hidden` | Pip is not drawn | `false` |
| `wear` | What Pip wears in this frame, a name from `WEAR`, in place of the season's costume; `none` for nothing | the season's |

The stage is the left 24x16 pixels of the display. Pip is 9x8 and stands at x 5, y 8. A prop can fall in from `y: -3`. Pip and props may also go right, over the clock: that part is a second, larger picture, so keep it for moments that need it.

The small things Pip does are actions, in [`src/actions.ts`](./src/actions.ts): `breathe()`, `blink()`, `glance()`, `lookAround()`, `wave()`, `hop()`, `cheer()`, `munch()` and `walk(from, to)`. Each returns frames to spread into a scenario, and `place({ x, props }, frames)` plays them somewhere else or with company:

```ts
frames: [...walk(0, 6), ...place({ x: 6, props: [{ sprite: "star", x: 20, y: 2 }] }, hop(2)), ...walk(6, 0)],
```

Flags are time windows, declared in [`src/flags.ts`](./src/flags.ts). A window may be limited to the weekdays it starts on. The companion can set `party` and `camping` as well:

```ts
export const FLAGS = {
  night: { from: "22:00", to: "07:00" },
  camping: { from: "22:00", to: "07:00", days: [5, 6] }, // Friday and Saturday nights
};
```

Eyes, mouths, arms, props and the palette are in [`src/sprites.ts`](./src/sprites.ts). A sprite added there can be used by name.

A scenario may also have:

| Field | Meaning |
| --- | --- |
| `sets` | Flags that are set while it plays, so that a button during it can start something else: the garden visits set `gardening` |
| `effect` | What it changes when it ends: `garden:plant` or `garden:grow` |
| `bare` | The garden and the season's decoration are not drawn behind it |
| `corner` | Only the small clock in the corner, as in `wide` |
| `wide` | The garden covers the whole display while it plays, and the clock is small in the top-right corner. Keep everything out of x 50 and up, y 0 to 9 |

The app sets a few flags itself: `odd-hour` or `even-hour`, and the garden's: `garden-new`, `garden-growing`, `garden-bloom`, `garden-decay` and `garden-boost`. The app saves three things: the order of the last round of daytime idle scenarios, so the next launch starts with another one (written at most once an hour), the garden's day ([`src/garden.ts`](./src/garden.ts)) and the day Pip last put on a holiday costume ([`src/season.ts`](./src/season.ts)).

To watch one scenario on its own, put its id in the app's "Preview scenario" setting. It loops alone until the setting is emptied:

```sh
busy-emulator settings set preview=peek-left --restart
busy-emulator settings set preview=garden-tend-bloom:4 --restart   # with the garden on day 4 of 0 to 8, or :new
busy-emulator settings set preview=santa-gifts@12-25 --restart        # as if it were 25 December
busy-emulator settings set preview= --restart
```

An event's scenario interrupts an idle one. If another event's scenario is playing, the new one waits its turn; up to three wait.

## The companion (optional)

A small program on your computer that knows things the BUSY Bar app cannot: whether anybody is at the computer, whether a BUSY session just ended, whether somebody called a party. It tells Pip which of its own scenarios and flags apply. It never sends a scenario: every scenario is in the app, and without the companion Pip behaves as described above.

```sh
node companion/server.mjs            # Node 20 or later, no dependencies, port 8642
```

Then set the app's "Companion address" to `<your computer's address>:8642`. The app asks it every 15 seconds, over plain HTTP on your own network, and sends nothing but the id of the scenario it is playing.

| The companion notices | Pip |
| --- | --- |
| You are away from the computer for two minutes | Looks for you, calls out, knocks on the glass |
| You come back | Spots you, jumps and waves with both arms |
| A BUSY session ended | Cheers the next time the app is open |
| Friday 17:00, or `curl "localhost:8642/party?minutes=5"` | Keeps the party going |
| `curl "localhost:8642/camping?mode=on"` | Camps by a fire on any night |
| `curl "localhost:8642/play?id=yay"` | Plays that scenario |

Options: `--port`, `--bar <the BUSY Bar's address>` (to see BUSY sessions; the default is BUSY Bar Emulator's), `--away <seconds>`, `--camping auto|on|off`. `GET /state` shows what it knows.

## How it draws

The screen has three elements: the stage, a 24x16 bitmap; the clock, a text element the firmware renders; and a 48x16 bitmap over the clock, empty unless a frame puts something there. A request goes to the BUSY Bar only when one of them changes, one request at a time. The clock is sent once a minute.

| File | Holds |
| --- | --- |
| `src/scenarios/` | The scenarios, one file per group, with `index.ts` putting them together |
| `src/flags.ts` | The flags a scenario can depend on |
| `tools/` | The checker, the frame-by-frame preview, the recorder and the page generator |
| `src/actions.ts` | The actions scenarios are built from |
| `src/garden.ts` | The garden: its nine-day cycle and the saved day |
| `src/season.ts` | The holiday season: each day's costume and decoration, and the day Pip last dressed up |
| `src/sprites.ts` | The pixel art, the faces and the palette |
| `src/engine.ts` | The types, the choice of the next scenario, and the frame composer |
| `src/main.ts` | Timers, input, drawing and the companion link |
| `companion/server.mjs` | The optional companion program |

## Build and run

The project was made with [BUSY Bar Emulator](https://github.com/busy-app/busybar-emulator) and the official app template.

With the emulator, in this folder:

```sh
busy-emulator dev --once           # build, install and start
busy-emulator press start          # a gift
busy-emulator time set 16:59:55    # five seconds before the party
busy-emulator time set 22:00:00    # night
busy-emulator time reset
busy-emulator allow-local 8642     # let the emulated bar reach the companion on this computer
```

With a BUSY Bar on USB (Node.js 24):

```sh
npm install
npm run build
npm run app:install
npm run app:run
```

The build writes `dist/io.github.lnaia.pip.tgz`.

## Working with an AI agent

The repository is set up so that an AI coding agent can add a scenario and check its own work:

- **One recipe.** [AGENTS.md](./AGENTS.md) opens with the steps, a complete example, the display rules and the mistakes made before. `CLAUDE.md` imports it, so agents that read either file get the same text.
- **Names are types.** Sprites, faces, costumes, triggers, flags and effects are checked by `busy-emulator typecheck`. A misspelled name fails, and the error lists the valid ones.
- **A generated reference.** [docs/reference.md](./docs/reference.md) lists every sprite with its size, every face, action, trigger, flag and effect, and every scenario. It is rebuilt from the source.
- **A checker.** `python3 tools/check.py` reports a missing description or recording, a duplicate id, a frame under 100 ms, and anything placed in the corner clock's area. CI runs it. It reads literal frames only; frames built by helper functions are for the preview.
- **A picture of every frame.** `python3 tools/preview.py <id>` plays one scenario on the emulator and writes `media/preview-<id>.png`, one tile per frame, so an agent can look at what it made.
- **For agents arriving at the site:** [`llms.txt`](./docs/llms.txt).

## Contributing, and who Pip is

New scenarios are welcome: [CONTRIBUTING.md](./CONTRIBUTING.md) says what makes one and how to check it. Every contribution is accepted under [Pip's code of ethics](./CODE_OF_ETHICS.md): Pip is cheerful and kind, and is never used for violent, sexual, hateful or deceptive content.

Pip's story is at <https://lnaia.github.io/busy-bar-pip/>, and the manual, with a recording of every scenario, at <https://lnaia.github.io/busy-bar-pip/manual.html>. It is built from this repository by the scripts in [`tools/`](./tools).

## Licence

The code is under the MIT licence: [LICENSE](./LICENSE). Pip the character (its name, look, friends, world and stories) is under the [Pip character licence](./PIP_CHARACTER_LICENSE.md): free to use and adapt, on condition that the code of ethics is respected.

## Tested on

BUSY Bar Emulator 0.1.0-beta.8, firmware 1.5.1. Not yet run on a physical BUSY Bar.
