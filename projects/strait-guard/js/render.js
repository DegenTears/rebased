/** Pixel renderer for the 180×320 buffer. Nearest-neighbour scale happens at blit time. */

import { hash } from "./rng.js";
import { THEMES, themeAt } from "./theme.js";
import { centerText, text, textShadow, textWidth } from "./font.js";
import {
  ESCORT_LEAD,
  H,
  TANKER_Y,
  W,
  fogAt,
  formatMeters,
  metersOf,
  posOf,
  sampleAt,
  screenY,
} from "./sim.js";

function round(n) {
  return Math.round(n);
}

function ring(ctx, x, y, r, color, alpha, squash = 0.7) {
  if (alpha <= 0.02) return;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  const steps = Math.max(8, Math.floor(r * 1.15));
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    ctx.fillRect(round(x + Math.cos(a) * r), round(y + Math.sin(a) * r * squash), 1, 1);
  }
  ctx.globalAlpha = 1;
}

function drawTanker(ctx, x, y, th, blink) {
  if (blink) return;
  const px = round(x);
  const py = round(y);
  ctx.fillStyle = "#050608";
  ctx.fillRect(px - 8, py - 16, 16, 33);
  ctx.fillRect(px - 5, py - 19, 10, 4);
  ctx.fillRect(px - 2, py - 21, 4, 2);

  ctx.fillStyle = th.hullDark;
  ctx.fillRect(px - 7, py - 15, 14, 31);
  ctx.fillStyle = th.hull;
  ctx.fillRect(px - 6, py - 17, 12, 31);
  ctx.fillRect(px - 4, py - 19, 8, 3);
  ctx.fillRect(px - 2, py - 20, 4, 2);

  ctx.fillStyle = th.deck;
  ctx.fillRect(px - 3, py - 13, 6, 22);
  ctx.fillStyle = th.hullDark;
  ctx.fillRect(px - 1, py - 11, 2, 16);

  ctx.fillStyle = th.trim;
  ctx.fillRect(px - 3, py - 8, 6, 3);
  ctx.fillRect(px - 3, py - 2, 6, 3);
  ctx.fillRect(px - 3, py + 4, 6, 3);

  ctx.fillStyle = th.hullDark;
  ctx.fillRect(px - 5, py + 8, 10, 6);
  ctx.fillStyle = th.night > 0.5 ? th.brass : "#d5e4ea";
  ctx.fillRect(px - 3, py + 9, 2, 2);
  ctx.fillRect(px + 1, py + 9, 2, 2);

  ctx.fillStyle = th.hull;
  ctx.fillRect(px - 5, py + 14, 10, 3);
  ctx.fillStyle = th.brass;
  ctx.fillRect(px - 1, py + 15, 2, 2);
}

