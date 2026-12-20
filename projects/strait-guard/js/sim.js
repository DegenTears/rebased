/**
 * Vesper Strait simulation.
 *
 * Fairness invariant: a tanker that tracks the channel centerline, at a
 * comfortable lateral speed, never intersects a mine, patrol, or coast.
 * Hazards are placed outside the swept centerline over the whole overlap
 * window, including their drift. Fog and hidden mines never remove that gap.
 */

import { clamp, mulberry32 } from "./rng.js";
import { THEMES } from "./theme.js";

export const W = 180;
export const H = 320;
export const STEP = 2;
export const TANKER_Y = 246;
export const TANKER_HALF_W = 6;
export const TANKER_HALF_H = 15;
export const ESCORT_LEAD = 62;
export const MINE_R = 4;
export const PATROL_HW = 6;
export const PATROL_HH = 9;
export const MIN_W = 96;
export const START_W = 124;
export const BASE_SPEED = 36;
export const MAX_SPEED = 72;
export const ZONE_TIME = 20;
export const COAST_MARGIN = 6;
export const GAP = 5;
export const NEAR = 11;
export const COMFORT_LATERAL = 70;
export const KEY_SPEED = 118;
const LOOK = TANKER_Y + 240;
const SPAWN_LAG = 100;
const ROCK_INSET = 8;

export function metersOf(dist) {
  return Math.max(0, Math.floor(dist / 2));
}

export function formatMeters(m) {
  m = Math.max(0, Math.floor(m));
  if (m >= 1000) {
    const km = m / 1000;
    return (km >= 10 ? km.toFixed(1) : km.toFixed(2)) + "KM";
  }
  return m + "M";
}

export function createGame(seed) {
  const s = seed >>> 0;
  return {
    seed: s,
    rng: mulberry32(s || 1),
    fx: mulberry32((s ^ 0xa5a5a5a5) >>> 0 || 2),
    mode: "attract",
    booted: false,
    time: 0,
    dist: 0,
    score: 0,
    zone: 0,
    zoneTimer: ZONE_TIME,
    speed: BASE_SPEED,
    targetSpeed: BASE_SPEED,
    targetWidth: START_W,
    genWidth: START_W,
    center: W / 2,
    wander: W / 2,
    wanderCd: 0,
    startDist: -220,
    frontier: -220,
    samples: [],
    spawnCursor: -220,
    nextMine: 110,
    nextPatrol: 240,
    nextPickup: 320,
    nextFog: 430,
    pickupFlip: 0,
    entities: [],
    shots: [],
    particles: [],
    popups: [],
    tanker: { x: W / 2, inv: 0, hull: 3 },
    shield: false,
    sonar: 0,
    escort: { x: W / 2, cd: 0.45, flash: 0 },
    shake: 0,
    flash: 0,
    banner: 0,
    bannerName: THEMES[0].name,
    themeFrom: 0,
    themeTo: 0,
    themeT: 1,
    lightning: 0,
    events: [],
    tick: 0,
    stats: { clears: 0, nears: 0, hits: 0 },
    hitInfo: null,
    board: null,
  };
}

export function begin(game) {
  boot(game);
  game.mode = "play";
  const c = sampleAt(game, game.dist).center;
  game.tanker.x = c;
  game.escort.x = c;
  game.banner = 2;
  game.bannerName = THEMES[0].name;
}

function boot(game) {
  if (game.booted) return;
  generate(game);
  const c = sampleAt(game, game.dist).center;
  game.tanker.x = c;
  game.escort.x = c;
  game.booted = true;
}

export function screenY(game, dist) {
  return TANKER_Y - (dist - game.dist);
}

export function posOf(game, e) {
  const d = game.dist;
  return {
    x: e.cx + Math.sin(d * e.freq + e.phase) * e.amp,
    dist: e.spawnDist + e.alongK * (d - e.dSpawn),
  };
}

export function fogAt(game, dist) {
  let a = 0;
  for (const e of game.entities) {
    if (e.kind !== "fog") continue;
    const end = e.spawnDist + e.len;
    if (dist < e.spawnDist || dist > end) continue;
    const edge = Math.min(dist - e.spawnDist, end - dist, 16) / 16;
    if (edge > a) a = edge;
  }
  return a;
}

