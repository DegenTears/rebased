/**
 * The guaranteed path is the channel center, tracked at a comfortable
 * lateral speed. A follower on that path must never take a hit, and every
 * coast sample must stay wide enough to pass.
 */

import {
  BASE_SPEED,
  COMFORT_LATERAL,
  MAX_SPEED,
  MIN_W,
  START_W,
  TANKER_HALF_H,
  TANKER_HALF_W,
  W,
  autopilot,
  begin,
  createGame,
  posOf,
  sampleAt,
  step,
  sweptWater,
} from "../js/sim.js";

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function snapInput(game, dt) {
  const accel = 1 - Math.exp(-dt * 0.45);
  const speed = game.speed + (game.targetSpeed - game.speed) * accel;
  const next = game.dist + speed * dt;
  const c = sampleAt(game, next).center;
  return { dx: c - game.tanker.x, axis: 0 };
}

function clearance(game) {
  const span = sweptWater(game, game.dist);
  let minC = Math.min(
    game.tanker.x - TANKER_HALF_W - span.left,
    span.right - (game.tanker.x + TANKER_HALF_W),
  );
  for (const e of game.entities) {
    if (e.dead || (e.kind !== "mine" && e.kind !== "patrol")) continue;
    const p = posOf(game, e);
    if (Math.abs(p.dist - game.dist) > TANKER_HALF_H + e.hh) continue;
    const dx = Math.abs(p.x - game.tanker.x) - TANKER_HALF_W - e.hw;
    if (dx < minC) minC = dx;
  }
  return minC;
}

function checkChannel(game) {
  for (let i = 0; i < game.samples.length; i += 8) {
    const s = game.samples[i];
    const width = s.right - s.left;
    if (width < MIN_W - 0.2) {
      throw new Error(`channel ${width.toFixed(2)} < ${MIN_W} at sample ${i}`);
    }
    if (s.left < 2 || s.right > W - 2) {
      throw new Error(`coast left the screen (${s.left.toFixed(1)}, ${s.right.toFixed(1)})`);
    }
  }
}

function run(seed, seconds, dt, driver, label) {
  const game = createGame(seed);
  begin(game);
  let minC = Infinity;
  let sawMine = false;
  let sawPatrol = false;
  let sawFog = false;
  let sawHidden = false;
  let sawPickup = false;
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) {
    const input = driver(game, dt);
    step(game, dt, input);
    if (game.mode !== "play" || game.tanker.hull < 3) {
      const info = game.hitInfo ? JSON.stringify(game.hitInfo) : "none";
      throw new Error(
        `${label} seed ${seed} died at t=${game.time.toFixed(2)}s dist=${game.dist.toFixed(0)} zone=${game.zone} hull=${game.tanker.hull} hit=${info}`,
      );
    }
    const c = clearance(game);
    if (c < minC) minC = c;
    for (const e of game.entities) {
      if (e.kind === "mine") sawMine = true;
      if (e.kind === "patrol") sawPatrol = true;
      if (e.kind === "fog") sawFog = true;
      if (e.hidden) sawHidden = true;
      if (e.kind === "sonar" || e.kind === "shield") sawPickup = true;
    }
    if (i % 120 === 0) checkChannel(game);
  }
  checkChannel(game);
  assert(game.targetWidth >= MIN_W - 0.01, "width target under cap");
  assert(game.speed <= MAX_SPEED + 0.05, "speed over cap");
  assert(minC >= 1, `${label} seed ${seed} clearance ${minC.toFixed(2)} < 1`);
  return { game, minC, sawMine, sawPatrol, sawFog, sawHidden, sawPickup };
}

function testZones() {
  const game = createGame(3);
  begin(game);
  const dt = 1 / 60;
  while (game.time < 19) step(game, dt, autopilot(game, dt));
  assert(game.zone === 0, `zone advanced early (${game.zone})`);
  while (game.time < 20.15) step(game, dt, autopilot(game, dt));
  assert(game.zone === 1, `expected zone 1 at 20s, got ${game.zone}`);
  assert(game.bannerName === "SAND REEF", game.bannerName);
  assert(game.targetWidth === START_W - 5, `width ${game.targetWidth}`);
  while (game.time < 40.2) step(game, dt, autopilot(game, dt));
  assert(game.zone === 2, `expected night at 40s, got ${game.zone}`);
  while (game.time < 80.3) step(game, dt, autopilot(game, dt));
  assert(game.zone === 4, `expected loop into gale cycle, got ${game.zone}`);
  assert(Math.abs(game.speed - BASE_SPEED) > 4, "speed should have climbed");
}