function drawEscort(ctx, x, y, th, flash) {
  const px = round(x);
  const py = round(y);
  ctx.fillStyle = "#050608";
  ctx.fillRect(px - 5, py - 8, 10, 18);
  ctx.fillRect(px - 3, py - 12, 6, 4);
  ctx.fillRect(px - 1, py - 14, 2, 2);
  ctx.fillStyle = th.escort;
  ctx.fillRect(px - 4, py - 7, 8, 16);
  ctx.fillRect(px - 2, py - 11, 4, 4);
  ctx.fillRect(px - 1, py - 13, 2, 2);
  ctx.fillStyle = th.escortDeck;
  ctx.fillRect(px - 2, py - 4, 4, 8);
  ctx.fillStyle = th.hullDark;
  ctx.fillRect(px - 1, py - 16, 2, 4);
  if (flash > 0) {
    ctx.fillStyle = "#fff6d0";
    ctx.fillRect(px - 2, py - 19, 4, 3);
    ctx.fillRect(px - 1, py - 21, 2, 2);
  }
  ctx.fillStyle = th.brass;
  ctx.fillRect(px - 1, py - 1, 2, 2);
  if (th.night > 0.45) {
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = th.accent;
    ctx.fillRect(px - 3, py - 3, 6, 1);
    ctx.fillRect(px - 2, py - 4, 4, 1);
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = th.foam;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(px - 1, py + 9, 2, 4);
  ctx.globalAlpha = 1;
}

function drawMine(ctx, x, y, th, hidden, sonar) {
  const px = round(x);
  const py = round(y);
  const revealed = sonar && hidden;
  ctx.save();
  if (hidden && !sonar) ctx.globalAlpha = 0.42;
  const body = revealed ? th.sonar : th.mine;
  const hi = revealed ? "#f4ffff" : th.mineHi;
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillRect(px - 2, py + 4, 5, 2);
  ctx.fillStyle = body;
  ctx.fillRect(px - 2, py - 3, 5, 7);
  ctx.fillRect(px - 3, py - 2, 7, 5);
  ctx.fillStyle = hi;
  ctx.fillRect(px - 1, py - 2, 2, 2);
  ctx.fillStyle = revealed ? th.sonar : "#070808";
  ctx.fillRect(px, py - 5, 1, 2);
  ctx.fillRect(px, py + 4, 1, 2);
  ctx.fillRect(px - 5, py, 2, 1);
  ctx.fillRect(px + 4, py, 2, 1);
  ctx.restore();
}

function drawMineGhost(ctx, x, y, th) {
  const px = round(x);
  const py = round(y);
  ctx.fillStyle = "#05060a";
  ctx.fillRect(px - 4, py - 4, 9, 9);
  ctx.fillRect(px, py - 6, 1, 2);
  ctx.fillRect(px, py + 5, 1, 2);
  ctx.fillRect(px - 6, py, 2, 1);
  ctx.fillRect(px + 5, py, 2, 1);
  ctx.fillStyle = th.warn;
  ctx.fillRect(px - 3, py - 3, 7, 7);
  ctx.fillRect(px - 1, py - 5, 3, 2);
}

function drawPatrol(ctx, x, y, th, oncoming) {
  const px = round(x);
  const py = round(y);
  ctx.fillStyle = "#050608";
  ctx.fillRect(px - 5, py - 11, 10, 22);
  ctx.fillStyle = th.patrol;
  ctx.fillRect(px - 4, py - 8, 8, 16);
  const by = oncoming ? py + 8 : py - 12;
  ctx.fillRect(px - 2, by, 4, 4);
  ctx.fillRect(px - 1, by + (oncoming ? 3 : -2), 2, 2);
  ctx.fillStyle = th.patrolDeck;
  ctx.fillRect(px - 2, py - 3, 4, 7);
  ctx.fillStyle = th.trim;
  ctx.fillRect(px - 3, py + (oncoming ? 2 : -4), 6, 2);
  ctx.fillStyle = "#f7f4ea";
  ctx.fillRect(px - 1, py - 1, 2, 2);
  ctx.fillStyle = th.foam;
  ctx.globalAlpha = 0.85;
  const wy = oncoming ? py - 14 : py + 11;
  ctx.fillRect(px - 1, wy, 2, oncoming ? 3 : 5);
  ctx.globalAlpha = 1;
}

function drawPatrolGhost(ctx, x, y, th) {
  const px = round(x);
  const py = round(y);
  ctx.fillStyle = "#05060a";
  ctx.fillRect(px - 6, py - 10, 12, 20);
  ctx.fillStyle = th.warn;
  ctx.fillRect(px - 4, py - 8, 8, 16);
  ctx.fillRect(px - 2, py - 10, 4, 2);
}

function drawBuoy(ctx, x, y, th, time) {
  const px = round(x);
  const py = round(y + Math.sin(time * 3 + x) * 1);
  ctx.fillStyle = "#050608";
  ctx.fillRect(px - 4, py - 4, 8, 8);
  ctx.fillStyle = th.sonar;
  ctx.fillRect(px - 3, py - 3, 6, 6);
  ctx.fillStyle = "#062822";
  ctx.fillRect(px - 1, py - 1, 2, 2);
  ctx.fillStyle = th.brass;
  ctx.fillRect(px, py - 7, 1, 4);
  ctx.fillRect(px - 1, py - 8, 3, 2);
}

function drawCrate(ctx, x, y, th, time) {
  const px = round(x);
  const py = round(y + Math.sin(time * 2.4 + x) * 1);
  ctx.fillStyle = "#050608";
  ctx.fillRect(px - 5, py - 5, 10, 10);
  ctx.fillStyle = th.brass;
  ctx.fillRect(px - 4, py - 4, 8, 8);
  ctx.fillStyle = th.hullDark;
  ctx.fillRect(px - 2, py - 2, 4, 4);
  ctx.fillStyle = th.shield;
  ctx.fillRect(px - 1, py - 3, 2, 6);
  ctx.fillRect(px - 3, py - 1, 6, 2);
}

function drawShield(ctx, x, y, th, time) {
  const n = 16;
  for (let i = 0; i < n; i++) {
    const a = time * 2.2 + (i / n) * Math.PI * 2;
    const px = round(x + Math.cos(a) * 18);
    const py = round(y + Math.sin(a) * 20);
    ctx.fillStyle = i % 2 ? "#f4fbff" : th.shield;
    ctx.fillRect(px, py, 2, 2);
  }
}

function paintRock(ctx, x0, x1, sy, dist, th) {
  const span = x1 - x0;
  if (span <= 0) return;
  const colors = [th.rock0, th.rock0, th.rock1, th.rock1, th.rock2];
  const d = Math.floor(dist);
  let x = x0;
  while (x < x1) {
    const h = hash(d * 19 + x * 7);
    const w = Math.min(3 + (h % 4), x1 - x);
    ctx.fillStyle = colors[h % colors.length];
    ctx.fillRect(x, sy, w, 2);
    x += w;
  }
}

function drawWater(ctx, game, th) {
  for (let sy = 0; sy < H; sy += 2) {
    const dist = game.dist + (TANKER_Y - sy);
    const s = sampleAt(game, dist);
    const L = round(s.left);
    const R = round(s.right);
    const span = Math.max(0, R - L);
    const mid = (L + R) >> 1;

    if (span > 0) {
      ctx.fillStyle = th.water0;
      ctx.fillRect(L, sy, span, 2);
      if (span > 18) {
        const deep = Math.max(12, Math.min(34, (span * 0.34) | 0));
        ctx.fillStyle = th.water1;
        ctx.globalAlpha = 0.55;
        ctx.fillRect(mid - (deep >> 1), sy, deep, 2);
        ctx.fillStyle = th.water2;
        ctx.globalAlpha = 0.4;
        const core = Math.max(6, deep >> 1);
        ctx.fillRect(mid - (core >> 1), sy, core, 2);
        ctx.globalAlpha = 1;
      }
      const crest = Math.floor(dist * 0.5 + game.time * 22);
      if (crest % 17 === 0 && span > 16) {
        ctx.fillStyle = th.water1;
        ctx.globalAlpha = 0.7;
        ctx.fillRect(L + 2, sy, span - 4, 1);
        ctx.globalAlpha = 1;
      }
      if (th.storm > 0.4) {
        const wave = Math.sin(dist * 0.2 + game.time * 5);
        if (wave > 0.72 && span > 20) {
          ctx.fillStyle = th.foam;
          ctx.globalAlpha = 0.22 + th.storm * 0.15;
          ctx.fillRect(L + 5, sy, span - 10, 1);
          ctx.globalAlpha = 1;
        }
      }
      const glint = hash(Math.floor(dist + game.time * 10) * 13 + sy);
      if (glint % 11 === 0 && span > 14) {
        ctx.fillStyle = th.foam;
        ctx.globalAlpha = th.night > 0.45 ? 0.55 : 0.32;
        ctx.fillRect(L + 3 + (glint % Math.max(1, span - 8)), sy, 2, 1);
        ctx.globalAlpha = 1;
      }
    }

    paintRock(ctx, 0, L, sy, dist, th);
    paintRock(ctx, R, W, sy, dist + 19, th);

    ctx.fillStyle = th.rock2;
    ctx.fillRect(Math.max(0, L - 2), sy, 2, 2);
    ctx.fillRect(Math.min(W - 2, R), sy, 2, 2);
    ctx.fillStyle = th.foam;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(L, sy, 1, 2);
    ctx.fillRect(Math.max(L, R - 1), sy, 1, 2);
    ctx.globalAlpha = 1;
  }
}

function drawFogVeil(ctx, game, th) {
  let prev = 0;
  for (let sy = 0; sy < H; sy += 2) {
    const dist = game.dist + (TANKER_Y - sy);
    const f = fogAt(game, dist);
    if (f > 0.04) {
      const s = sampleAt(game, dist);
      const L = round(s.left);
      const R = round(s.right);
      ctx.globalAlpha = 0.28 * f;
      ctx.fillStyle = th.fog;
      if (R > L) ctx.fillRect(L, sy, R - L, 2);
      ctx.globalAlpha = 1;
      ctx.fillStyle = th.foam;
      ctx.fillRect(L - 1, sy, 2, 2);
      ctx.fillRect(R - 1, sy, 2, 2);
    }
    if (prev < 0.15 && f >= 0.15) {
      ctx.fillStyle = th.foam;
      ctx.globalAlpha = 0.85;
      const s = sampleAt(game, dist);
      ctx.fillRect(round(s.left), sy, Math.max(0, round(s.right) - round(s.left)), 1);
      ctx.globalAlpha = 1;
    }
    prev = f;
  }
}

function drawParticles(ctx, game, wakes) {
  for (const p of game.particles) {
    if (Boolean(p.wake) !== wakes) continue;
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.max));
    ctx.fillStyle = p.color;
    ctx.fillRect(round(p.x), round(p.y), p.s, p.s);
  }
  ctx.globalAlpha = 1;
}