export function sampleAt(game, dist) {
  const samples = game.samples;
  if (!samples.length) return { left: 28, right: W - 28, center: W / 2 };
  const f = (dist - game.startDist) / STEP;
  let i = Math.floor(f);
  let t = f - i;
  if (i < 0) {
    i = 0;
    t = 0;
  }
  if (i >= samples.length - 1) {
    i = Math.max(0, samples.length - 1);
    t = 0;
  }
  const a = samples[i];
  const b = samples[Math.min(samples.length - 1, i + 1)];
  return {
    left: a.left + (b.left - a.left) * t,
    right: a.right + (b.right - a.right) * t,
    center: a.center + (b.center - a.center) * t,
  };
}

export function sweptWater(game, dist) {
  let left = -Infinity;
  let right = Infinity;
  const a = dist - TANKER_HALF_H;
  const b = dist + TANKER_HALF_H;
  for (let d = a; d <= b; d += STEP) {
    const s = sampleAt(game, d);
    if (s.left > left) left = s.left;
    if (s.right < right) right = s.right;
  }
  const s0 = sampleAt(game, a);
  const s1 = sampleAt(game, b);
  left = Math.max(left, s0.left, s1.left);
  right = Math.min(right, s0.right, s1.right);
  return { left, right };
}

function pressure(zone) {
  const t = 1 - Math.exp(-zone / 7);
  return {
    t,
    mineGap: 96 - t * 58,
    patrolGap: 400 - t * 230,
    hidden: 0.08 + t * 0.42,
    fogGap: 520 - t * 260,
    amp: 0.65 + t * 0.55,
  };
}

function maxSlope(width, speed) {
  const windowPx = (TANKER_HALF_H + PATROL_HH) * 2;
  const pad = TANKER_HALF_W + PATROL_HW + GAP;
  const sideNeed = PATROL_HW + 8;
  const maxVar = width / 2 - pad - sideNeed;
  const slopeRoom = Math.max(0.05, maxVar / windowPx);
  const slopeReact = (COMFORT_LATERAL * 0.8) / Math.max(30, speed);
  return Math.min(0.42, slopeRoom, slopeReact);
}

function generate(game) {
  const target = game.dist + LOOK;
  let guard = 0;
  while (game.frontier < target && guard++ < 8000) {
    appendSample(game);
    game.frontier += STEP;
  }
  guard = 0;
  while (game.spawnCursor < game.frontier - SPAWN_LAG && guard++ < 8000) {
    const d = game.spawnCursor;
    const p = pressure(game.zone);
    if (d >= game.nextMine && d > 100) {
      spawnMinePattern(game, d, p);
      game.nextMine = d + p.mineGap;
    }
    if (d >= game.nextPatrol && d > 180) {
      spawnPatrol(game, d, p);
      game.nextPatrol = d + p.patrolGap * (0.85 + game.rng() * 0.4);
    }
    if (d >= game.nextPickup && d > 240) {
      spawnPickup(game, d);
      game.nextPickup = d + 460 + game.rng() * 220;
    }
    if (d >= game.nextFog && d > 300) {
      spawnFog(game, d, p);
      game.nextFog = d + p.fogGap * (0.8 + game.rng() * 0.5);
    }
    game.spawnCursor += STEP;
  }
  compact(game);
}

function appendSample(game) {
  const rng = game.rng;
  const speed = Math.max(game.speed, game.targetSpeed);
  const slope = maxSlope(game.genWidth, speed);
  const dw = clamp(game.targetWidth - game.genWidth, -0.055, 0.055);
  game.genWidth = clamp(game.genWidth + dw, MIN_W, START_W + 4);
  const width = game.genWidth;
  const half = width / 2;
  const lo = ROCK_INSET + half;
  const hi = W - ROCK_INSET - half;

  game.wanderCd -= STEP;
  if (game.wanderCd <= 0) {
    const reach = slope * (80 + rng() * 90);
    const dir = rng() < 0.5 ? -1 : 1;
    game.wander = clamp(game.center + dir * reach * (0.45 + rng()), lo, hi);
    game.wanderCd = 80 + rng() * 130;
  }
  const maxDelta = slope * STEP;
  game.center += clamp(game.wander - game.center, -maxDelta, maxDelta);
  game.center = clamp(game.center, lo, hi);

  const slack = width / 2 - TANKER_HALF_W - COAST_MARGIN;
  const windowSteps = Math.ceil(((TANKER_HALF_H + MINE_R + 8) * 2) / STEP);
  const n = game.samples.length;
  let loB = -Infinity;
  let hiB = Infinity;
  for (let i = Math.max(0, n - windowSteps); i < n; i++) {
    const c = game.samples[i].center;
    loB = Math.max(loB, c - slack);
    hiB = Math.min(hiB, c + slack);
  }
  if (loB <= hiB) game.center = clamp(game.center, Math.max(lo, loB), Math.min(hi, hiB));

  const left = game.center - half;
  const right = game.center + half;
  game.samples.push({ left, right, center: game.center });
}

