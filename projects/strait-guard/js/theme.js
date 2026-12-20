/** Four looping strait themes. Colors are original, tuned as a 16-bit palette. */

import { clamp } from "./rng.js";

export const THEMES = [
  {
    name: "GREENMERE",
    water0: "#0e3038",
    water1: "#164854",
    water2: "#1e6874",
    rock0: "#2c4636",
    rock1: "#4e7050",
    rock2: "#b4d488",
    foam: "#e4fff4",
    fog: "#b7d2c8",
    hull: "#6a4a30",
    hullDark: "#2a1c12",
    deck: "#e0d0b0",
    trim: "#c4443c",
    escort: "#243830",
    escortDeck: "#c5d2ae",
    brass: "#f0d080",
    mine: "#141c1c",
    mineHi: "#b7c4b4",
    patrol: "#2c4034",
    patrolDeck: "#d5dcc4",
    hud: "#e8f6dc",
    accent: "#ffd86a",
    warn: "#ff9a3c",
    bad: "#ff5a4a",
    shield: "#8ee7ff",
    sonar: "#5dffe0",
    night: 0,
    storm: 0,
    dust: 0,
    gull: 1,
  },
  {
    name: "SAND REEF",
    water0: "#0c4a4e",
    water1: "#147278",
    water2: "#1e9690",
    rock0: "#8a5c34",
    rock1: "#c49258",
    rock2: "#f2d59a",
    foam: "#f4fff8",
    fog: "#e4d0a4",
    hull: "#5c4030",
    hullDark: "#2a1a10",
    deck: "#f0e2c4",
    trim: "#a33a32",
    escort: "#3c4034",
    escortDeck: "#e6d2a4",
    brass: "#ffe0a0",
    mine: "#2a241c",
    mineHi: "#d8c8a0",
    patrol: "#6a5040",
    patrolDeck: "#f0e0c0",
    hud: "#fff4dc",
    accent: "#ffe08a",
    warn: "#ffb060",
    bad: "#ff5a42",
    shield: "#b6fff2",
    sonar: "#7dffe8",
    night: 0,
    storm: 0,
    dust: 1,
    gull: 0,
  },
  {
    name: "NIGHT GLASS",
    water0: "#070b1c",
    water1: "#101832",
    water2: "#1a3058",
    rock0: "#1a1c32",
    rock1: "#3a3c68",
    rock2: "#8a94d0",
    foam: "#d0e4ff",
    fog: "#1a2244",
    hull: "#3a342c",
    hullDark: "#141018",
    deck: "#b7b2a4",
    trim: "#8a3038",
    escort: "#1a2038",
    escortDeck: "#9aa4c8",
    brass: "#ffd898",
    mine: "#12141c",
    mineHi: "#98a4c8",
    patrol: "#24283c",
    patrolDeck: "#c0c8e4",
    hud: "#dce7ff",
    accent: "#f0d78a",
    warn: "#ffb86a",
    bad: "#ff6a78",
    shield: "#9fd0ff",
    sonar: "#80f0ff",
    night: 1,
    storm: 0,
    dust: 0,
    gull: 0,
  },
  {
    name: "GALE WRACK",
    water0: "#1a242e",
    water1: "#2a3a48",
    water2: "#3a5364",
    rock0: "#322e2a",
    rock1: "#5a5148",
    rock2: "#a09888",
    foam: "#f2f6f8",
    fog: "#a8b4be",
    hull: "#4a4038",
    hullDark: "#1c1814",
    deck: "#c8c0b0",
    trim: "#d06050",
    escort: "#3a4044",
    escortDeck: "#d0d4d4",
    brass: "#f0e2b0",
    mine: "#1a1c1e",
    mineHi: "#c8d0d4",
    patrol: "#4a4640",
    patrolDeck: "#e4e0d4",
    hud: "#eef3f6",
    accent: "#f0e2b0",
    warn: "#ffd0a0",
    bad: "#ff6a58",
    shield: "#d0ecff",
    sonar: "#c8fff0",
    night: 0,
    storm: 1,
    dust: 0,
    gull: 0,
  },
];

const HEX = new Map();

export function parseHex(h) {
  let c = HEX.get(h);
  if (!c) {
    const s = h.replace("#", "");
    c = [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
    HEX.set(h, c);
  }
  return c;
}

export function rgb(r, g, b) {
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

export function lerpHex(a, b, t) {
  const A = parseHex(a);
  const B = parseHex(b);
  return rgb(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}

const COLOR_KEYS = [
  "water0", "water1", "water2", "rock0", "rock1", "rock2", "foam", "fog",
  "hull", "hullDark", "deck", "trim", "escort", "escortDeck", "brass",
  "mine", "mineHi", "patrol", "patrolDeck", "hud", "accent", "warn", "bad",
  "shield", "sonar",
];

export function themeAt(game) {
  const a = THEMES[game.themeFrom % 4];
  const b = THEMES[game.themeTo % 4];
  const u = clamp(game.themeT, 0, 1);
  const t = u * u * (3 - 2 * u);
  const out = { name: t < 0.5 ? a.name : b.name };
  for (const k of COLOR_KEYS) out[k] = lerpHex(a[k], b[k], t);
  out.night = a.night + (b.night - a.night) * t;
  out.storm = a.storm + (b.storm - a.storm) * t;
  out.dust = a.dust + (b.dust - a.dust) * t;
  out.gull = a.gull + (b.gull - a.gull) * t;
  return out;
}