function drawWarnings(ctx, game, th) {
  const blink = Math.floor(game.time * 7) % 2 === 0;
  if (!blink) return;
  for (const e of game.entities) {
    if (e.kind !== "patrol" || e.dead) continue;
    const p = posOf(game, e);
    const sy = screenY(game, p.dist);
    if (sy >= 18) continue;
    const x = round(Math.max(6, Math.min(W - 10, p.x)));
    ctx.fillStyle = th.warn;
    ctx.fillRect(x, 18, 3, 2);
    ctx.fillRect(x + 1, 20, 1, 2);
    const edge = p.x < W / 2 ? 3 : W - 8;
    ctx.fillRect(edge, 18, 5, 2);
    ctx.fillRect(edge + 1, 20, 3, 2);
    ctx.fillRect(edge + 2, 22, 1, 2);
  }
}

function drawRain(ctx, game, th) {
  if (th.storm < 0.35) return;
  ctx.fillStyle = th.foam;
  ctx.globalAlpha = 0.35 + th.storm * 0.4;
  const t = game.time * 140;
  for (let i = 0; i < 64; i++) {
    const x = hash(i * 17) % W;
    const y = (hash(i * 91) + t * (0.7 + (i % 5) * 0.08)) % (H + 8);
    ctx.fillRect(x, y, 1, 3);
  }
  ctx.globalAlpha = 1;
}