function compact(game) {
  if (game.samples.length < 2400) return;
  const keepFrom = game.dist - 800;
  let drop = Math.floor((keepFrom - game.startDist) / STEP);
  if (drop < 200) return;
  drop = Math.min(drop, game.samples.length - 20);
  game.samples.splice(0, drop);
  game.startDist += drop * STEP;
}

function centerExtent(game, d0, d1) {
  let lo = Infinity;
  let hi = -Infinity;
  const a = Math.max(game.startDist, d0);
  const b = Math.min(game.frontier - STEP, d1);
  if (!(b >= a)) {
    const c = sampleAt(game, d0).center;
    return { lo: c, hi: c };
  }
  for (let d = a; d <= b + 0.001; d += STEP) {
    const c = sampleAt(game, d).center;
    if (c < lo) lo = c;
    if (c > hi) hi = c;
  }
  const c0 = sampleAt(game, d0).center;
  const c1 = sampleAt(game, d1).center;
  return { lo: Math.min(lo, c0, c1), hi: Math.max(hi, c0, c1) };
}

function sinExtent(d0, d1, freq, phase) {
  const consider = (d, acc) => {
    if (d < d0 - 1e-6 || d > d1 + 1e-6) return acc;
    const s = Math.sin(d * freq + phase);
    if (s < acc.min) acc.min = s;
    if (s > acc.max) acc.max = s;
    return acc;
  };
  const acc = { min: Infinity, max: -Infinity };
  if (!(freq > 0) || d1 <= d0) {
    const s = Math.sin(d0 * freq + phase);
    return { min: s, max: s };
  }
  consider(d0, acc);
  consider(d1, acc);
  const a = d0 * freq + phase;
  const b = d1 * freq + phase;
  const startK = Math.ceil((a - Math.PI / 2) / Math.PI);
  const endK = Math.floor((b - Math.PI / 2) / Math.PI);
  for (let k = startK; k <= endK && k < startK + 8; k++) {
    const ang = Math.PI / 2 + k * Math.PI;
    consider((ang - phase) / freq, acc);
  }
  if (!(acc.min <= acc.max)) return { min: 0, max: 0 };
  return acc;
}

function intersectSeg(a, b) {
  if (!a || !b) return null;
  const lo = Math.max(a[0], b[0]);
  const hi = Math.min(a[1], b[1]);
  if (hi - lo < 0.75) return null;
  return [lo, hi];
}

/**
 * Place a drifting hazard so every position it occupies while it overlaps
 * the tanker stays outside the hit tube and inside the water.
 */
