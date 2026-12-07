# Pip reference

Every name a scenario can use. Generated from `src/` by `tools/make_docs.py`: do not edit by hand. The step-by-step recipe is in [AGENTS.md](../AGENTS.md).

## The display

- 72x16 pixels. x grows to the right, y grows down, 0,0 is the top-left pixel.
- The stage is x 0 to 23. The clock is centred at x 48 and covers about x 26 to 70.
- Pip is 9 wide and 8 high and stands at x 5, y 8 (its top-left corner). A frame's `x` and `y` are offsets from there. Arms add one pixel on each side, a costume up to 3 rows above.
- A prop's `x` and `y` are display pixels of its top-left corner. From x 24 on it is drawn over the clock.
- In a `wide` or `corner` scenario the clock is small in the top-right corner: nothing may enter x 50 and up, y 0 to 9. Pip's offset stays at 36 or less.

## Scenario fields

| Field | Meaning |
| --- | --- |
| `if` | Flags that must all be set, e.g. ["night"]. |
| `unless` | Flags that must all be clear. |
| `weight` | How often it is picked compared with the others that fit. Default 1. |
| `clock` | The clock's colour while it plays. |
| `sets` | Flags that are set while it plays, for what happens during it: a gift while "gardening". |
| `effect` | What it changes when it ends: "garden:plant" plants the garden, "garden:grow" ages it by a day, "holiday:dressed" notes that Pip has put on the day's holiday costume; "birth:born" notes that Pip has hatched, so the birth does not play again. |
| `bare` | The garden is not drawn behind it: the scenario needs the whole floor. |
| `wide` | The garden covers the whole display while it plays, and the clock is small, in the top-right corner with a pixel of black around it: keep everything out of x 50 and up, y 0 to 9. |
| `corner` | Only the clock in the corner, as in `wide`, for a scenario that uses the whole display. |
| `yields` | A "time:" scenario may cut this one short: for a scenario that fills its minute and hands over to the next. |
| `frames` | A function that returns the frames, in order: `() => [ ... ]`. Called each time the scenario is about to play, so only what plays is in memory. |
| `id` | A unique name, lower-case letters, digits and hyphens |
| `on` | The trigger, below |

## Frame fields