function drawBolt(ctx, game) {
  if (game.lightning <= 0.02) return;
  ctx.globalAlpha = Math.min(0.55, game.lightning * 2.2);
  ctx.fillStyle = "#eef6ff";
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#ffffff";
  let x = 30 + (hash(game.tick) % (W - 60));
  let y = 0;
  for (let i = 0; i < 8; i++) {
    const h = 10 + (hash(game.tick + i * 13) % 18);
    ctx.fillRect(x, y, 2, h);
    x += (hash(game.tick + i) % 2 === 0 ? -8 : 8);
    x = Math.max(8, Math.min(W - 10, x));
    y += h - 2;
    if (y > 90) break;
  }
}

function drawGulls(ctx, game, th) {
  if (th.gull < 0.4) return;
  ctx.fillStyle = th.foam;
  for (let i = 0; i < 3; i++) {
    const x = round(((game.time * (18 + i * 6) + i * 70) % (W + 24)) - 12);
    const y = 36 + i * 16 + Math.sin(game.time * 2 + i) * 2;
    const wing = Math.floor(game.time * 6 + i) % 2;
    ctx.fillRect(x, y, 2, 1);
    ctx.fillRect(x - 2, y - wing, 2, 1);
    ctx.fillRect(x + 2, y - wing, 2, 1);
  }
}

