import { device } from "@shared/device";
import { loadValues } from "@shared/settings";
import { formatHM } from "@shared/datetime";
import manifest from "./appmeta/manifest.json";
import { bridge, compose, EMPTY_OVER, fitting, pick, shuffled, STAGE_W, type Layout, timeFlags, type Flags, type Frame, type Prop, type Scenario, type Trigger } from "./engine";
import { build, CLOCK_COLOR, FLAGS, SCENARIOS } from "./scenarios";
import { dayNumber, gardenEffect, gardenFlags, loadGarden, smallGarden, wideGarden } from "./garden";
import { dressSeason, loadSeason, seasonDecor, seasonFlags, seasonWear } from "./season";

/** The name the app draws under. */
const APP = manifest.id;

/** How often the clock is read. The screen is redrawn only when the minute changes. */
const CLOCK_MS = 1000;
/** Where the order of the last round of idle scenarios is kept, and how often at most it is written. */
const ORDER_KEY = "order";
/** Kept once Pip has hatched: the birth plays the first time the app runs by day, and not again. */
const BORN_KEY = "born";
const ORDER_SAVE_MS = 3600000;
/** After a refused draw, how long to wait before the next one. */
const DRAW_BACKOFF_MS = 5000;
/** The middle of the clock's part of the display, right of the stage. */
const CLOCK_X = STAGE_W + (72 - STAGE_W) / 2;
/** Without a button press for this long, Pip is "alone" and starts to look for the owner. */
const ALONE_MS = 2 * 3600000;
/** Without a button press for this long, Pip has "missed" the owner: the next Start press is a welcome back. */
const MISSED_MS = 6 * 3600000;
/** A time before this (1 January 2024) means the BUSY Bar's clock was not set yet when it was taken. */
const CLOCK_SET_MS = 1704067200000;

const NONE: Prop[] = [];

/** How many scenarios may wait for the one that plays. A press beyond that is dropped. */
const MAX_PENDING = 3;

/** Shown when no scenario fits, so the stage is never empty. */
const STAND_FRAMES: Frame[] = [{ ms: 2000 }];
const STAND: Scenario = { id: "stand", on: "idle", frames: () => STAND_FRAMES };
/** How long the stretch of an "around" trigger is, in minutes. */
const AROUND_MINUTES = 15;
/** The "around" triggers the scenarios use, each once, with the minute of the day its stretch begins. */
const AROUND: { on: Trigger; begins: number }[] = [];
for (const s of SCENARIOS) {
  if (s.on.indexOf("around:") !== 0 || AROUND.some((a) => a.on === s.on)) continue;
  AROUND.push({ on: s.on, begins: Number(s.on.slice(7, 9)) * 60 + Number(s.on.slice(10)) });
}
/** A scenario's frames, built now. One that builds none is reported and stands still for a moment in its place. */
const framesOf = (s: Scenario): Frame[] => {
  const built = build(s);
  if (built.length > 0) return built;
  console.error(`${APP}: ${s.id} has no frames`);
  return STAND_FRAMES;
};

const report = (err: unknown) => console.error(`${APP}: ${String((err as Error)?.message ?? err)}`);
const byId = (id: unknown): Scenario | undefined =>
  typeof id === "string" && id !== "" ? SCENARIOS.filter((s) => s.id === id)[0] : undefined;