function tryPlace(game, spec) {
  const { spawnDist, dSpawn, alongK, freq, phase, amp, hw, hh, side } = spec;
  const denom = 1 - alongK;
  if (denom < 0.35) return null;
  const dMeet = (spawnDist - alongK * dSpawn) / denom;
  const reach = TANKER_HALF_H + hh;
  const half = reach / denom;
  const d0 = dMeet - half;
  const d1 = dMeet + half;
  const distAt = (d) => spawnDist + alongK * (d - dSpawn);
  if (d0 < game.startDist + STEP) return null;
  if (Math.max(d1, distAt(d0), distAt(d1)) > game.frontier - STEP * 2) return null;

  const se = sinExtent(d0, d1, freq, phase);
  const pad = TANKER_HALF_W + hw + GAP;
  const steps = Math.max(2, Math.ceil((d1 - d0) / STEP));
  let pockets = null;
  for (let i = 0; i <= steps; i++) {
    const d = d0 + ((d1 - d0) * i) / steps;
    const water = sampleAt(game, distAt(d));
    const ext = centerExtent(game, d - TANKER_HALF_H, d + TANKER_HALF_H);
    const forbLo = ext.lo - pad;
    const forbHi = ext.hi + pad;
    const waterLo = water.left + hw + 1;
    const waterHi = water.right - hw - 1;
    const left = waterLo < forbLo - 0.5 ? [waterLo, forbLo] : null;
    const right = forbHi < waterHi - 0.5 ? [forbHi, waterHi] : null;
    if (!pockets) pockets = { L: left, R: right };
    else {
      pockets.L = intersectSeg(pockets.L, left);
      pockets.R = intersectSeg(pockets.R, right);
    }
  }
  if (!pockets) return null;

  const options = [];
  if (pockets.L && side <= 0) options.push(["L", pockets.L]);
  if (pockets.R && side >= 0) options.push(["R", pockets.R]);
  if (!options.length) return null;
  if (options.length === 2 && game.rng() < 0.5) options.reverse();

  const spanLo = amp * se.min;
  const spanHi = amp * se.max;
  for (const [name, seg] of options) {
    const cxLo = seg[0] - spanLo;
    const cxHi = seg[1] - spanHi;
    if (cxHi < cxLo) continue;
    const tight = game.rng() < 0.6;
    let cx;
    if (!tight) cx = cxLo + game.rng() * (cxHi - cxLo);
    else if (name === "L") cx = clamp(seg[1] - spanHi - game.rng() * 2.5, cxLo, cxHi);
    else cx = clamp(seg[0] - spanLo + game.rng() * 2.5, cxLo, cxHi);
    if (occupied(game, spawnDist, cx)) continue;
    if (!sweepClear(game, { cx, amp, freq, phase, hw, d0, d1, distAt, pad })) continue;
    return { cx };
  }
  return null;
}

function sweepClear(game, o) {
  const steps = Math.max(2, Math.ceil((o.d1 - o.d0) / STEP));
  for (let i = 0; i <= steps; i++) {
    const d = o.d0 + ((o.d1 - o.d0) * i) / steps;
    const x = o.cx + o.amp * Math.sin(d * o.freq + o.phase);
    const water = sampleAt(game, o.distAt(d));
    if (x - o.hw < water.left + 0.5 || x + o.hw > water.right - 0.5) return false;
    const ext = centerExtent(game, d - TANKER_HALF_H, d + TANKER_HALF_H);
    if (x > ext.lo - o.pad && x < ext.hi + o.pad) return false;
  }
  return true;
}

function occupied(game, dist, x) {
  for (const e of game.entities) {
    if (e.dead || e.kind === "fog") continue;
    if (Math.abs(e.spawnDist - dist) < 18 && Math.abs(e.cx - x) < 12) return true;
  }
  return false;
}

function makeHazard(game, kind, dist, p, hw, hh, side, alongK) {
  const baseAmp = (1.6 + game.rng() * 4.2) * p.amp;
  const freq = 0.02 + game.rng() * 0.035;
  const phase = game.rng() * Math.PI * 2;
  const amps = [baseAmp, baseAmp * 0.45, 0];
  for (const amp of amps) {
    const placed = tryPlace(game, {
      spawnDist: dist,
      dSpawn: game.dist,
      alongK,
      freq: amp === 0 ? 0 : freq,
      phase,
      amp,
      hw,
      hh,
      side,
    });
    if (!placed) continue;
    return {
      kind,
      spawnDist: dist,
      dSpawn: game.dist,
      alongK,
      cx: placed.cx,
      amp,
      freq: amp === 0 ? 0 : freq,
      phase,
      hw,
      hh,
      hidden: false,
      dead: false,
      near: false,
      smashed: false,
    };
  }
  return null;
}

function spawnMinePattern(game, dist, p) {
  const roll = game.rng();
  const hiddenChance = p.hidden;
  const place = (d, side) => {
    const e = makeHazard(game, "mine", d, p, MINE_R, MINE_R, side, 0);
    if (!e) return;
    e.hidden = game.rng() < hiddenChance;
    game.entities.push(e);
  };
  if (roll < 0.42) {
    place(dist, game.rng() < 0.5 ? -1 : 1);
  } else if (roll < 0.72) {
    place(dist, -1);
    place(dist, 1);
  } else {
    const side = game.rng() < 0.5 ? -1 : 1;
    place(dist, side);
    place(dist + 28, -side);
  }
}

