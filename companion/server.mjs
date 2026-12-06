#!/usr/bin/env node
// Pip's companion: an optional program on the owner's computer. It keeps the state the BUSY Bar app cannot keep
// (whether anybody is at the computer, whether a BUSY session just ended, a party somebody called) and tells Pip
// which of its own scenarios and flags apply. It never sends a scenario: every scenario is in the app.
//
//   node companion/server.mjs [--port 8642] [--bar http://<bar-address>] [--away 120] [--camping auto|on|off]
//
// The app asks GET /cue every 15 s and gets { "flags": [...], "play": "<scenario id>" }.
// No dependencies. Node 20 or later. Idle time is read on macOS only; elsewhere "away" is never set.

import { execFile } from "node:child_process";
import { createServer } from "node:http";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback;
};

const PORT = Number(option("port", 8642));
/** The BUSY Bar's own HTTP API, to see BUSY sessions. The default is BUSY Bar Emulator's. */
const BAR = option("bar", "http://127.0.0.1:8640").replace(/\/+$/, "");
/** Seconds without keyboard or mouse before the owner counts as away. */
const AWAY_AFTER_S = Number(option("away", 120));

const state = {
  /** "auto": Friday and Saturday nights. The app itself decides when it is night. */
  camping: option("camping", "auto"),
  partyUntil: 0,
  idleSeconds: null,
  away: false,
  busy: false,
  /** Scenario ids waiting for the app's next ask, oldest first. */
  queue: [],
  lastAsk: null,
};

const log = (text) => console.log(`${new Date().toTimeString().slice(0, 8)}  ${text}`);

function queue(id, why) {
  if (!state.queue.includes(id)) state.queue.push(id);
  log(`queued ${id}: ${why}`);
}

/** Seconds since the last key press or mouse move, from macOS. */
function readIdle() {
  if (process.platform !== "darwin") return;
  execFile("ioreg", ["-c", "IOHIDSystem", "-d", "4", "-r", "-k", "HIDIdleTime"], (err, out) => {
    const match = err ? null : /"HIDIdleTime" = (\d+)/.exec(out);
    if (match === null) return;
    state.idleSeconds = Number(match[1]) / 1e9;
    const away = state.idleSeconds >= AWAY_AFTER_S;
    if (state.away && !away) queue("welcome-back", "the owner is back");
    if (away !== state.away) log(away ? `away after ${AWAY_AFTER_S} s idle` : "at the computer");
    state.away = away;
  });
}

/** Whether a BUSY session runs on the bar. The app is closed during one, so its end is kept for the next ask. */
async function readBusy() {
  try {
    const res = await fetch(`${BAR}/api/busy/snapshot`, { signal: AbortSignal.timeout(3000) });
    const snapshot = (await res.json()).snapshot ?? {};
    const busy = snapshot.type !== undefined && snapshot.type !== "NOT_STARTED";
    if (state.busy && !busy) queue("focus-done", "a BUSY session ended");
    state.busy = busy;
  } catch {
    // The bar is not reachable: nothing to report.
  }
}

function flags() {
  const now = new Date();
  const out = [];
  const fridayParty = now.getDay() === 5 && now.getHours() === 17 && now.getMinutes() < 5;
  if (Date.now() < state.partyUntil || fridayParty) out.push("party");
  const weekendNight = [5, 6].includes(now.getHours() < 12 ? (now.getDay() + 6) % 7 : now.getDay());
  if (state.camping === "on" || (state.camping === "auto" && weekendNight)) out.push("camping");
  if (state.away) out.push("away");
  return out;
}

const routes = {
  "/cue": (query) => {
    state.lastAsk = new Date().toISOString();
    const answer = { flags: flags() };
    const play = state.queue.shift();
    if (play !== undefined) answer.play = play;
    log(`cue (app plays ${query.get("playing") ?? "?"}) -> ${JSON.stringify(answer)}`);
    return answer;
  },
  "/state": () => ({ ...state, flags: flags(), bar: BAR }),
  "/party": (query) => {
    const minutes = query.has("off") ? 0 : Number(query.get("minutes") ?? 5);
    state.partyUntil = Date.now() + minutes * 60000;
    log(minutes > 0 ? `party for ${minutes} min` : "party over");
    return { party: minutes };
  },
  "/camping": (query) => {
    const mode = query.get("mode");
    if (["auto", "on", "off"].includes(mode)) state.camping = mode;
    return { camping: state.camping };
  },
  "/play": (query) => {
    const id = query.get("id");
    if (id) queue(id, "asked by hand");
    return { queue: state.queue };
  },
};

createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const route = req.method === "GET" ? routes[url.pathname] : undefined;
  const body = JSON.stringify(route ? route(url.searchParams) : { error: "not found", routes: Object.keys(routes) });
  res.writeHead(route ? 200 : 404, { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) });
  res.end(body);
}).listen(PORT, () => {
  log(`Pip's companion listens on port ${PORT}. Bar: ${BAR}. Set the app's "Companion address" to <this computer's address>:${PORT}`);
});

readIdle();
readBusy();
setInterval(readIdle, 5000);
setInterval(readBusy, 10000);