function testDamage() {
  const wall = createGame(11);
  begin(wall);
  wall.tanker.x = 2;
  step(wall, 1 / 60, { dx: 0, axis: 0 });
  assert(wall.tanker.hull === 2, `wall hit hull ${wall.tanker.hull}`);
  assert(wall.tanker.inv > 0, "no invuln after hit");

  const shield = createGame(12);
  begin(shield);
  shield.shield = true;
  shield.tanker.x = 2;
  step(shield, 1 / 60, { dx: 0, axis: 0 });
  assert(shield.tanker.hull === 3, "shield should absorb the hit");
  assert(shield.shield === false, "shield should break");

  const mine = createGame(13);
  begin(mine);
  mine.entities.push({
    kind: "mine",
    spawnDist: mine.dist + 1,
    dSpawn: mine.dist,
    alongK: 0,
    cx: mine.tanker.x,
    amp: 0,
    freq: 0,
    phase: 0,
    hw: 4,
    hh: 4,
    hidden: true,
    dead: false,
    near: false,
    smashed: false,
  });
  step(mine, 1 / 60, { dx: 0, axis: 0 });
  assert(mine.tanker.hull === 2, "centered mine should hit");

  const sonar = createGame(14);
  begin(sonar);
  sonar.sonar = 5;
  const dt = 1 / 60;
  for (let i = 0; i < 4.9 * 60; i++) step(sonar, dt, autopilot(sonar, dt));
  assert(sonar.sonar > 0, "sonar ended early");
  for (let i = 0; i < 30; i++) step(sonar, dt, autopilot(sonar, dt));
  assert(sonar.sonar <= 0, "sonar lasted too long");
}

function testCoarseStep() {
  run(42, 90, 1 / 30, (g, dt) => autopilot(g, dt, COMFORT_LATERAL), "coarse");
}

const seeds = [1, 7, 99];
for (const seed of seeds) {
  const snap = run(seed, 150, 1 / 60, snapInput, "snap");
  const comfort = run(seed + 1000, 150, 1 / 60, (g, dt) => autopilot(g, dt), "comfort");
  for (const result of [snap, comfort]) {
    assert(result.sawMine, `seed ${seed} spawned no mines`);
    assert(result.sawPatrol, `seed ${seed} spawned no patrols`);
    assert(result.sawFog, `seed ${seed} spawned no fog`);
    assert(result.sawHidden, `seed ${seed} spawned no hidden mines`);
    assert(result.sawPickup, `seed ${seed} spawned no pickups`);
  }
  console.log(
    `seed ${seed} snap clear ${snap.minC.toFixed(2)} comfort clear ${comfort.minC.toFixed(2)} ` +
      `clears ${comfort.game.stats.clears} nears ${comfort.game.stats.nears} ` +
      `dist ${comfort.game.dist.toFixed(0)} zone ${comfort.game.zone} speed ${comfort.game.speed.toFixed(1)} ` +
      `width ${comfort.game.targetWidth}`,
  );
  assert(comfort.game.stats.clears > 0, `escort never cleared a mine on seed ${seed}`);
  assert(comfort.game.zone >= 7, `difficulty did not advance (${comfort.game.zone})`);
  assert(comfort.game.targetWidth === MIN_W, "narrowing did not reach the cap");
}

testZones();
testDamage();
testCoarseStep();

const marathon = run(123456, 240, 1 / 60, (g, dt) => autopilot(g, dt), "marathon");
console.log(
  `marathon clear ${marathon.minC.toFixed(2)} hull ${marathon.game.tanker.hull} ` +
    `dist ${marathon.game.dist.toFixed(0)} zone ${marathon.game.zone} clears ${marathon.game.stats.clears}`,
);
assert(marathon.game.targetWidth === MIN_W, "marathon width");
assert(marathon.game.speed > 60, "marathon speed");
console.log("fairness ok");