function spawnPatrol(game, dist, p) {
  const oncoming = game.rng() < Math.min(0.55, 0.22 + p.t * 0.4);
  const alongK = oncoming ? -(0.16 + game.rng() * 0.2) : 0;
  const side = game.rng() < 0.5 ? -1 : 1;
  const e = makeHazard(game, "patrol", dist, p, PATROL_HW, PATROL_HH, side, alongK);
  if (!e) return;
  e.oncoming = oncoming;
  game.entities.push(e);
}

function spawnPickup(game, dist) {
  const c = sampleAt(game, dist).center;
  if (occupied(game, dist, c)) return;
  const water = sampleAt(game, dist);
  if (c - 6 < water.left || c + 6 > water.right) return;
  const kind = game.pickupFlip++ % 2 === 0 ? "sonar" : "shield";
  game.entities.push({
    kind,
    spawnDist: dist,
    dSpawn: game.dist,
    alongK: 0,
    cx: c,
    amp: 0,
    freq: 0,
    phase: 0,
    hw: 6,
    hh: 6,
    hidden: false,
    dead: false,
    near: false,
    smashed: false,
  });
}

function spawnFog(game, dist, p) {
  for (const e of game.entities) {
    if (e.kind === "fog" && dist < e.spawnDist + e.len + 80) return;
  }
  game.entities.push({
    kind: "fog",
    spawnDist: dist,
    dSpawn: game.dist,
    alongK: 0,
    len: 100 + game.rng() * 70 + p.t * 30,
    cx: 0,
    amp: 0,
    freq: 0,
    phase: 0,
    hw: 0,
    hh: 0,
    dead: false,
  });
}

function popup(game, label, x, y, color) {
  if (game.mode !== "play") return;
  if (game.popups.length > 10) game.popups.shift();
  game.popups.push({
    text: label,
    x: clamp(x, 8, W - 8),
    y: Math.max(20, y),
    life: 0.85,
    max: 0.85,
    color,
  });
}

function boom(game, x, y, big) {
  const colors = ["#ffe6a8", "#ff7a3c", "#fff4d2", "#c84828"];
  const n = big ? 26 : 12;
  const sp = big ? 78 : 48;
  for (let i = 0; i < n; i++) {
    const a = game.fx() * Math.PI * 2;
    const v = sp * (0.35 + game.fx());
    game.particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.28 + game.fx() * 0.4,
      max: 0.7,
      color: colors[(game.fx() * colors.length) | 0],
      s: game.fx() < 0.22 ? 2 : 1,
      grav: 0,
    });
  }
  if (game.particles.length > 170) game.particles.splice(0, game.particles.length - 170);
}

function wake(game, x, y, color, n) {
  if (game.particles.length > 150) return;
  for (let i = 0; i < n; i++) {
    game.particles.push({
      x: x + (game.fx() * 6 - 3),
      y,
      vx: (game.fx() * 2 - 1) * 8,
      vy: 16 + game.fx() * 22,
      life: 0.35 + game.fx() * 0.35,
      max: 0.7,
      color,
      s: 1,
      grav: 0,
      wake: true,
    });
  }
}

function hurt(game, kind, extra) {
  if (game.mode !== "play") return false;
  if (game.tanker.inv > 0) return false;
  game.hitInfo = { kind, time: game.time, dist: game.dist, x: game.tanker.x, zone: game.zone, ...extra };
  if (game.shield) {
    game.shield = false;
    game.tanker.inv = 0.65;
    game.shake = Math.max(game.shake, 2.4);
    game.flash = Math.max(game.flash, 0.28);
    game.events.push("break");
    boom(game, game.tanker.x, TANKER_Y, false);
    return true;
  }
  game.tanker.hull -= 1;
  game.stats.hits += 1;
  game.tanker.inv = 1.45;
  game.shake = Math.max(game.shake, 5);
  game.flash = Math.max(game.flash, 0.5);
  game.events.push("hit");
  boom(game, game.tanker.x, TANKER_Y, false);
  if (game.tanker.hull <= 0) {
    game.mode = "dead";
    game.shake = 7;
    game.flash = 0.7;
    game.events.push("die");
    boom(game, game.tanker.x, TANKER_Y, true);
    boom(game, game.tanker.x - 6, TANKER_Y + 4, true);
  }
  return true;
}