| Field | Meaning |
| --- | --- |
| `ms` | How long the frame stays, in milliseconds. |
| `eyes` | A name from EYES. Default "open". |
| `mouth` | A name from MOUTHS. Default "smile". |
| `look` | A name from LOOK: where the pupils point, for eyes that have pupils. Default "forward". |
| `arm` | A name from ARMS, for Pip's right arm (the one next to the clock). Default "down". |
| `armLeft` | The same for the left arm. Default "down". |
| `x` | Pip's offset from the home position, in pixels. Negative y is up. |
| `props` | Sprites from PROPS, placed by their top-left corner in display pixels. x 0 to 23 is the stage; from 24 on a prop is over the clock, which costs a second, larger picture: use it for a moment that needs it. |
| `clock` | The clock's colour for this frame, "#RRGGBBAA". Default: the scenario's, then white. |
| `hidden` | Pip is not drawn: before hatching, or off stage. |
| `wear` | A name from WEAR that Pip wears in this frame in place of the season's costume, or "none". |
| `sink` | How far what stands behind Pip (the garden, the season's decoration) is on its way out, in pixels: down into the floor, or up if it hangs high. Set by the transitions between scenarios. |
| `y` | Pip's vertical offset. Negative is up |

## Triggers (`on`)

| Trigger | Starts the scenario when |
| --- | --- |
| `idle` | whenever nothing else plays. The ones that fit take turns in a shuffled order |
| `rest` | the short pause between two idle scenarios |
| `launch` | the app started |
| `hour` | the minute became :00 |
| `hourly` | once an hour, at a minute drawn at random from :05 to :55 |
| `dress` | after any scenario ends, while Pip has not put on the day's holiday costume |
| `time:HH:MM` | that minute began |
| `around:HH:MM` | once a day, at a minute drawn at random in the quarter of an hour that starts then. With several, one is drawn by weight |
| `button:start, button:ok` | a short press. With several for one button, one is drawn by weight |
| `wheel` | the wheel turned |

## Flags (`if`, `unless`, `sets`)

| Flag | Set when |
| --- | --- |
| `night` | From 22:00 to 07:00 |
| `morning` | From 07:00 to 12:00 |
| `camping` | From 22:00 to 07:00, on the nights that start on weekdays [5, 6] (0 is Sunday) |
| `odd-hour` | The hour is odd. Set by the app |
| `even-hour` | The hour is even. Set by the app |
| `garden-new` | No garden is planted yet |
| `garden-growing` | Garden days 0 to 2 |
| `garden-bloom` | Garden days 3 to 5 |
| `garden-decay` | Garden days 6 to 8 |
| `garden-boost` | A gift can still speed today's growth |
| `gardening` | A garden visit is playing (set by those scenarios through `sets`) |
| `holiday` | 1 to 25 December with the Holiday season setting on |
| `advent` | 1 to 24 December in the season |
| `xmas` | 25 December in the season |
| `dress-up` | Pip has not yet put on today's holiday costume |
| `born` | Pip has hatched: the birth has played once on this BUSY Bar |
| `playing` | A play scenario with friends is running (set through `sets`) |
| `picnic` | The picnic is running |
| `frog` | The frog is on stage |
| `bunny` | The ball game is running |
| `bugs` | The butterfly and the ladybird are on stage |
| `new-year-eve` | 31 December |
| `new-year-day` | 1 January |
| `alone` | Nobody has pressed a button or turned the wheel for two hours. The app's start counts as a press |
| `missed` | Nobody pressed anything for six hours. It stays set until the welcome back has played |

## Effects (`effect`)

| Effect | When the scenario ends |
| --- | --- |
| `garden:plant` | The garden is planted today |
| `garden:grow` | A growing garden ages by a day, once a day |
| `holiday:dressed` | Pip has today's holiday costume on |
| `birth:born` | Pip has hatched, and the birth does not play again |

## Actions (`src/actions.ts`)

Each returns frames, to spread into a scenario's `frames`.

| Action | Does |
| --- | --- |
| `repeat(times: number, frames: Frame[])` | The same frames `times` times over. |
| `place(base: Partial<Frame>, frames: Frame[])` | Frames played somewhere else, or with company: `base`'s x and y are added to each frame's, its props are put behind each frame's own, and its other fields apply where a frame does not set them. |
| `breathe()` | One slow breath. |
| `glance()` | A look to the left and to the right. |
| `lookAround()` | The eyes roll all the way around, twice. |
| `wave(times = 4)` | A wave with the right arm. |
| `hop(times = 2)` | Hops on the spot, arms up at the top. |
| `cheer(times = 4)` | Both arms shake in the air. |
| `munch(times = 3)` | Chewing. |
| `walk(from: number, to: number, step = 2)` | Steps from offset `from` to offset `to`, looking where Pip goes. The first frame is one step in. |
| `blink()` | One blink. |

## Faces and arms

| Field | Names |
| --- | --- |
| `eyes` | `open`, `closed`, `happy`, `sleepy`, `wink` |
| `mouth` | `smile`, `flat`, `o`, `open`, `frown`, `yawn` |
| `look` | `forward`, `left`, `right`, `up`, `upleft`, `upright` (only eyes with pupils: `open`, `sleepy`, `wink`) |
| `arm`, `armLeft` | `down`, `up1`, `up2` |
| `wear` | `none`, `today` (the day's holiday costume), `santa-hat`, `elf-hat`, `antlers`, `red-nose`, `scarf`, `bell-collar`, `earmuffs`, `star-top`, `santa` |

## Colours

A sprite row is a string, one letter per pixel; `.` is empty.

| Letter | Colour | Used for |
| --- | --- | --- |
| `B` | `#8CCBF2` | Pip's body |
| `W` | `#FFFFFF` | eye whites |
| `P` | `#111111` | pupils and closed eyes |
| `D` | `#2E5F8A` | mouth |
| `R` | `#E5484D` | gift box, apple |
| `Y` | `#FFD966` | ribbon, stars, the bird's body |
| `H` | `#FF5A8A` | heart |
| `Z` | `#6FA8DC` | sleep "z", speaker cone |
| `G` | `#D99A1E` | the bird's wing, roots, the tent, firewood |
| `O` | `#FF7A3D` | the bird's beak, flames |
| `E` | `#222222` | the bird's eye |
| `S` | `#F3EAD8` | eggshell, the moon |
| `T` | `#C9B48A` | eggshell speck, dirt |
| `C` | `#5A4A30` | eggshell crack |
| `N` | `#7CE38B` | a green friend, stems and leaves |
| `K` | `#000000` | black: covers what is behind it, such as the clock |

## Sprites (`at(name, x, y)`)

| Sprite | Width | Height |
| --- | --- | --- |
| `gift` | 5 | 4 |
| `heart` | 5 | 4 |
| `star` | 3 | 3 |
| `spark` | 1 | 1 |
| `z` | 3 | 3 |
| `zz` | 4 | 4 |
| `apple` | 3 | 3 |
| `root` | 3 | 3 |
| `dirt` | 3 | 2 |
| `mini-clock` | 5 | 5 |
| `speaker` | 5 | 7 |
| `note` | 3 | 3 |
| `note-pink` | 3 | 3 |
| `guest` | 5 | 2 |
| `blanket-roll` | 3 | 2 |
| `blanket-half` | 12 | 1 |
| `blanket` | 24 | 1 |
| `basket` | 3 | 3 |
| `frog` | 5 | 3 |
| `frog-leap` | 5 | 3 |
| `bunny` | 5 | 6 |
| `ball` | 2 | 2 |
| `ladybird` | 3 | 2 |
| `table` | 13 | 4 |
| `juice` | 2 | 3 |
| `n0` | 3 | 5 |
| `n1` | 3 | 5 |
| `n2` | 3 | 5 |
| `n3` | 3 | 5 |
| `n4` | 3 | 5 |
| `n5` | 3 | 5 |
| `n6` | 3 | 5 |
| `n7` | 3 | 5 |
| `n8` | 3 | 5 |
| `n9` | 3 | 5 |
| `boom-y` | 5 | 5 |
| `boom-h` | 5 | 5 |
| `boom-n` | 5 | 5 |
| `bloom-y` | 7 | 7 |
| `bloom-h` | 7 | 7 |
| `bloom-z` | 7 | 7 |
| `what` | 3 | 5 |
| `bang` | 1 | 5 |
| `friend-pink` | 5 | 4 |
| `friend-green` | 5 | 4 |
| `friend-yellow` | 5 | 4 |
| `tent` | 9 | 5 |
| `fire-a` | 3 | 4 |
| `fire-b` | 3 | 4 |
| `moon` | 3 | 4 |
| `bird-up` | 7 | 5 |
| `bird-down` | 7 | 5 |
| `bird-dive` | 7 | 5 |
| `bird-dazed` | 7 | 5 |
| `bird-tumble` | 7 | 5 |
| `egg` | 5 | 6 |
| `egg-crack1` | 5 | 6 |
| `egg-crack2` | 5 | 6 |
| `shell-top` | 5 | 3 |
| `shell-bottom` | 5 | 3 |
| `garden-0` | 6 | 6 |
| `garden-1` | 6 | 6 |
| `garden-2` | 6 | 6 |
| `garden-3` | 6 | 6 |
| `garden-4` | 6 | 6 |
| `garden-5` | 6 | 6 |
| `garden-6` | 6 | 6 |
| `garden-7` | 6 | 6 |
| `garden-8` | 6 | 6 |
| `stem-1` | 1 | 1 |
| `stem-2` | 2 | 2 |
| `stem-3` | 2 | 3 |
| `stem-4` | 2 | 4 |
| `stem-5` | 2 | 5 |
| `dry-1` | 1 | 1 |
| `dry-2` | 1 | 2 |
| `dry-3` | 1 | 3 |
| `dry-4` | 1 | 4 |
| `dry-5` | 1 | 5 |
| `head-pink` | 3 | 3 |
| `head-yellow` | 3 | 3 |
| `head-red` | 3 | 3 |
| `bud-red` | 1 | 1 |
| `husk` | 1 | 1 |
| `can` | 5 | 3 |
| `drop` | 1 | 1 |
| `seed` | 1 | 1 |
| `bag` | 3 | 3 |
| `stalk` | 1 | 3 |
| `petal` | 1 | 1 |
| `fly-a` | 3 | 2 |
| `fly-b` | 3 | 2 |
| `tree` | 5 | 7 |
| `snowman` | 4 | 6 |
| `lights` | 24 | 1 |
| `snow` | 24 | 5 |
| `wreath` | 5 | 5 |
| `elf` | 5 | 6 |
| `stocking` | 3 | 4 |
| `reindeer-a` | 8 | 5 |
| `reindeer-b` | 8 | 5 |
| `sleigh` | 6 | 5 |
| `cookies` | 5 | 2 |
| `milk` | 2 | 4 |
| `sack` | 5 | 5 |
| `side-table` | 7 | 3 |
| `bowl` | 5 | 2 |
| `steam` | 2 | 3 |
| `sandwich` | 4 | 3 |
| `pizza` | 3 | 3 |
| `pasta` | 5 | 2 |
| `meatball` | 2 | 2 |
| `candle` | 1 | 3 |
| `crumb` | 2 | 1 |
| `cat` | 6 | 5 |
| `cat-nap` | 7 | 3 |
| `mouse` | 5 | 3 |
| `cart` | 7 | 5 |
| `cone` | 3 | 2 |
| `scoop-h` | 3 | 2 |
| `scoop-n` | 3 | 2 |
| `scoop-s` | 3 | 2 |
| `balloon` | 4 | 5 |
| `chunk` | 2 | 2 |
| `damage-3` | 7 | 6 |
| `damage-2` | 7 | 5 |
| `damage-1` | 7 | 4 |

## Scenarios

| Scenario | Trigger | Condition | File | What happens |
| --- | --- | --- | --- | --- |
| `garden-plant` | `hourly` | morning, garden-new, not xmas | `src/scenarios/garden.ts` | Before there is a garden, at the first morning visit, whatever the hour. Pip walks the length of the display, digging and sowing at three stops; the seeds stay in the ground behind. Then Pip waters twice on the way back and cheers. The garden starts its cycle today. Recorded with no garden. |
| `garden-tend-growing` | `hourly` | morning, odd-hour, garden-growing, not xmas | `src/scenarios/garden.ts` | Odd hours, growing phase. Pip walks along the garden and waters at three stops, wipes its brow at the far end, and cheers as the sprouts sparkle. Recorded on day 2 of the cycle. |
| `garden-tend-bloom` | `hourly` | morning, odd-hour, garden-bloom, not xmas | `src/scenarios/garden.ts` | Odd hours, bloom phase. Pip waters at three stops; the flowers sparkle and hearts rise along the garden. Pip hops and cheers in the middle. Recorded on day 5. |
| `garden-tend-decay` | `hourly` | morning, odd-hour, garden-decay, not xmas | `src/scenarios/garden.ts` | Odd hours, decay phase. Twice along the garden Pip tugs a dry stalk out and throws it away, then puts a seed in for the next garden and sighs. Recorded on day 8. |
| `garden-enjoy-growing` | `hourly` | morning, even-hour, garden-growing, not xmas | `src/scenarios/garden.ts` | Even hours, growing phase. Pip crouches in the middle and watches. Nothing happens, Pip gets drowsy, then a sprout far to the right moves: Pip jumps, runs over, measures it against an arm, hops and cheers. Recorded on day 3. |
| `garden-enjoy-bloom` | `hourly` | morning, even-hour, garden-bloom, not xmas | `src/scenarios/garden.ts` | Even hours, bloom phase. Pip smells the flowers. A butterfly comes along the garden and lands on Pip's head, then flies off; Pip runs after it, a second one joins, and both leave over the flowers. Pip waves. Recorded on day 6. |
| `garden-enjoy-decay` | `hourly` | morning, even-hour, garden-decay, not xmas | `src/scenarios/garden.ts` | Even hours, decay phase. Pip walks to the middle, pats the drooping flowers, a petal falls anyway, Pip sighs and stays close with eyes closed. Recorded on day 7. |
| `garden-gift-grow` | `button:start` | gardening, garden-boost | `src/scenarios/garden.ts` | Start pressed during a garden visit while the garden is growing. A watering can falls, Pip runs the length of the garden watering, stars rise behind, and the garden ages by one day. Once a day. Recorded on day 2: the garden is a day older when the scenario ends. |
| `garden-gift` | `button:start` | gardening, not garden-boost | `src/scenarios/garden.ts` | Start pressed during a garden visit at any other time. A bag of seeds lands, Pip opens it and is pleased. The garden does not change. Recorded on day 5. |
| `holiday-dress` | `dress` | advent, not night | `src/scenarios/holiday.ts` | Once a day from 1 to 24 December, after whatever was playing when the app first has the stage that day (after 07:00 if it ran through the night). Until then Pip wears nothing festive. A parcel drops onto Pip, sparks, and Pip comes out wearing the day's costume, hops and cheers. Recorded with the date pretended to be 1 December. |
| `santa-eve` | `time:00:00` | xmas | `src/scenarios/holiday.ts` | The 25th at 00:00. Pip, without a costume, narrows its eyes, tiptoes to the left edge, looks back with a wink and slips out of sight. Sparks. Two reindeer and a sleigh cross the display and climb away into the sky. Pip walks back in as Santa and cheers. The clock is small in the corner for this one. |
| `santa-cookies` | `idle` | xmas, night | `src/scenarios/holiday.ts` | The 25th until 07:00, in place of sleep. Santa Pip sits with a plate of cookies and a glass of milk: takes a cookie, munches, takes a sip, rests. |
| `santa-morning` | `time:07:00` | xmas | `src/scenarios/holiday.ts` | The 25th at 07:00, in place of the usual wake-up. Santa Pip yawns and stretches, a sack drops in, Pip hops and cheers. |
| `santa-gifts` | `idle` | xmas, not night | `src/scenarios/holiday.ts` | The 25th from 07:00 to 22:00, in place of the daytime rotation. Santa Pip walks right and sets a gift down, walks back and sets one down on the left, cheers, and the gifts turn into hearts. |
| `santa-friend-green` | `idle` | xmas, not night | `src/scenarios/holiday.ts` | The 25th, mixed into the gift loop. The green friend walks in from the right. Santa Pip holds out a gift, the friend takes it on its head, hops twice, and leaves with it. Pip waves. |
| `santa-friend-pink` | `idle` | xmas, not night | `src/scenarios/holiday.ts` | The same from the left, with the pink friend. |
| `santa-friend-yellow` | `idle` | xmas, not night | `src/scenarios/holiday.ts` | The same from the right, with the yellow friend. |
| `santa-friend-elf` | `idle` | xmas, not night | `src/scenarios/holiday.ts` | The same from the left, with the elf. |
| `rest` | `rest` | not night, not xmas | `src/scenarios/day.ts` | The pause between two idle scenarios: one slow breath and a blink. Built from the breathe and blink actions. |
| `rest-glance` | `rest` | not night, not xmas | `src/scenarios/day.ts` | The pause between two idle scenarios, second variant: Pip glances left and right, then blinks. |
| `rest-stretch` | `rest` | not night, not xmas | `src/scenarios/day.ts` | The pause between two idle scenarios, third variant: Pip settles, stretches both arms with a small yawn, and blinks. |
| `nibble-the-clock` | `idle` | not night, not xmas | `src/scenarios/day.ts` | Pip walks to the clock, opens wide and bites it twice. The clock flashes and does not give. Pip frowns, shakes its head and walks back. |
| `dig` | `idle` | not night, not xmas | `src/scenarios/day.ts` | Pip digs at the ground, a root comes up, Pip eats it and is content. |
| `little-clock` | `idle` | not night, not xmas | `src/scenarios/day.ts` | A small clock appears. Pip pushes it across the stage, hops beside it, winks, and it sparkles away. |
| `juggle` | `idle` | not night, not xmas | `src/scenarios/day.ts` | Pip juggles three stars and drops them. |
| `peekaboo` | `idle` | not night, not xmas | `src/scenarios/day.ts` | Pip ducks below the stage, peeks out, ducks again and jumps up. |
| `balloon-ride` | `idle` | not night, not xmas | `src/scenarios/day.ts` | Idle, by day. A balloon drifts by. Pip catches its string and is lifted off the floor, floats across the stage and back, lands, and lets the balloon go. |
| `cat-on-the-clock` | `idle` | not night, not xmas | `src/scenarios/day.ts` | Idle, by day. A cat walks along the top of the clock, curls up there and naps. Pip waves, the cat wakes and jumps down to be petted, a heart rises, and the cat goes back the way it came. |
| `say-hi` | `button:ok` | not night | `src/scenarios/day.ts` | The wheel's button. Pip waves back and winks. |
| `picnic` | `idle` | not night, not xmas | `src/scenarios/play.ts` | Idle, by day. Pip walks in carrying a rolled blanket, spreads it along the floor and sets down a basket. A pink friend and a green friend arrive and sit on either side. An apple comes out of the basket, everybody munches, a heart rises, and the friends hop off home. |
| `chase-the-frog` | `idle` | not night, not xmas | `src/scenarios/play.ts` | Idle, by day. A frog hops in. Pip goes after it, the frog leaps clean over Pip, Pip turns and follows, and the frog jumps onto Pip's head. Both hold still, pleased, then the frog hops away and Pip waves. |
| `bunny-ball` | `idle` | not night, not xmas | `src/scenarios/play.ts` | Idle, by day. A bunny hops in with a ball. Pip and the bunny pass it back and forth until Pip misses and it flies off. The bunny leaps over Pip to fetch it, comes back with it, and both cheer. |
| `bug-parade` | `idle` | not night, not xmas | `src/scenarios/play.ts` | Idle, by day. A butterfly and a ladybird fly in across the clock and loop over the stage. Pip runs after them one way and back the other, then holds still: the butterfly lands on Pip's head and the ladybird beside it. A heart, and they fly off over the clock while Pip waves. |
| `play-gift-picnic` | `button:start` | picnic, not missed | `src/scenarios/play.ts` | Start pressed during the picnic. The gift falls, Pip catches it, and Pip and both friends hop on the blanket until it turns into a heart. |
| `play-gift-frog` | `button:start` | frog, not missed | `src/scenarios/play.ts` | Start pressed while the frog is about. The gift falls, Pip catches it, and the frog leaps along with every hop. |
| `play-gift-bunny` | `button:start` | bunny, not missed | `src/scenarios/play.ts` | Start pressed during the ball game. The gift falls, Pip catches it, and the bunny and the ball bounce along. |
| `play-gift-bugs` | `button:start` | bugs, not missed | `src/scenarios/play.ts` | Start pressed while the bugs are about. The gift falls, Pip catches it, and the butterfly and the ladybird flutter around the celebration. |
| `new-year-eve` | `time:23:59` | new-year-eve | `src/scenarios/newyear.ts` | 31 December at 23:59. The clock goes dark. A table drops in with cookies, an apple and juice, three friends hop in, and everybody eats and drinks. In the last twenty seconds they look up and wait, and the last ten are counted down above the table. |
| `new-year` | `time:00:00` | new-year-day | `src/scenarios/newyear.ts` | 1 January at 00:00. Fireworks across the whole dark display: rockets climb, burst and bloom in yellow, pink, green and blue while Pip and the friends jump with their glasses raised. It goes on until 00:01. |
| `new-year-clock` | `time:00:01` | new-year-day | `src/scenarios/newyear.ts` | 1 January at 00:01. The last sparks fall, the friends hop off home, Pip waves, and the clock comes back in four steps, from nearly black to the night's blue. Then Pip yawns and goes back to sleep. |
| `birth` | `launch` | not night, not born | `src/scenarios/birth.ts` | The first time the app runs by day, and never again. A bird flies in and crashes into the clock: a part of the first digit breaks off in three pieces, which land on the floor. The dazed bird leaves an egg and fades away. The egg wobbles, cracks and opens. Pip rises out, looks left, right and all around, hops and cheers. Then Pip sees the broken clock, picks the pieces up one by one, carries each on its head to the clock and fits it back. With the last piece in, the clock changes colour and Pip celebrates, walks home and waves. |
| `hour-cheer` | `hour` | not night | `src/scenarios/time.ts` | The minute becomes :00. Three hops with both arms up and stars. The clock turns Pip's blue. |
| `party-time` | `time:17:00` | not xmas | `src/scenarios/time.ts` | A speaker drops in. Pip paces while the friends it invited arrive: a green one walks in, a pink one lands on the speaker, a yellow one floats in, and eyes appear in the dark. Then everybody dances while the clock changes colour on the beat. |
| `asleep` | `idle` | night, not camping, not xmas | `src/scenarios/time.ts` | Replaces every daytime idle scenario. Eyes closed, slow breathing, the mouth opens on the out-breath, z's rise. The clock dims. |
| `campfire` | `idle` | night, camping, not xmas | `src/scenarios/time.ts` | Friday and Saturday nights. Pip sits by a fire with a tent, the moon and stars, eyes half closed, and dozes off. |
| `good-morning` | `time:07:00` | not xmas | `src/scenarios/time.ts` | Wakes with half-closed eyes, yawns with both arms stretched, waves. The clock turns yellow. Replaces the hour cheer at 07:00. |
| `gift` | `button:start` | not night, not gardening, not playing, not missed | `src/scenarios/gifts.ts` | A gift box falls. Pip reaches up, catches it on the head, hops with it, and it turns into a heart. |
| `gift-apple` | `button:start` | not night, not gardening, not playing, not missed | `src/scenarios/gifts.ts` | An apple lands on the floor. Pip walks over, opens wide, eats it and is content. |
| `gift-stars` | `button:start` | not night, not gardening, not playing, not missed | `src/scenarios/gifts.ts` | A shower of stars. Pip watches with an open mouth, then cheers with both arms. |
| `gift-asleep-snore` | `button:start` | night | `src/scenarios/gifts.ts` | The gift lands on sleeping Pip and rolls off. Pip frowns in its sleep and keeps sleeping. |
| `gift-asleep-peek` | `button:start` | night | `src/scenarios/gifts.ts` | The gift rolls off. One eye opens, looks at it, and closes again. |
| `gift-asleep-look` | `button:start` | night | `src/scenarios/gifts.ts` | The gift rolls off. Both eyes half open, Pip looks at it, frowns, yawns and goes back to sleep. |
| `gift-asleep-take` | `button:start` | night | `src/scenarios/gifts.ts` | Pip wakes, takes the gift, celebrates with a heart, yawns and goes back to sleep. |
| `welcome-back` | `button:start` | missed, not night, not gardening | `src/scenarios/alone.ts` | The first Start press after six hours without any button press, by day, in place of the gift, also while friends are on stage. Pip, still looking left and right, spots you, jumps, waves both arms and sends a heart. |
| `where-are-you` | `hourly` | alone, even-hour, not night, not xmas | `src/scenarios/alone.ts` | By day, after two hours without a button press, every second hour at a random minute. Pip looks around, wonders where you are, walks to the clock, calls out twice, wonders again, and walks home with a smile. |
| `knock-knock` | `hourly` | alone, even-hour, not night, not xmas | `src/scenarios/alone.ts` | By day, after two hours without a button press, every second hour at a random minute. Pip leans in and knocks on the glass three times, listens left and right, knocks again, waves, and settles with a smile. |
| `lunch-soup` | `around:12:30` | not night, not xmas | `src/scenarios/meals.ts` | Lunch, at a minute between 12:30 and 12:44. A small table drops in and a green friend hops in. A bowl of soup lands. It is hot: steam rises and they both blow on it. Then they eat, a heart rises and the friend leaves. |
| `lunch-sandwich` | `around:12:30` | not night, not xmas | `src/scenarios/meals.ts` | Lunch, at a minute between 12:30 and 12:44. A frog hops in and a sandwich lands on the table. They eat, then the frog leaps onto the table, takes the sandwich and holds it up. Pip laughs. A heart rises and the frog leaves. |
| `lunch-pizza` | `around:12:30` | not night, not xmas | `src/scenarios/meals.ts` | Lunch, at a minute between 12:30 and 12:44. The bunny hops in and a pizza lands on the table. They eat, then the pizza becomes a slice each, lifted in a toast. A heart rises and the bunny leaves. |
| `snack-cookies` | `around:15:30` | not night, not xmas | `src/scenarios/meals.ts` | A snack, at a minute between 15:30 and 15:44. A mouse scurries in and cookies land on the table. They eat, then the mouse lifts a crumb to take home. A heart rises and the mouse leaves. |
| `snack-apple` | `around:15:30` | not night, not xmas | `src/scenarios/meals.ts` | A snack, at a minute between 15:30 and 15:44. A ladybird walks in and an apple lands on the table. They eat, then the ladybird flies up and sits on the apple. A heart rises and the ladybird leaves. |
| `dinner-with-cat` | `around:19:30` | not night, not xmas | `src/scenarios/meals.ts` | Dinner, at a minute between 19:30 and 19:44, by candlelight: the clock turns warm. A cat comes in and a plate of pasta lands on the table. They eat, then Pip gives the last meatball to the cat. A heart rises and the cat leaves. |
| `ice-cream-cart` | `around:14:15` | not night, not xmas | `src/scenarios/meals.ts` | Ice cream, at a minute between 14:15 and 14:29. A cart rolls in and Pip gets a cone with three scoops. The cart leaves, the top scoop wobbles and falls, and Pip is sad for a moment. A cat comes in and licks it up, Pip eats the rest, and a heart rises. |