function drawDust(ctx, game, th) {
  if (th.dust < 0.4) return;
  ctx.fillStyle = th.rock2;
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < 18; i++) {
    const x = (hash(i * 29) + game.time * 12) % W;
    const y = 24 + (hash(i * 11) % 70);
    ctx.fillRect(x, y, 2, 1);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, game, th) {
  const score = String(Math.floor(game.score));
  textShadow(ctx, score, 3, 3, th.hud, 1);

  const cd = String(Math.ceil(Math.max(0, game.zoneTimer)));
  const cdColor = game.zoneTimer <= 5 ? th.bad : th.accent;
  const cdw = textWidth(cd, 1);
  textShadow(ctx, cd, W - 12 - cdw, 3, cdColor, 1);
  const next = THEMES[(game.zone + 1) % 4];
  ctx.fillStyle = next.rock2;
  ctx.fillRect(W - 8, 3, 4, 5);
  ctx.fillStyle = "#050608";
  ctx.fillRect(W - 9, 2, 6, 7);
  ctx.fillStyle = next.accent;
  ctx.fillRect(W - 8, 3, 4, 5);

  for (let i = 0; i < 3; i++) {
    const on = i < game.tanker.hull;
    ctx.fillStyle = "#050608";
    ctx.fillRect(2 + i * 8, 11, 6, 5);
    ctx.fillStyle = on ? (game.tanker.hull === 1 ? th.bad : th.trim) : "#2a2420";
    ctx.fillRect(3 + i * 8, 12, 4, 3);
  }
  const dist = formatMeters(metersOf(game.dist));
  const dw = textWidth(dist, 1);
  textShadow(ctx, dist, W - 4 - dw, 12, th.hud, 1);

  let ix = 4;
  const iy = H - 10;
  if (game.sonar > 0) {
    ctx.fillStyle = th.sonar;
    ctx.fillRect(ix, iy, 5, 5);
    ctx.fillStyle = "#062822";
    ctx.fillRect(ix + 2, iy + 2, 1, 1);
    text(ctx, String(Math.ceil(game.sonar)), ix + 7, iy, th.sonar, 1);
    ix += 22;
  }
  if (game.shield) {
    ctx.fillStyle = th.shield;
    ctx.fillRect(ix, iy, 5, 5);
    ctx.fillStyle = "#f4fbff";
    ctx.fillRect(ix + 2, iy - 1, 1, 7);
    ctx.fillRect(ix - 1, iy + 2, 7, 1);
  }
}

function bannerAlpha(b) {
  if (b <= 0) return 0;
  const fin = Math.min(1, (2 - b) / 0.25);
  const fout = Math.min(1, b / 0.4);
  return Math.max(0, Math.min(fin, fout));
}

function drawBanner(ctx, game, th) {
  const a = bannerAlpha(game.banner);
  if (a <= 0) return;
  const name = game.bannerName || "";
  const scale = 2;
  const tw = textWidth(name, scale);
  const x = Math.round((W - tw) / 2);
  ctx.globalAlpha = a * 0.72;
  ctx.fillStyle = "#05080c";
  ctx.fillRect(x - 6, 24, tw + 12, 16);
  ctx.globalAlpha = a;
  textShadow(ctx, name, x, 27, th.accent, scale);
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, game) {
  for (const p of game.popups) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    const tw = textWidth(p.text, 1);
    textShadow(ctx, p.text, round(p.x - tw / 2), round(p.y), p.color, 1);
  }
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, game, ui, th) {
  ctx.fillStyle = "rgba(4,8,12,0.42)";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(5,10,14,0.78)";
  ctx.fillRect(10, 78, W - 20, 128);
  ctx.fillStyle = th.accent;
  ctx.fillRect(28, 136, W - 56, 1);

  centerText(ctx, "VESPER", 90, th.hud, 3);
  centerText(ctx, "STRAIT", 112, th.accent, 3);
  centerText(ctx, "DRAG TO STEER", 148, th.hud, 1);
  const pulse = Math.floor(game.time * 2) % 2 === 0;
  centerText(ctx, "TAP TO BEGIN", 166, pulse ? th.accent : th.foam, 1);
  if (ui.best > 0) {
    centerText(ctx, "BEST " + ui.best, 186, th.foam, 1);
  }
}

function drawOver(ctx, game, ui, th) {
  ctx.fillStyle = "rgba(5,7,10,0.78)";
  ctx.fillRect(0, 0, W, H);
  centerText(ctx, "HULL LOST", 46, th.bad, 2);
  centerText(ctx, String(Math.floor(game.score)), 74, th.hud, 2);
  centerText(ctx, formatMeters(metersOf(game.dist)), 98, th.accent, 1);

  const board = ui.board;
  let y = 118;
  if (board && board.rank === 0) {
    centerText(ctx, "NEW BEST", y, th.accent, 1);
    y += 14;
  } else if (board && board.rank > 0) {
    centerText(ctx, "RANK " + (board.rank + 1), y, th.accent, 1);
    y += 14;
  }
  centerText(ctx, "TOP RUNS", y, th.foam, 1);
  y += 12;
  const top = board?.top || [];
  if (!top.length) {
    centerText(ctx, "NONE YET", y, th.hud, 1);
  } else {
    for (let i = 0; i < top.length; i++) {
      const row = top[i];
      const col = board && board.rank === i ? th.accent : th.hud;
      const line = i + 1 + " " + row.score + " " + formatMeters(row.meters);
      centerText(ctx, line, y, col, 1);
      y += 11;
    }
  }
  const pulse = Math.floor(game.time * 2) % 2 === 0;
  centerText(ctx, "TAP TO RETRY", 268, pulse ? th.accent : th.foam, 1);
}

