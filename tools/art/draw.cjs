// Small drawing helpers shared by every KernelCraft sprite.
const { P, OUT_LIT, OUT_SHADE } = require("./palette.cjs");

/** A sprite buffer whose drawing coordinates are room coordinates. */
function sprite(x, y, w, h) {
  const b = new P.Buf(w, h);
  b.ox = x;
  b.oy = y;
  return b;
}

const fill = (b, x, y, w, h, c) => b.rect(x, y, x + w, y + h, c);
const hline = (b, x, y, w, c) => b.rect(x, y, x + w, y + 1, c);
const vline = (b, x, y, h, c) => b.rect(x, y, x + 1, y + h, c);

/**
 * Textured fill: every pixel gets ramp[base + k], k in [-spread, spread],
 * from stretched smooth noise (wood grain when sy >> sx). Bands are flat and
 * only the strip where two bands meet is dithered.
 * light(x, y) may return an extra offset in ramp steps (e.g. window light).
 */
function tex(b, x, y, w, h, ramp, base, o = {}) {
  const sx = o.sx ?? 0.05, sy = o.sy ?? 0.45, seed = o.seed ?? 1, spread = o.spread ?? 1;
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++) {
      if (o.mask && !o.mask(xx, yy)) continue;
      let v = P.clamp((P.fbm(xx * sx, yy * sy, 3, seed) - 0.32) / 0.36);
      if (o.light) v = P.clamp(v + o.light(xx, yy) / (2 * spread + 1));
      const k = P.band(v, 2 * spread + 1, xx, yy, 0.3) - spread;
      b.pset(xx, yy, ramp[P.clamp(base + k, 0, ramp.length - 1)]);
    }
}

/** Value field -> ramp indices lo..hi with dither only at band edges. */
function shadeField(b, x, y, w, h, ramp, lo, hi, fn, mask) {
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++) {
      if (mask && !mask(xx, yy)) continue;
      const v = fn(xx, yy);
      if (v == null) continue;
      b.pset(xx, yy, ramp[lo + P.band(v, hi - lo + 1, xx, yy, 0.3)]);
    }
}

/** Ellipse mask test. */
const inEll = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

function ellipse(b, cx, cy, rx, ry, c) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) if (inEll(x + 0.5, y + 0.5, cx + 0.5, cy + 0.5, rx, ry)) b.pset(x, y, c);
}

/** One-pixel line with no L-corners (pixel perfect). */
function pline(b, x0, y0, x1, y1, c) {
  const pts = [];
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= n; i++) pts.push([Math.round(x0 + ((x1 - x0) * i) / (n || 1)), Math.round(y0 + ((y1 - y0) * i) / (n || 1))]);
  pts.forEach(([x, y]) => b.pset(x, y, c));
}

/** Two-tone selective outline shared by all sprites. Grows the sprite by 1px each side. */
function outline(b) {
  const o = P.selout(b, OUT_LIT, OUT_SHADE);
  o.ox = b.ox - 1;
  o.oy = b.oy - 1;
  return o;
}

/** Draw sprite s into b at its own world offset. */
function stamp(b, s) {
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++) {
      const c = s.px[y * s.w + x];
      if (c >>> 24) b.pset(x + s.ox, y + s.oy, c);
    }
}

/** Glyph-map drawing: rows of chars, map char -> color. '.' = skip. */
function glyph(b, x, y, rows, map) {
  rows.forEach((row, j) => [...row].forEach((ch, i) => map[ch] !== undefined && b.pset(x + i, y + j, map[ch])));
}

/** Copy of a buffer with alpha multiplied per band (for glow layers). */
function withAlpha(c, a) {
  return ((Math.round(a * 255) << 24) | (c & 0xffffff)) >>> 0;
}

module.exports = { P, sprite, fill, hline, vline, tex, shadeField, inEll, ellipse, pline, outline, stamp, glyph, withAlpha };