function smash(game, e, scored) {
  if (e.dead || e.kind === "fog") return;
  e.dead = true;
  const p = posOf(game, e);
  const y = screenY(game, p.dist);
  boom(game, p.x, y, e.kind === "patrol");
  if (scored && e.kind === "mine") {
    game.score += 50;
    game.stats.clears += 1;
    popup(game, "+50", p.x, y - 8, "#ffe08a");
    game.events.push("explode");
  }
}

function resolveCoast(game) {
  const span = sweptWater(game, game.dist);
  const x = game.tanker.x;
  if (x - TANKER_HALF_W < span.left) {
    game.tanker.x = span.left + TANKER_HALF_W + 1;
    hurt(game, "rock", { spanL: span.left, spanR: span.right });
  } else if (x + TANKER_HALF_W > span.right) {
    game.tanker.x = span.right - TANKER_HALF_W - 1;
    hurt(game, "rock", { spanL: span.left, spanR: span.right });
  }
}

function updateEscort(game, dt) {
  const lead = game.dist + ESCORT_LEAD;
  let best = null;
  let bestScore = Infinity;
  for (const e of game.entities) {
    if (e.kind !== "mine" || e.dead) continue;
    const p = posOf(game, e);
    const ahead = p.dist - lead;
    if (ahead < 8 || ahead > 108) continue;
    const dx = Math.abs(p.x - game.tanker.x);
    if (dx > 52) continue;
    const s = ahead + dx * 0.65;
    if (s < bestScore) {
      bestScore = s;
      best = e;
    }
  }
  let desired = game.tanker.x + Math.sin(game.time * 1.3) * 4;
  if (best) {
    const bx = posOf(game, best).x;
    desired = game.tanker.x + clamp(bx - game.tanker.x, -16, 16);
  }
  const water = sampleAt(game, lead);
  desired = clamp(desired, water.left + 8, water.right - 8);
  const k = 1 - Math.exp(-dt * 7);
  game.escort.x += (desired - game.escort.x) * k;
  game.escort.cd -= dt;
  game.escort.flash = Math.max(0, game.escort.flash - dt);
  if (best && game.escort.cd <= 0) {
    const bx = posOf(game, best).x;
    if (Math.abs(bx - game.escort.x) < 26) {
      game.shots.push({
        x: game.escort.x,
        dist: lead + 8,
        mine: best,
        age: 0,
      });
      game.escort.cd = 0.34;
      game.escort.flash = 0.08;
      game.events.push("shot");
    }
  }
}

function updateShots(game, dt) {
  const keep = [];
  for (const s of game.shots) {
    s.age += dt;
    s.dist += 220 * dt;
    if (s.mine && !s.mine.dead) {
      const p = posOf(game, s.mine);
      s.x += clamp(p.x - s.x, -170 * dt, 170 * dt);
      if (Math.abs(s.dist - p.dist) < 9 && Math.abs(s.x - p.x) < 8) {
        smash(game, s.mine, true);
        continue;
      }
    }
    if (s.age > 1.15) continue;
    if (s.dist > game.dist + TANKER_Y + 40) continue;
    keep.push(s);
  }
  game.shots = keep;
}

function updateHazards(game) {
  for (const e of game.entities) {
    if (e.dead || e.kind === "fog") continue;
    if (e.kind !== "mine" && e.kind !== "patrol") continue;
    const p = posOf(game, e);
    const yOverlap = Math.abs(p.dist - game.dist) <= TANKER_HALF_H + e.hh;
    if (!yOverlap) continue;
    const dx = Math.abs(p.x - game.tanker.x);
    const hit = TANKER_HALF_W + e.hw;
    if (dx < hit) {
      if (!e.smashed) {
        e.smashed = true;
        hurt(game, e.kind, { hx: p.x, hd: p.dist, dx });
        smash(game, e, false);
      }
    } else if (!e.near && dx < hit + NEAR) {
      e.near = true;
      if (game.mode === "play") {
        game.score += 100;
        game.stats.nears += 1;
        popup(game, "+100", p.x, screenY(game, p.dist) - 6, "#ffd86a");
        game.events.push("near");
      }
    }
  }
}