function drawVignette(ctx, game) {
  if (game.mode === "play" && game.tanker.hull === 1) {
    ctx.fillStyle = "rgba(140,24,16,0.28)";
    ctx.fillRect(0, H - 28, W, 28);
    ctx.fillRect(0, 0, W, 10);
  }
}

export function render(ctx, game, ui) {
  const th = themeAt(game);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = th.rock0;
  ctx.fillRect(0, 0, W, H);

  drawWater(ctx, game, th);
  drawParticles(ctx, game, true);

  const sonarOn = game.sonar > 0;
  for (const e of game.entities) {
    if (e.dead) continue;
    if (e.kind === "fog") continue;
    const p = posOf(game, e);
    const y = screenY(game, p.dist);
    if (y < -20 || y > H + 20) continue;
    const inFog = fogAt(game, p.dist) > 0.45;
    if (e.kind === "mine") {
      if (inFog) drawMineGhost(ctx, p.x, y, th);
      else drawMine(ctx, p.x, y, th, e.hidden, sonarOn);
    } else if (e.kind === "patrol") {
      if (inFog) drawPatrolGhost(ctx, p.x, y, th);
      else drawPatrol(ctx, p.x, y, th, e.oncoming);
    } else if (e.kind === "sonar") drawBuoy(ctx, p.x, y, th, game.time);
    else if (e.kind === "shield") drawCrate(ctx, p.x, y, th, game.time);
  }

  drawFogVeil(ctx, game, th);

  for (const e of game.entities) {
    if (e.dead || (e.kind !== "sonar" && e.kind !== "shield")) continue;
    const p = posOf(game, e);
    if (fogAt(game, p.dist) < 0.35) continue;
    const y = screenY(game, p.dist);
    if (y < -20 || y > H + 20) continue;
    if (e.kind === "sonar") drawBuoy(ctx, p.x, y, th, game.time);
    else drawCrate(ctx, p.x, y, th, game.time);
  }

  for (const e of game.entities) {
    if (e.dead || (e.kind !== "mine" && e.kind !== "patrol")) continue;
    const p = posOf(game, e);
    if (fogAt(game, p.dist) <= 0.45) continue;
    const y = screenY(game, p.dist);
    if (y < -20 || y > H + 20) continue;
    if (e.kind === "mine") drawMineGhost(ctx, p.x, y, th);
    else drawPatrolGhost(ctx, p.x, y, th);
  }

  const blink = game.tanker.inv > 0 && Math.floor(game.time * 16) % 2 === 0;
  drawEscort(ctx, game.escort.x, TANKER_Y - ESCORT_LEAD, th, game.escort.flash);
  if (game.shield && game.mode !== "dead") drawShield(ctx, game.tanker.x, TANKER_Y, th, game.time);
  drawTanker(ctx, game.tanker.x, TANKER_Y, th, game.mode === "play" && blink);

  for (const s of game.shots) {
    const y = screenY(game, s.dist);
    ctx.fillStyle = "#fff6d0";
    ctx.fillRect(round(s.x) - 1, round(y) - 3, 2, 5);
    ctx.fillStyle = th.brass;
    ctx.fillRect(round(s.x), round(y) - 1, 1, 2);
  }

  if (sonarOn) {
    const cyc = (game.time * 0.85) % 1;
    ring(ctx, game.tanker.x, TANKER_Y, 10 + cyc * 40, th.sonar, (1 - cyc) * 0.9, 0.72);
  }

  drawParticles(ctx, game, false);
  drawGulls(ctx, game, th);
  drawDust(ctx, game, th);
  drawRain(ctx, game, th);
  if (!ui.reduce) drawBolt(ctx, game);

  if (game.mode === "play") {
    drawWarnings(ctx, game, th);
    if (game.flash > 0 && !ui.reduce) {
      ctx.globalAlpha = Math.min(0.4, game.flash);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    drawVignette(ctx, game);
    drawHud(ctx, game, th);
    drawPopups(ctx, game);
    drawBanner(ctx, game, th);
  } else if (game.mode === "attract") {
    drawTitle(ctx, game, ui, th);
  } else if (game.mode === "dead") {
    if (game.flash > 0) {
      ctx.globalAlpha = Math.min(0.35, game.flash) * (ui.reduce ? 0.3 : 1);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    drawOver(ctx, game, ui, th);
  }

  return th;
}

export function backdrop(game) {
  return themeAt(game).rock0;
}
