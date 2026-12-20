/** Input, loop, high scores, and crisp blit of the low-res buffer. */

import { createAudio } from "./audio.js";
import { render } from "./render.js";
import { H, W, autopilot, begin, createGame, metersOf, step } from "./sim.js";

const canvas = document.getElementById("c");
const muteBtn = document.getElementById("mute");
const screen = canvas.getContext("2d");
const buffer = document.createElement("canvas");
buffer.width = W;
buffer.height = H;
const bctx = buffer.getContext("2d");

const audio = createAudio();
const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

const SCORE_KEY = "vesper-strait-scores-v1";

function loadScores() {
  try {
    const raw = localStorage.getItem(SCORE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((row) => row && Number.isFinite(row.score))
      .slice(0, 5);
  } catch {
    return [];
  }
}

function commitScore(game) {
  const entry = {
    score: Math.floor(game.score),
    meters: metersOf(game.dist),
    id: `${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
  };
  const all = loadScores();
  all.push(entry);
  all.sort((a, b) => b.score - a.score || b.meters - a.meters);
  const top = all.slice(0, 5);
  try {
    localStorage.setItem(SCORE_KEY, JSON.stringify(top));
  } catch {
    /* storage blocked */
  }
  const rank = top.findIndex((row) => row.id === entry.id);
  return { top, rank, entry };
}

let best = loadScores()[0]?.score || 0;
let game = createGame((Date.now() ^ (Math.random() * 0x100000000)) >>> 0);
game.mode = "attract";

let view = { scale: 2, dpr: 1, ox: 0, oy: 0, cssW: W, cssH: H };
const keys = { l: false, r: false };
let dragId = null;
let dragX = 0;
let pendingDx = 0;
let restartArmed = true;
let fatal = null;

function layout() {
  const vv = window.visualViewport;
  const cssW = vv?.width || window.innerWidth;
  const cssH = vv?.height || window.innerHeight;
  const fit = Math.min(cssW / W, cssH / H);
  let scale = Math.floor(fit);
  if (scale < 1 || scale < fit * 0.9) scale = fit;
  const viewW = W * scale;
  const viewH = H * scale;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.max(1, Math.round(cssW * dpr));
  canvas.height = Math.max(1, Math.round(cssH * dpr));
  canvas.style.width = cssW + "px";
  canvas.style.height = cssH + "px";
  view = { scale, dpr, ox: (cssW - viewW) / 2, oy: (cssH - viewH) / 2, cssW, cssH };
  screen.imageSmoothingEnabled = false;
}

function syncMute() {
  muteBtn.classList.toggle("is-muted", audio.muted);
  muteBtn.setAttribute("aria-pressed", audio.muted ? "true" : "false");
  muteBtn.setAttribute("aria-label", audio.muted ? "Unmute sound" : "Mute sound");
}

function syncChrome() {
  const show = game.mode !== "play";
  muteBtn.hidden = !show;
  if (!show) return;
  muteBtn.style.left = `${view.ox + view.scale * W - 54}px`;
  muteBtn.style.top = `${view.oy + 12}px`;
}

function startRun() {
  game = createGame((Date.now() ^ (Math.random() * 0x100000000)) >>> 0);
  begin(game);
  audio.setZone(0);
  restartArmed = false;
}

function vibrate(pattern) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* unsupported */
  }
}

function blit() {
  screen.imageSmoothingEnabled = false;
  screen.fillStyle = "#04070a";
  screen.fillRect(0, 0, canvas.width, canvas.height);
  let jx = 0;
  let jy = 0;
  if (game.mode === "play" && game.shake > 0.25 && !reduce) {
    const mag = Math.min(3, Math.ceil(game.shake));
    jx = (Math.floor(Math.random() * 3) - 1) * mag;
    jy = (Math.floor(Math.random() * 3) - 1) * mag;
  }
  screen.drawImage(
    buffer,
    (view.ox + jx * view.scale) * view.dpr,
    (view.oy + jy * view.scale) * view.dpr,
    W * view.scale * view.dpr,
    H * view.scale * view.dpr,
  );
}

muteBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  audio.unlock();
  audio.toggle();
  syncMute();
});

canvas.addEventListener("pointerdown", (e) => {
  if (e.target !== canvas) return;
  e.preventDefault();
  audio.unlock();
  if (game.mode === "attract") {
    startRun();
    dragId = e.pointerId;
    dragX = e.clientX;
    canvas.setPointerCapture?.(e.pointerId);
    return;
  }
  if (game.mode === "dead") {
    if (restartArmed) startRun();
    dragId = e.pointerId;
    dragX = e.clientX;
    canvas.setPointerCapture?.(e.pointerId);
    return;
  }
  if (dragId != null) return;
  dragId = e.pointerId;
  dragX = e.clientX;
  canvas.setPointerCapture?.(e.pointerId);
});

canvas.addEventListener("pointermove", (e) => {
  if (e.pointerId !== dragId || game.mode !== "play") return;
  const dx = (e.clientX - dragX) / view.scale;
  pendingDx += dx;
  dragX = e.clientX;
});

function endDrag(e) {
  if (e.pointerId !== dragId) return;
  dragId = null;
  if (game.mode === "dead") restartArmed = true;
}

canvas.addEventListener("pointerup", endDrag);
canvas.addEventListener("pointercancel", endDrag);

window.addEventListener("keydown", (e) => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(e.code)) e.preventDefault();
  if (e.code === "ArrowLeft" || e.code === "KeyA") keys.l = true;
  if (e.code === "ArrowRight" || e.code === "KeyD") keys.r = true;
  if ((e.code === "Enter" || e.code === "Space") && game.mode !== "play") {
    audio.unlock();
    if (game.mode === "dead" && !restartArmed) return;
    startRun();
  }
  if (e.code === "KeyM" && game.mode !== "play") {
    audio.unlock();
    audio.toggle();
    syncMute();
  }
});

window.addEventListener("keyup", (e) => {
  if (e.code === "ArrowLeft" || e.code === "KeyA") keys.l = false;
  if (e.code === "ArrowRight" || e.code === "KeyD") keys.r = false;
});

window.addEventListener("blur", () => {
  keys.l = false;
  keys.r = false;
  dragId = null;
});

document.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });
document.addEventListener("gesturestart", (e) => e.preventDefault());
window.addEventListener("resize", layout);
window.visualViewport?.addEventListener("resize", layout);
window.visualViewport?.addEventListener("scroll", layout);

let last = performance.now();
function frame(now) {
  try {
    let dt = (now - last) / 1000;
    last = now;
    if (document.hidden) dt = 0;
    else if (dt > 0.05) dt = 0.05;

    let input;
    if (game.mode === "attract") input = autopilot(game, dt || 1 / 60);
    else {
      const axis = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
      input = { dx: pendingDx, axis };
      pendingDx = 0;
    }
    if (dt > 0 && !window.__vesperFreeze) step(game, dt, input);

    if (game.mode === "play" || game.mode === "dead") {
      for (const ev of game.events) {
        audio.sfx(ev);
        if (ev === "zone") audio.setZone(game.zone);
        if (ev === "hit") vibrate(38);
        if (ev === "die" && !game.board) {
          game.board = commitScore(game);
          best = Math.max(best, game.board.top[0]?.score || 0);
          restartArmed = dragId == null;
          vibrate([28, 36, 36, 36, 80]);
        }
      }
    }
    game.events.length = 0;

    const th = render(bctx, game, { best, board: game.board, reduce });
    blit();
    syncChrome();
  } catch (err) {
    fatal = err;
    console.error(err);
    screen.fillStyle = "#14080c";
    screen.fillRect(0, 0, canvas.width, canvas.height);
    screen.fillStyle = "#ffd0cc";
    screen.font = "16px sans-serif";
    screen.fillText("Something broke. Reload to sail again.", 24, 48);
    return;
  }
  if (!fatal) requestAnimationFrame(frame);
}

layout();
syncMute();
requestAnimationFrame(frame);

window.__vesper = {
  get game() {
    return game;
  },
  step,
  autopilot,
  audio,
};
