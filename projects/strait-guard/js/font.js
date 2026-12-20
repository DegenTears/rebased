/** 3x5 pixel glyphs. Original, drawn as filled rectangles. */

const G = {
  " ": ["000", "000", "000", "000", "000"],
  "0": ["111", "101", "101", "101", "111"],
  "1": ["010", "110", "010", "010", "111"],
  "2": ["111", "001", "111", "100", "111"],
  "3": ["111", "001", "111", "001", "111"],
  "4": ["101", "101", "111", "001", "001"],
  "5": ["111", "100", "111", "001", "111"],
  "6": ["111", "100", "111", "101", "111"],
  "7": ["111", "001", "010", "010", "010"],
  "8": ["111", "101", "111", "101", "111"],
  "9": ["111", "101", "111", "001", "111"],
  A: ["010", "101", "111", "101", "101"],
  B: ["110", "101", "110", "101", "110"],
  C: ["111", "100", "100", "100", "111"],
  D: ["110", "101", "101", "101", "110"],
  E: ["111", "100", "110", "100", "111"],
  F: ["111", "100", "110", "100", "100"],
  G: ["111", "100", "101", "101", "111"],
  H: ["101", "101", "111", "101", "101"],
  I: ["111", "010", "010", "010", "111"],
  J: ["001", "001", "001", "101", "010"],
  K: ["101", "101", "110", "101", "101"],
  L: ["100", "100", "100", "100", "111"],
  M: ["10101", "11111", "10101", "10101", "10101"],
  N: ["110", "101", "101", "101", "101"],
  O: ["111", "101", "101", "101", "111"],
  P: ["111", "101", "111", "100", "100"],
  Q: ["111", "101", "101", "111", "001"],
  R: ["110", "101", "110", "101", "101"],
  S: ["111", "100", "111", "001", "111"],
  T: ["111", "010", "010", "010", "010"],
  U: ["101", "101", "101", "101", "111"],
  V: ["101", "101", "101", "101", "010"],
  W: ["10101", "10101", "10101", "11111", "10101"],
  X: ["101", "101", "010", "101", "101"],
  Y: ["101", "101", "010", "010", "010"],
  Z: ["111", "001", "010", "100", "111"],
  "+": ["000", "010", "111", "010", "000"],
  ".": ["000", "000", "000", "000", "010"],
  "-": ["000", "000", "111", "000", "000"],
  "!": ["010", "010", "010", "000", "010"],
};

function glyph(ch) {
  return G[ch] || G[" "];
}

export function textWidth(str, scale = 1) {
  const s = String(str).toUpperCase();
  if (!s.length) return 0;
  let w = 0;
  for (let i = 0; i < s.length; i++) {
    w += glyph(s[i])[0].length * scale;
    if (i !== s.length - 1) w += scale;
  }
  return w;
}

export function text(ctx, str, x, y, color, scale = 1) {
  const s = String(str).toUpperCase();
  ctx.fillStyle = color;
  let cx = x;
  for (let i = 0; i < s.length; i++) {
    const g = glyph(s[i]);
    for (let r = 0; r < g.length; r++) {
      const row = g[r];
      for (let c = 0; c < row.length; c++) {
        if (row[c] === "1") ctx.fillRect(cx + c * scale, y + r * scale, scale, scale);
      }
    }
    cx += g[0].length * scale + scale;
  }
  return cx;
}

export function textShadow(ctx, str, x, y, color, scale = 1, shadow = "rgba(0,0,0,0.8)") {
  text(ctx, str, x + scale, y + scale, shadow, scale);
  return text(ctx, str, x, y, color, scale);
}

export function centerText(ctx, str, y, color, scale = 1, shadow = true) {
  const w = textWidth(str, scale);
  const x = Math.round((ctx.canvas.width - w) / 2);
  if (shadow) textShadow(ctx, str, x, y, color, scale);
  else text(ctx, str, x, y, color, scale);
  return x;
}