function updatePickups(game) {
  for (const e of game.entities) {
    if (e.dead) continue;
    if (e.kind !== "sonar" && e.kind !== "shield") continue;
    const p = posOf(game, e);
    if (Math.abs(p.dist - game.dist) > 14) continue;
    if (Math.abs(p.x - game.tanker.x) > 14) continue;
    e.dead = true;
    const y = screenY(game, p.dist);
    if (e.kind === "sonar") {
      game.sonar = 5;
      game.score += 25;
      popup(game, "SONAR", p.x, y - 8, "#5dffe0");
      game.events.push("sonar");
    } else if (game.shield) {
      game.score += 25;
      popup(game, "+25", p.x, y - 8, "#8ee7ff");
      game.events.push("shield");
    } else {
      game.shield = true;
      game.score += 25;
      popup(game, "SHIELD", p.x, y - 8, "#8ee7ff");
      game.events.push("shield");
    }
    boom(game, p.x, y, false);
  }
}

function cull(game) {
  const keep = [];
  for (const e of game.entities) {
    if (e.dead) continue;
    if (e.kind === "fog") {
      if (e.spawnDist + e.len < game.dist - 40) continue;
      keep.push(e);
      continue;
    }
    const p = posOf(game, e);
    if (p.dist < game.dist - 60) continue;
    keep.push(e);
  }
  game.entities = keep;
}

function updateFx(game, dt) {
  game.tanker.inv = Math.max(0, game.tanker.inv - dt);
  game.sonar = Math.max(0, game.sonar - dt);
  game.flash = Math.max(0, game.flash - dt * 1.8);
  game.banner = Math.max(0, game.banner - dt);
  game.lightning = Math.max(0, game.lightning - dt);
  game.shake = Math.max(0, game.shake - dt * 9);
  if (game.themeT < 1) game.themeT = Math.min(1, game.themeT + dt / 1.5);
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  if (game.particles.length) game.particles = game.particles.filter((p) => p.life > 0);
  for (const p of game.popups) {
    p.y -= 20 * dt;
    p.life -= dt;
  }
  if (game.popups.length) game.popups = game.popups.filter((p) => p.life > 0);
}

function advanceZone(game) {
  game.zone += 1;
  const z = game.zone;
  const t = 1 - Math.exp(-z / 6);
  game.targetSpeed = BASE_SPEED + (MAX_SPEED - BASE_SPEED) * t;
  game.targetWidth = Math.max(MIN_W, START_W - z * 5);
  game.themeFrom = game.themeTo;
  game.themeTo = z % 4;
  game.themeT = 0;
  game.banner = 2;
  game.bannerName = THEMES[z % 4].name;
  game.events.push("zone");
  game.flash = Math.max(game.flash, 0.18);
}

export function step(game, dt, input) {
  if (!(dt > 0)) return;
  game.tick += 1;
  game.time += dt;
  updateFx(game, dt);
  if (game.mode === "dead") return;
  if (game.mode !== "play" && game.mode !== "attract") return;

  boot(game);
  game.zoneTimer -= dt;
  if (game.zoneTimer <= 0) {
    game.zoneTimer += ZONE_TIME;
    advanceZone(game);
  }
  const accel = 1 - Math.exp(-dt * 0.45);
  game.speed += (game.targetSpeed - game.speed) * accel;

  const ds = game.speed * dt;
  game.dist += ds;
  if (game.mode === "play") game.score += ds;

  const dx = input?.dx || 0;
  const axis = input?.axis || 0;
  game.tanker.x += dx + axis * KEY_SPEED * dt;
  game.tanker.x = clamp(game.tanker.x, 2, W - 2);

  generate(game);
  resolveCoast(game);
  updateEscort(game, dt);
  updateShots(game, dt);
  updateHazards(game);
  updatePickups(game);
  cull(game);

  if ((game.tick & 1) === 0) {
    const foam = THEMES[game.zone % 4].foam;
    wake(game, game.tanker.x, TANKER_Y + 16, foam, 2);
    wake(game, game.escort.x, TANKER_Y - ESCORT_LEAD + 8, foam, 1);
  }
  if (game.zone % 4 === 3 && game.lightning <= 0 && game.fx() < dt * 0.18) {
    game.lightning = 0.1 + game.fx() * 0.06;
  }
}

export function autopilot(game, dt, lateral = COMFORT_LATERAL) {
  const c = sampleAt(game, game.dist).center;
  const dx = clamp(c - game.tanker.x, -lateral * dt, lateral * dt);
  return { dx, axis: 0 };
}