function main(): void {
  let stopped = false;

  // What plays now.
  let scenario: Scenario = STAND;
  let frameIndex = 0;
  /** The frames of what plays now. A scenario's frames are built when it is about to play and dropped after. */
  let frames: Frame[] = STAND_FRAMES;
  let frame: Frame = STAND_FRAMES[0];
  let frameTimer: ReturnType<typeof setTimeout> | null = null;
  /** The idle scenario that played last, so the next one is another. */
  let lastIdle = "";
  /** The idle scenarios still to play in this round, and the order of the round, which is kept between launches. */
  let deck: string[] = [];
  let born = localStorage.getItem(BORN_KEY) === "1";
  let lastOrder: string[] = (localStorage.getItem(ORDER_KEY) ?? "").split(",");
  let orderSavedAt = 0;
  /** Events that arrived while another event's scenario was playing: they play next, in order. */
  const pending: Scenario[] = [];
  /** What plays after the transition now on screen: its second half, if it has one, and the scenario it leads to. */
  const follow: { scenario: Scenario; frames: Frame[] }[] = [];
  /** The "Preview scenario" setting: this one scenario plays over and over, and nothing else starts. */
  let preview: Scenario | null = null;

  // What the scenarios may depend on: the time of day, the garden, the season, and how long nobody pressed a button.
  let flags: Flags = {};
  /** When a button was last pressed or the wheel turned. The app's start counts as one. Not kept between launches. */
  let lastInput = Date.now();
  /** Set once nobody pressed anything for MISSED_MS. It stays until a scenario that asks for it starts. */
  let missed = false;
  let minuteText = "";
  /** The garden, and how it is drawn today: small at the left all day, across the display during a visit. */
  const garden = loadGarden();
  let backdrop: Prop[] = [];
  let backdropWide: Prop[] = [];
  /** The holiday season: what Pip wears now (nothing until the day's costume is on), and the day's costume. */
  const season = loadSeason();
  let wear: string | null = null;
  let dayWear: string | null = null;
  /** A date to pretend it is, for a preview: [month, day]. */
  let pretend: number[] | null = null;
  /** The hour and the minute of this hour's "hourly" scenarios. -1: none left this hour. */
  let hourlyHour = "";
  let hourlyMinute = -1;
  /** The "around" triggers whose quarter of an hour has begun, each with the minute of the day drawn for it. */
  const around: { on: Trigger; minute: number }[] = [];
  /** The minute of the day at the last reading of the clock. */
  let lastMinute = 0;

  // What the display shows, and what it should show.
  let shownStage = "";
  let shownOver = EMPTY_OVER;
  let shownClock = "";
  let drawing = false;
  let drawAgain = false;
  let drawBlockedUntil = 0;
  let drawFailed = false;

  const readFlags = () => {
    const now = new Date();
    const today = dayNumber(now);
    const month = pretend !== null ? pretend[0] : now.getMonth() + 1;
    const day = pretend !== null ? pretend[1] : now.getDate();
    flags = timeFlags(FLAGS, now.getHours() * 60 + now.getMinutes(), now.getDay());
    flags[now.getHours() % 2 === 0 ? "even-hour" : "odd-hour"] = true;
    for (const name of gardenFlags(garden, today)) flags[name] = true;
    for (const name of seasonFlags(season, month, day, today)) flags[name] = true;
    // New Year's Eve and the first minutes of the year, whatever the settings.
    if (born) flags.born = true;
    if (month === 12 && day === 31) flags["new-year-eve"] = true;
    if (month === 1 && day === 1) flags["new-year-day"] = true;
    // If the bar's clock was not set yet at the last press, the quiet is counted from now: the jump of the clock
    // when it is set would otherwise look like years without a press.
    if (lastInput < CLOCK_SET_MS) lastInput = now.getTime();
    const quiet = now.getTime() - lastInput;
    if (quiet >= MISSED_MS) missed = true;
    if (quiet >= ALONE_MS) flags.alone = true;
    if (missed) flags.missed = true;

    dayWear = flags.holiday ? seasonWear(day) : null;
    wear = flags["dress-up"] ? null : dayWear;
    backdrop = smallGarden(garden, today);
    if (flags.holiday) for (const p of seasonDecor(day)) backdrop.push(p);
    backdropWide = wideGarden(garden, today);
  };

  /** Sends what changed, one request at a time. A change that arrives meanwhile goes out right after. */
  const draw = () => {
    if (stopped) return;
    if (drawing) {
      drawAgain = true;
      return;
    }
    if (Date.now() < drawBlockedUntil) return;

    const color = frame.clock ?? scenario.clock ?? CLOCK_COLOR;
    const wide = scenario.wide === true;
    const corner = wide || scenario.corner === true;
    const { stage, over } = compose(frame, scenario.bare ? NONE : wide ? backdropWide : backdrop, frame.wear === "today" ? dayWear : wear);
    const clock = `${color}|${minuteText}|${corner ? "corner" : "full"}`;
    const elements: unknown[] = [];
    if (stage !== shownStage) elements.push({ id: "stage", type: "xpmbitmap", x: 0, y: 0, z_index: 1, data: stage });
    if (over !== shownOver) elements.push({ id: "over", type: "xpmbitmap", x: STAGE_W, y: 0, z_index: 2, data: over });
    if (clock !== shownClock) {
      // In a wide scenario the clock is small, in the top-right corner, one pixel in from the edges.
      elements.push(
        corner
          ? { id: "clock", type: "text", text: minuteText, font: "small", color, x: 70, y: 1, align: "top_right" }
          : { id: "clock", type: "text", text: minuteText, font: "bold", color, x: CLOCK_X, y: 8, align: "center" },
      );
    }
    if (elements.length === 0) return;

    drawing = true;
    device
      .DisplayDraw({ application_name: APP, priority: 50, elements: elements as never })
      .then(() => {
        shownStage = stage;
        shownOver = over;
        shownClock = clock;
        drawFailed = false;
      })
      .catch((err: unknown) => {
        // The bar refuses an app's draw while something of a higher priority has the screen. Say so once and wait.
        if (!drawFailed) report(err);
        drawFailed = true;
        drawBlockedUntil = Date.now() + DRAW_BACKOFF_MS;
      })
      .then(() => {
        drawing = false;
        if (drawAgain) {
          drawAgain = false;
          draw();
        }
      });
  };

  const showFrame = () => {
    frame = frames[frameIndex];
    draw();
    frameTimer = setTimeout(step, Math.max(100, frame.ms));
  };

  const play = (next: Scenario, built?: Frame[]) => {
    if (frameTimer !== null) clearTimeout(frameTimer);
    scenario = next;
    frames = built ?? framesOf(next);
    frameIndex = 0;
    showFrame();
  };

  const layoutOf = (s: Scenario, f: Frame): Layout => ({
    bare: s.bare === true,
    wide: s.wide === true,
    corner: s.wide === true || s.corner === true,
    color: f.clock ?? s.clock ?? CLOCK_COLOR,
  });

  /**
   * Plays `next` after a transition from what is on screen now: leftover props leave, Pip walks over, the clock's
   * colour blends, the garden sinks or rises. `quick` when an event cuts in. A scenario that hands over by design
   * (`yields`) and a preview go straight on.
   */
  const go = (next: Scenario, quick: boolean) => {
    follow.length = 0;
    const built = framesOf(next);
    if (preview !== null || scenario.yields === true) {
      play(next, built);
      return;
    }
    const b = bridge(frame, layoutOf(scenario, frame), built[0], layoutOf(next, built[0]), quick);
    // The steps count as part of what comes next: an event's transition is not cut by another event.
    if (b.into.length > 0) follow.push({ scenario: { id: "bridge", on: next.on, bare: next.bare, wide: next.wide, corner: next.corner, frames: () => b.into }, frames: b.into });
    follow.push({ scenario: next, frames: built });
    if (b.out.length > 0) play({ id: "bridge", on: next.on, bare: scenario.bare, wide: scenario.wide, corner: scenario.corner, frames: () => b.out }, b.out);
    else {
      const first = follow.shift();
      if (first !== undefined) play(first.scenario, first.frames);
    }
  };

  /**
   * The next idle scenario. The ones that fit now play in a shuffled order, each once before any repeats, and a new
   * round is never in the order of the one before. Where the scenarios have weights, one is drawn by weight instead.
   */
  const nextIdle = (): Scenario | null => {
    const fit = fitting(SCENARIOS, "idle", flags);
    if (fit.length === 0) return null;
    if (fit.length === 1) return fit[0];
    for (const s of fit) if ((s.weight ?? 1) !== 1) return pick(SCENARIOS, "idle", flags, lastIdle);
    for (let i = 0; i < deck.length; i++) {
      for (const s of fit) {
        if (s.id !== deck[i]) continue;
        deck.splice(i, 1);
        return s;
      }
    }
    const ids: string[] = [];
    for (const s of fit) ids.push(s.id);
    deck = shuffled(ids, lastOrder, lastIdle);
    lastOrder = deck.slice();
    console.log(`${APP}: idle round -> ${lastOrder.join(" ")}`);
    // Kept for the next launch, so its first round differs from this one. At most once an hour: each write goes to flash.
    if (preview === null && Date.now() - orderSavedAt > ORDER_SAVE_MS) {
      orderSavedAt = Date.now();
      localStorage.setItem(ORDER_KEY, lastOrder.join(","));
    }
    const first = deck.shift();
    for (const s of fit) if (s.id === first) return s;
    return fit[0];
  };

  const nextFrame = () => {
    if (stopped) return;
    frameIndex += 1;
    if (frameIndex < frames.length) {
      showFrame();
      return;
    }
    const after = follow.shift();
    if (after !== undefined) {
      play(after.scenario, after.frames);
      return;
    }
    if (scenario.effect !== undefined) {
      // A preview shows the effect and does not keep it.
      const keep = preview === null;
      if (scenario.effect === "birth:born") {
        born = true;
        if (keep) localStorage.setItem(BORN_KEY, "1");
      } else if (scenario.effect === "holiday:dressed") dressSeason(season, dayNumber(new Date()), keep);
      else gardenEffect(garden, scenario.effect, dayNumber(new Date()), keep);
      readFlags();
    }
    const queued = pending.shift() ?? preview;
    if (queued !== null) {
      go(queued, false);
      return;
    }
    // In the holiday season, the day's costume goes on once, after whatever was playing.
    const dress = flags["dress-up"] ? pick(SCENARIOS, "dress", flags) : null;
    if (dress !== null) {
      go(dress, false);
      return;
    }
    // A short rest, then the next idle scenario.
    const rest = scenario.on === "rest" ? null : pick(SCENARIOS, "rest", flags);
    const next = rest ?? nextIdle() ?? STAND;
    if (next.on === "idle") lastIdle = next.id;
    go(next, false);
  };

  /**
   * The frame timer's callback. The timer that fired is forgotten first, so that nothing clears it a second time.
   * If choosing or showing the next frame throws, the error is reported and Pip stands for a moment, then carries on:
   * without this, one error would leave the stage frozen with no timer to move it.
   */
  const step = () => {
    frameTimer = null;
    try {
      nextFrame();
    } catch (err) {
      report(err);
      if (stopped || frameTimer !== null) return;
      follow.length = 0;
      pending.length = 0;
      scenario = STAND;
      frameIndex = 0;
      frames = STAND_FRAMES;
      frame = STAND_FRAMES[0];
      frameTimer = setTimeout(step, STAND_FRAMES[0].ms);
    }
  };

  /** Plays an event's scenario: at once over an idle one, otherwise after the one an earlier event started. */
  const start = (next: Scenario, why: string) => {
    console.log(`${APP}: ${why} -> ${next.id}`);
    if (scenario.on === "idle" || scenario.on === "rest" || (scenario.yields === true && next.on.indexOf("time:") === 0)) go(next, true);
    else if (next !== scenario && pending.indexOf(next) < 0 && pending.length < MAX_PENDING) pending.push(next);
  };

  /** Something happened: true when a scenario answers it. */
  const fire = (on: string): boolean => {
    if (stopped || preview !== null) return false;
    let now = flags;
    if (scenario.sets !== undefined) {
      now = {};
      for (const name of Object.keys(flags)) now[name] = flags[name];
      for (const name of scenario.sets) now[name] = true;
    }
    const next = pick(SCENARIOS, on, now);
    if (next === null) return false;
    // The welcome back is given once: the scenario that asks for "missed" uses it up.
    if (missed && next.if !== undefined && next.if.indexOf("missed") >= 0) {
      missed = false;
      readFlags();
    }
    start(next, on);
    return true;
  };

  const readClock = () => {
    const text = formatHM(new Date());
    if (text === minuteText) return;

    const first = minuteText === "";
    minuteText = text;
    readFlags();
    draw();

    // Each hour has one minute, drawn at random, for the "hourly" scenarios: from :05 to :55, and not in the past.
    const minute = Number(text.slice(3));
    if (text.slice(0, 2) !== hourlyHour) {
      hourlyHour = text.slice(0, 2);
      const from = Math.max(5, minute + (first ? 1 : 0));
      hourlyMinute = from > 55 ? -1 : from + Math.floor(Math.random() * (56 - from));
    }
    // An "around" trigger gets its minute when the clock enters its quarter of an hour: at its first minute, at a
    // later one if the clock jumped, or when the app starts during it.
    const now = Number(text.slice(0, 2)) * 60 + minute;
    for (const a of AROUND) {
      const into = (now - a.begins + 1440) % 1440;
      const wasIn = !first && (lastMinute - a.begins + 1440) % 1440 < AROUND_MINUTES;
      const from = first ? into + 1 : into;
      if (!wasIn && from < AROUND_MINUTES) around.push({ on: a.on, minute: (a.begins + from + Math.floor(Math.random() * (AROUND_MINUTES - from))) % 1440 });
    }
    lastMinute = now;
    if (first) return;
    // A scenario for this very minute stands in for the hourly cheer.
    if (!fire(`time:${text}`) && minute === 0) fire("hour");
    if (minute === hourlyMinute) fire("hourly");
    // It fires when its minute comes. If the clock jumped over that minute it fires at the next one seen, and not
    // at all once a quarter of an hour late.
    for (let i = around.length - 1; i >= 0; i--) {
      const late = (now - around[i].minute + 1440) % 1440;
      if (late >= 720) continue;
      if (late < AROUND_MINUTES) fire(around[i].on);
      around.splice(i, 1);
    }
  };

  readClock();
  play(pick(SCENARIOS, "launch", flags) ?? pick(SCENARIOS, "idle", flags) ?? STAND);

  // One failed tick must not stop the clock: the error is reported and the next tick runs as usual.
  const clockTimer = setInterval(() => {
    try {
      readClock();
    } catch (err) {
      report(err);
    }
  }, CLOCK_MS);

  void loadValues().then((values) => {
    if (stopped || values === null) return;
    if (typeof values.holiday === "string") {
      season.on = values.holiday !== "off";
      readFlags();
    }

    // For scenario authors: a scenario's id in the "Preview scenario" setting loops that scenario alone.
    // "id:4" also shows the garden as on day 4 of its cycle, and "id:new" as not planted.
    // "id@12-25" pretends it is that date, in the holiday season. Nothing of it is kept.
    const text = typeof values.preview === "string" ? values.preview : "";
    const date = text.split("@");
    const asked = date[0].split(":");
    const found = byId(asked[0]);
    if (found === undefined) return;
    if (date.length > 1) {
      pretend = [Number(date[1].slice(0, 2)) || 1, Number(date[1].slice(3, 5)) || 1];
      season.on = true;
      season.dressed = dayNumber(new Date());
      readFlags();
    }
    if (asked.length > 1) {
      garden.start = asked[1] === "new" ? null : dayNumber(new Date()) - (Number(asked[1]) || 0);
      garden.boosted = null;
      readFlags();
    }
    let ms = 0;
    const built = framesOf(found);
    for (const f of built) ms += Math.max(100, f.ms);
    console.log(`${APP}: preview ${found.id}: ${built.length} frames, ${ms} ms`);
    preview = found;
    pending.length = 0;
    play(found, built);
  });

  const unbind = listen("input", (event) => {
    if (stopped) return;

    if (event.key === "back") {
      if (event.action !== "short") return;
      // Back leaves the app: with every timer cleared and the handler detached, nothing keeps it alive.
      stopped = true;
      clearInterval(clockTimer);
      if (frameTimer !== null) clearTimeout(frameTimer);
      // Not detached from inside the handler itself: the unbind would stop the app while this handler still runs.
      setTimeout(unbind, 0);
      return;
    }

    if (event.key !== "encoder" && event.action !== "short") return;
    // The flags are read first, so that a press after a long quiet finds them set. Then the press is counted, before
    // its scenario is chosen: a welcome back that uses up "missed" must not find the quiet still running.
    try {
      readFlags();
      lastInput = Date.now();
      fire(event.key === "encoder" ? "wheel" : `button:${event.key}`);
      readFlags();
    } catch (err) {
      report(err);
    }
  });
}

main();
