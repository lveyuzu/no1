// Furniture and props of the workshop. Each function returns an outlined sprite
// whose ox/oy are its room position. Light comes from the window (top left).
const { R } = require("./palette.cjs");
const { P, sprite, fill, hline, vline, tex, ellipse, pline, glyph, outline } = require("./draw.cjs");

/** A book spine standing on a shelf. */
function book(b, x, bottom, w, h, ramp, opt = {}) {
  const top = bottom - h;
  fill(b, x, top, w, h, ramp[3]);
  vline(b, x, top, h, ramp[4]);
  if (w > 2) vline(b, x + w - 1, top, h, ramp[2]);
  hline(b, x, top, w, ramp[5] ?? ramp[4]);
  if (opt.band) {
    hline(b, x, top + 2, w, R.amber[4]);
    hline(b, x, bottom - 3, w, R.amber[4]);
  }
  if (opt.label) fill(b, x + (w > 3 ? 1 : 0), top + Math.floor(h / 2) - 1, Math.max(1, w - 2), 2, R.cream[5]);
}

const BOOK_RAMPS = [R.teal, R.brick, R.cream, R.sage, R.amber, R.forest, R.wood, R.leaf];

function bookRow(b, x0, x1, bottom, maxH, seed) {
  const rnd = P.rng(seed);
  let x = x0;
  while (x < x1) {
    const w = 2 + Math.floor(rnd() * 3);
    if (x + w > x1) break;
    const h = maxH - Math.floor(rnd() * 5);
    const ramp = BOOK_RAMPS[Math.floor(rnd() * BOOK_RAMPS.length)];
    book(b, x, bottom, w, h, ramp, { band: rnd() < 0.3, label: rnd() < 0.35 });
    x += w;
    if (rnd() < 0.12) x += 1;
  }
  return x;
}

function bookshelf() {
  const x0 = 7, y0 = 13, w = 42, h = 95;
  const b = sprite(x0, y0, w, h);
  const top = y0 + 12; // the case starts below the decorations on top
  // carcass
  tex(b, x0, top, w, h - 12, R.wood, 4, { sx: 0.5, sy: 0.03, seed: 3 });
  fill(b, x0 + 3, top + 4, w - 6, h - 12 - 12, R.wood[1]); // back panel
  // top board
  fill(b, x0, top, w, 2, R.wood[6]);
  fill(b, x0, top + 2, w, 2, R.wood[4]);
  vline(b, x0, top, h - 12, R.wood[5]);
  vline(b, x0 + w - 1, top, h - 12, R.wood[2]);
  // shelves
  const shelves = [top + 25, top + 48, top + 69];
  shelves.forEach((sy) => {
    fill(b, x0 + 3, sy, w - 6, 3, R.wood[4]);
    hline(b, x0 + 3, sy, w - 6, R.wood[6]);
    hline(b, x0 + 3, sy + 3, w - 6, R.wood[0]);
  });
  // books
  bookRow(b, x0 + 3, x0 + w - 3, shelves[0], 18, 11);
  let x = bookRow(b, x0 + 3, x0 + 28, shelves[1], 17, 23);
  // a leaning book and a small box on shelf 2
  pline(b, x + 1, shelves[1] - 1, x + 6, shelves[1] - 14, R.brick[3]);
  pline(b, x + 2, shelves[1] - 1, x + 7, shelves[1] - 14, R.brick[4]);
  pline(b, x + 3, shelves[1] - 1, x + 8, shelves[1] - 14, R.brick[3]);
  fill(b, x0 + w - 12, shelves[1] - 7, 9, 7, R.cream[3]);
  hline(b, x0 + w - 12, shelves[1] - 7, 9, R.cream[4]);
  hline(b, x0 + w - 12, shelves[1] - 4, 9, R.amber[3]);
  // shelf 3: books then a little radio
  bookRow(b, x0 + 3, x0 + 22, shelves[2], 16, 41);
  fill(b, x0 + 24, shelves[2] - 10, 15, 10, R.brick[3]);
  hline(b, x0 + 24, shelves[2] - 10, 15, R.brick[5]);
  fill(b, x0 + 26, shelves[2] - 8, 6, 6, R.char[3]);
  for (let yy = 0; yy < 6; yy += 2) hline(b, x0 + 26, shelves[2] - 8 + yy, 6, R.char[5]);
  ellipse(b, x0 + 35, shelves[2] - 5, 1.6, 1.6, R.cream[4]);
  pline(b, x0 + 37, shelves[2] - 11, x0 + 41, shelves[2] - 17, R.steel[4]);
  // bottom: binders lying flat
  const by = top + h - 12 - 5;
  [R.teal, R.cream, R.sage, R.amber].forEach((rp, i) => {
    fill(b, x0 + 5 + i, by - 3 * i - 3, 26 - i * 3, 3, rp[3]);
    hline(b, x0 + 5 + i, by - 3 * i - 3, 26 - i * 3, rp[4]);
  });
  fill(b, x0 + 33, by - 9, 6, 9, R.forest[4]);
  hline(b, x0 + 33, by - 9, 6, R.forest[5]);
  // plinth
  fill(b, x0, by, w, 5, R.wood[3]);
  hline(b, x0, by, w, R.wood[5]);
  // decorations on top: a framed photo and a tiny trailing plant
  fill(b, x0 + 4, y0 + 2, 10, 10, R.wood[5]);
  fill(b, x0 + 5, y0 + 3, 8, 8, R.amber[5]);
  glyph(b, x0 + 5, y0 + 5, ["..ab....", ".abbb.a.", "abbbbbbb", "cccccccc", "cccccccc", "cccccccc"], { a: R.cream[5], b: R.brick[3], c: R.teal[4] });
  fill(b, x0 + 26, y0 + 7, 8, 5, R.cream[4]);
  vline(b, x0 + 33, y0 + 7, 5, R.cream[2]);
  glyph(b, x0 + 22, y0 + 1, [
    "....aa.ab...",
    "..abbaabba..",
    ".abbcbbcbba.",
    "abc......cba",
    "bc........cb",
    "c..........b",
    "c...........",
    "b...........",
  ], { a: R.leaf[5], b: R.leaf[4], c: R.leaf[2] });
  return outline(b);
}

function desk() {
  const x0 = 116, y0 = 82, w = 100, h = 45;
  const b = sprite(x0, y0, w, h);
  // top face (seen from above at 3/4)
  tex(b, x0, y0, w, 8, R.wood, 5, { sx: 0.04, sy: 0.8, seed: 5 });
  hline(b, x0, y0, w, R.wood[6]);
  // front edge
  fill(b, x0, y0 + 8, w, 3, R.wood[4]);
  hline(b, x0, y0 + 8, w, R.wood[6]);
  hline(b, x0, y0 + 10, w, R.wood[2]);
  // modesty panel (dark, set back)
  fill(b, x0 + 26, y0 + 11, 66, 16, R.wood[1]);
  hline(b, x0 + 26, y0 + 11, 66, R.wood[0]);
  // drawer stack on the left
  tex(b, x0, y0 + 11, 26, h - 11, R.wood, 4, { sx: 0.05, sy: 0.6, seed: 9 });
  vline(b, x0, y0 + 11, h - 11, R.wood[5]);
  vline(b, x0 + 25, y0 + 11, h - 11, R.wood[2]);
  [y0 + 13, y0 + 24].forEach((dy) => {
    fill(b, x0 + 2, dy, 22, 9, R.wood[4]);
    hline(b, x0 + 2, dy, 22, R.wood[6]);
    hline(b, x0 + 2, dy + 9, 22, R.wood[1]);
    vline(b, x0 + 2, dy, 9, R.wood[5]);
    vline(b, x0 + 23, dy, 9, R.wood[2]);
    fill(b, x0 + 11, dy + 4, 4, 2, R.amber[3]);
    hline(b, x0 + 11, dy + 4, 4, R.amber[5]);
  });
  hline(b, x0, y0 + h - 2, 26, R.wood[2]);
  // right leg
  tex(b, x0 + w - 8, y0 + 11, 8, h - 11, R.wood, 3, { sx: 0.5, sy: 0.05, seed: 2 });
  vline(b, x0 + w - 8, y0 + 11, h - 11, R.wood[5]);
  // beige tower PC in the knee space
  const tx = x0 + 74, ty = y0 + 16;
  fill(b, tx, ty, 14, h - 16, R.cream[3]);
  hline(b, tx, ty, 14, R.cream[5]);
  vline(b, tx, ty, h - 16, R.cream[4]);
  vline(b, tx + 13, ty, h - 16, R.cream[1]);
  fill(b, tx + 2, ty + 3, 10, 3, R.cream[2]);
  hline(b, tx + 3, ty + 4, 8, R.char[2]);
  fill(b, tx + 2, ty + 8, 10, 2, R.cream[2]);
  hline(b, tx + 4, ty + 8, 5, R.char[3]);
  for (let yy = ty + 14; yy < y0 + h - 3; yy += 2) hline(b, tx + 3, yy, 8, R.cream[2]);
  b.pset(tx + 10, ty + 11, R.teal[5]); // power LED (animated in game)
  return outline(b);
}

function computer() {
  const x0 = 136, y0 = 47, w = 50, h = 44;
  const b = sprite(x0, y0, w, h);
  const cx = x0 + 3; // CRT left
  // CRT body with a deep back: top face then front
  fill(b, cx + 4, y0, 34, 4, R.cream[4]);
  hline(b, cx + 4, y0, 34, R.cream[5]);
  fill(b, cx, y0 + 3, 42, 30, R.cream[3]);
  hline(b, cx, y0 + 3, 42, R.cream[5]);
  vline(b, cx, y0 + 3, 30, R.cream[4]);
  vline(b, cx + 41, y0 + 3, 30, R.cream[1]);
  hline(b, cx, y0 + 32, 42, R.cream[1]);
  // bezel and glass
  fill(b, cx + 4, y0 + 6, 34, 21, R.cream[1]);
  hline(b, cx + 4, y0 + 26, 34, R.cream[4]);
  vline(b, cx + 37, y0 + 6, 21, R.cream[4]);
  fill(b, cx + 6, y0 + 8, 30, 17, R.char[1]);
  // chin: logo, vents, power button
  fill(b, cx + 6, y0 + 28, 3, 2, R.amber[3]);
  for (let i = 0; i < 4; i++) hline(b, cx + 14 + i * 3, y0 + 29, 2, R.cream[1]);
  fill(b, cx + 34, y0 + 28, 3, 3, R.cream[2]);
  b.pset(cx + 35, y0 + 29, R.teal[5]);
  // stand
  fill(b, cx + 13, y0 + 33, 16, 3, R.cream[2]);
  hline(b, cx + 11, y0 + 35, 20, R.cream[1]);
  // keyboard
  const ky = y0 + 37;
  fill(b, x0 + 6, ky, 34, 6, R.cream[3]);
  hline(b, x0 + 6, ky, 34, R.cream[5]);
  hline(b, x0 + 6, ky + 5, 34, R.cream[1]);
  for (let r = 0; r < 2; r++) for (let k = 0; k < 15; k++) b.pset(x0 + 8 + k * 2 + (r % 2), ky + 2 + r * 2, R.cream[1]);
  hline(b, x0 + 14, ky + 4, 14, R.cream[2]); // space bar
  // mouse and cable
  fill(b, x0 + 44, ky + 1, 4, 5, R.cream[3]);
  hline(b, x0 + 44, ky + 1, 4, R.cream[5]);
  vline(b, x0 + 46, ky + 1, 2, R.cream[1]);
  pline(b, x0 + 46, ky, x0 + 43, ky - 4, R.char[3]);
  return outline(b);
}

/** CRT glass rect in room coordinates (for the animated screen). */
const SCREEN = { x: 145, y: 55, w: 30, h: 17 };

function lamp() {
  const x0 = 188, y0 = 55, w = 20, h = 33;
  const b = sprite(x0, y0, w, h);
  // base
  ellipse(b, x0 + 13, y0 + 30, 5.5, 2, R.teal[3]);
  hline(b, x0 + 9, y0 + 29, 9, R.teal[5]);
  // arms
  pline(b, x0 + 13, y0 + 29, x0 + 17, y0 + 18, R.steel[4]);
  pline(b, x0 + 14, y0 + 29, x0 + 18, y0 + 18, R.steel[2]);
  pline(b, x0 + 17, y0 + 18, x0 + 9, y0 + 6, R.steel[4]);
  pline(b, x0 + 18, y0 + 18, x0 + 10, y0 + 6, R.steel[2]);
  ellipse(b, x0 + 17, y0 + 18, 1.2, 1.2, R.steel[5]);
  // shade: a cone tilted down-left, lit on top
  glyph(b, x0, y0, [
    ".......aaa..",
    ".....aabbbc.",
    "...aabbbbcc.",
    ".aabbbbbbcc.",
    "abbbbbbbcc..",
    "bbbbbbbccd..",
    "ccccccccd...",
    ".eeeeeed....",
    "..eeee......",
  ], { a: R.teal[6], b: R.teal[5], c: R.teal[3], d: R.teal[2], e: R.amber[6] });
  return outline(b);
}
const LAMP_LIGHT = { x: 192, y: 64 };

function mug() {
  const b = sprite(209, 81, 7, 8);
  fill(b, 209, 82, 5, 6, R.brick[4]);
  hline(b, 209, 82, 5, R.char[2]);
  vline(b, 209, 82, 6, R.brick[5]);
  vline(b, 213, 82, 6, R.brick[2]);
  fill(b, 214, 83, 2, 3, R.brick[3]);
  b.pset(214, 84, 0);
  hline(b, 210, 85, 3, R.cream[5]);
  return outline(b);
}
const MUG_STEAM = { x: 211, y: 79 };

function notebook(done) {
  const x0 = 119, y0 = 82, w = 20, h = 8;
  const b = sprite(x0, y0 - 4, w + 6, h + 6);
  // pages edge under the cover (closed notebook seen from above)
  fill(b, x0 + 1, y0 + 2, w, h - 1, R.cream[4]);
  hline(b, x0 + 1, y0 + h, w, R.cream[2]);
  for (let x = x0 + 2; x < x0 + w; x += 2) b.pset(x, y0 + h - 1, R.cream[3]);
  // brick-red cloth cover, lit from the top left
  fill(b, x0, y0, w, h - 1, R.brick[4]);
  hline(b, x0, y0, w, R.brick[6]);
  vline(b, x0, y0, h - 1, R.brick[5]);
  vline(b, x0 + w - 1, y0, h - 1, R.brick[2]);
  hline(b, x0 + 1, y0 + h - 2, w - 2, R.brick[3]);
  vline(b, x0 + 3, y0 + 1, h - 3, R.brick[2]); // spine crease
  fill(b, x0 + 7, y0 + 2, 8, 3, R.cream[5]); // label
  hline(b, x0 + 8, y0 + 3, 5, R.cream[2]);
  vline(b, x0 + 17, y0, h, R.char[3]); // elastic band
  // pencil beside it
  pline(b, x0 + w + 1, y0 + h, x0 + w + 5, y0 - 3, R.amber[4]);
  pline(b, x0 + w + 2, y0 + h, x0 + w + 6, y0 - 3, R.amber[3]);
  b.pset(x0 + w + 6, y0 - 4, R.char[2]);
  if (done) {
    // a bookmark ribbon hangs out of the pages once missions are stamped
    vline(b, x0 + 11, y0 + h, 3, R.teal[5]);
    b.pset(x0 + 10, y0 + h + 3, R.teal[4]);
    b.pset(x0 + 12, y0 + h + 3, R.teal[4]);
  }
  return outline(b);
}

function chair() {
  const x0 = 149, y0 = 100, w = 28, h = 38;
  const b = sprite(x0, y0, w, h);
  // seat (seen past the backrest)
  ellipse(b, x0 + 13.5, y0 + 21, 13, 3, R.teal[2]);
  hline(b, x0 + 2, y0 + 20, 24, R.teal[3]);
  // backrest: rounded cushion, lit from the top left
  for (let y = y0; y < y0 + 20; y++)
    for (let x = x0 + 4; x < x0 + 24; x++) {
      const u = (x - (x0 + 14)) / 10, v = (y - (y0 + 9.5)) / 10;
      if (u * u * 0.9 + v * v > 1 || (y > y0 + 17 && Math.abs(u) > 0.75)) continue;
      const t = 0.75 - (u + v) * 0.35;
      b.pset(x, y, R.teal[2 + P.band(P.clamp(t), 4, x, y, 0.3)]);
    }
  vline(b, x0 + 14, y0 + 3, 13, R.teal[3]); // tufting seam
  // post and star base
  fill(b, x0 + 13, y0 + 23, 2, 9, R.steel[3]);
  vline(b, x0 + 13, y0 + 23, 9, R.steel[5]);
  pline(b, x0 + 14, y0 + 32, x0 + 3, y0 + 35, R.steel[3]);
  pline(b, x0 + 14, y0 + 32, x0 + 25, y0 + 35, R.steel[3]);
  pline(b, x0 + 14, y0 + 32, x0 + 9, y0 + 36, R.steel[4]);
  pline(b, x0 + 14, y0 + 32, x0 + 20, y0 + 36, R.steel[2]);
  [[3, 36], [25, 36], [9, 37], [20, 37]].forEach(([dx, dy]) => fill(b, x0 + dx - 1, y0 + dy - 1, 2, 2, R.char[2]));
  return outline(b);
}

function workbench() {
  const x0 = 222, y0 = 44, w = 92, h = 93;
  const b = sprite(x0, y0, w, h);
  // pegboard on the wall
  const px = x0 + 6, pw = 80, ph = 38;
  fill(b, px, y0, pw, ph, R.wood[5]);
  hline(b, px, y0, pw, R.wood[7]);
  vline(b, px, y0, ph, R.wood[6]);
  vline(b, px + pw - 1, y0, ph, R.wood[3]);
  hline(b, px, y0 + ph - 1, pw, R.wood[3]);
  for (let yy = y0 + 3; yy < y0 + ph - 2; yy += 4) for (let xx = px + 3; xx < px + pw - 2; xx += 4) b.pset(xx, yy, R.wood[3]);
  // tools: screwdrivers
  [[px + 6, R.amber], [px + 10, R.teal], [px + 14, R.brick]].forEach(([sx, rp]) => {
    fill(b, sx, y0 + 4, 2, 7, rp[4]);
    vline(b, sx, y0 + 4, 7, rp[5]);
    vline(b, sx, y0 + 11, 8, R.steel[5]);
    vline(b, sx + 1, y0 + 11, 8, R.steel[3]);
  });
  // pliers
  pline(b, px + 22, y0 + 4, px + 25, y0 + 12, R.steel[4]);
  pline(b, px + 28, y0 + 4, px + 25, y0 + 12, R.steel[3]);
  pline(b, px + 25, y0 + 12, px + 22, y0 + 24, R.brick[4]);
  pline(b, px + 26, y0 + 12, px + 29, y0 + 24, R.brick[3]);
  pline(b, px + 23, y0 + 12, px + 21, y0 + 22, R.brick[5]);
  // wire spools
  [[px + 40, y0 + 11, R.amber], [px + 53, y0 + 11, R.teal], [px + 47, y0 + 25, R.brick]].forEach(([cx, cy, rp]) => {
    ellipse(b, cx, cy, 5, 5, rp[3]);
    ellipse(b, cx - 1, cy - 1, 3, 3, rp[4]);
    for (let a = 0; a < 6; a++) b.pset(Math.round(cx + Math.cos(a) * 4), Math.round(cy + Math.sin(a) * 4), rp[2]);
    ellipse(b, cx, cy, 1.5, 1.5, R.wood[2]);
  });
  // scissors and a ruler
  ellipse(b, px + 66, y0 + 6, 2, 2, R.teal[4]);
  ellipse(b, px + 70, y0 + 6, 2, 2, R.teal[4]);
  b.pset(px + 66, y0 + 6, R.wood[5]);
  b.pset(px + 70, y0 + 6, R.wood[5]);
  pline(b, px + 67, y0 + 8, px + 70, y0 + 20, R.steel[5]);
  pline(b, px + 69, y0 + 8, px + 66, y0 + 20, R.steel[3]);
  fill(b, px + 74, y0 + 4, 3, 30, R.cream[4]);
  for (let yy = y0 + 6; yy < y0 + 33; yy += 3) b.pset(px + 74, yy, R.char[3]);
  // a coil of hook-up wire hanging on a peg
  for (let i = 0; i < 3; i++) {
    const c = [R.amber[4], R.teal[4], R.cream[4]][i];
    for (let a = 0; a < 26; a++) {
      const t = (a / 26) * Math.PI * 2;
      b.pset(Math.round(px + 30 + i * 0 + Math.cos(t) * (5 - i)), Math.round(y0 + 30 + Math.sin(t) * (3 - i * 0.5)), c);
    }
  }
  // bench top (butcher block)
  const ty = y0 + 48;
  for (let xx = x0; xx < x0 + w; xx += 6) {
    tex(b, xx, ty, 6, 8, R.wood, (xx / 6) % 2 ? 6 : 5, { sx: 0.6, sy: 0.05, seed: xx });
    vline(b, xx, ty, 8, R.wood[4]);
  }
  hline(b, x0, ty, w, R.wood[7]);
  fill(b, x0, ty + 8, w, 4, R.wood[4]);
  hline(b, x0, ty + 8, w, R.wood[6]);
  hline(b, x0, ty + 11, w, R.wood[2]);
  // apron with a drawer
  fill(b, x0 + 2, ty + 12, w - 4, 5, R.wood[3]);
  fill(b, x0 + 34, ty + 12, 24, 4, R.wood[4]);
  hline(b, x0 + 34, ty + 12, 24, R.wood[5]);
  fill(b, x0 + 44, ty + 13, 4, 2, R.steel[4]);
  hline(b, x0 + 2, ty + 17, w - 4, R.wood[1]);
  // legs
  [x0 + 2, x0 + w - 8].forEach((lx) => {
    tex(b, lx, ty + 17, 6, h - 48 - 17, R.wood, 4, { sx: 0.5, sy: 0.05, seed: lx });
    vline(b, lx, ty + 17, h - 48 - 17, R.wood[6]);
    vline(b, lx + 5, ty + 17, h - 48 - 17, R.wood[2]);
  });
  // lower shelf with a parts crate and a cardboard box
  const ly = y0 + h - 12;
  fill(b, x0 + 8, ly, w - 16, 3, R.wood[4]);
  hline(b, x0 + 8, ly, w - 16, R.wood[6]);
  fill(b, x0 + 12, ly - 12, 24, 12, R.amber[2]);
  hline(b, x0 + 12, ly - 12, 24, R.amber[4]);
  vline(b, x0 + 24, ly - 12, 12, R.amber[1]);
  hline(b, x0 + 12, ly - 7, 24, R.amber[3]);
  fill(b, x0 + 42, ly - 9, 20, 9, R.forest[4]);
  hline(b, x0 + 42, ly - 9, 20, R.forest[6]);
  for (let xx = x0 + 44; xx < x0 + 60; xx += 3) vline(b, xx, ly - 7, 6, R.forest[2]);
  // items on the bench top (they sit on the top face)
  // breadboard
  fill(b, x0 + 10, ty - 1, 24, 7, R.cream[4]);
  hline(b, x0 + 10, ty - 1, 24, R.cream[6]);
  hline(b, x0 + 10, ty + 5, 24, R.cream[2]);
  for (let xx = x0 + 12; xx < x0 + 33; xx += 2) {
    b.pset(xx, ty + 1, R.cream[2]);
    b.pset(xx, ty + 3, R.cream[2]);
  }
  pline(b, x0 + 14, ty + 1, x0 + 18, ty - 3, R.brick[4]);
  pline(b, x0 + 18, ty - 3, x0 + 22, ty + 1, R.brick[4]);
  pline(b, x0 + 24, ty + 3, x0 + 28, ty - 2, R.teal[5]);
  // soldering iron stand: a spring coil and the iron resting in it
  fill(b, x0 + 40, ty + 3, 12, 3, R.char[4]);
  hline(b, x0 + 40, ty + 3, 12, R.char[6]);
  for (let i = 0; i < 4; i++) pline(b, x0 + 42 + i * 2, ty + 2, x0 + 43 + i * 2, ty - 4, R.steel[4 - (i % 2)]);
  pline(b, x0 + 40, ty - 6, x0 + 52, ty - 1, R.steel[5]);
  pline(b, x0 + 47, ty - 3, x0 + 53, ty, R.amber[3]);
  pline(b, x0 + 47, ty - 4, x0 + 53, ty - 1, R.amber[4]);
  // multimeter
  fill(b, x0 + 60, ty - 12, 11, 17, R.amber[3]);
  hline(b, x0 + 60, ty - 12, 11, R.amber[5]);
  vline(b, x0 + 60, ty - 12, 17, R.amber[4]);
  vline(b, x0 + 70, ty - 12, 17, R.amber[1]);
  fill(b, x0 + 62, ty - 10, 7, 4, R.char[2]);
  hline(b, x0 + 63, ty - 8, 4, R.teal[5]);
  ellipse(b, x0 + 65, ty - 1, 2.5, 2.5, R.char[3]);
  b.pset(x0 + 65, ty - 3, R.cream[5]);
  pline(b, x0 + 62, ty + 4, x0 + 56, ty + 6, R.brick[3]);
  pline(b, x0 + 68, ty + 4, x0 + 76, ty + 6, R.char[3]);
  return outline(b);
}

function componentShelf() {
  const x0 = 230, y0 = 14, w = 76, h = 27;
  const b = sprite(x0, y0, w, h);
  // drawer cabinet
  fill(b, x0 + 2, y0 + 2, 28, 18, R.char[4]);
  hline(b, x0 + 2, y0 + 2, 28, R.char[6]);
  vline(b, x0 + 2, y0 + 2, 18, R.char[5]);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) {
      const dx = x0 + 4 + c * 8.5, dy = y0 + 4 + r * 5.3;
      fill(b, Math.round(dx), Math.round(dy), 7, 4, R.cream[4]);
      hline(b, Math.round(dx), Math.round(dy), 7, R.cream[5]);
      fill(b, Math.round(dx) + 2, Math.round(dy) + 1, 3, 1, [R.amber[3], R.teal[4], R.brick[4]][(r + c) % 3]);
    }
  // jars of resistors and capacitors
  [[x0 + 34, R.brick], [x0 + 42, R.amber]].forEach(([jx, rp]) => {
    fill(b, jx, y0 + 9, 7, 11, R.teal[5]);
    vline(b, jx, y0 + 9, 11, R.teal[6]);
    vline(b, jx + 6, y0 + 9, 11, R.teal[3]);
    for (let i = 0; i < 9; i++) b.pset(jx + 1 + ((i * 3) % 5), y0 + 12 + Math.floor(i / 2), rp[3 + (i % 3)]);
    fill(b, jx, y0 + 7, 7, 2, R.char[3]);
    hline(b, jx, y0 + 7, 7, R.char[5]);
  });
  // box of logic chips
  fill(b, x0 + 51, y0 + 13, 14, 7, R.forest[4]);
  hline(b, x0 + 51, y0 + 13, 14, R.forest[6]);
  for (let i = 0; i < 3; i++) {
    fill(b, x0 + 53 + i * 4, y0 + 10, 3, 4, R.char[2]);
    b.pset(x0 + 53 + i * 4, y0 + 10, R.char[4]);
  }
  // shelf plank and brackets
  fill(b, x0, y0 + 20, w, 2, R.wood[6]);
  fill(b, x0, y0 + 22, w, 2, R.wood[4]);
  hline(b, x0, y0 + 23, w, R.wood[2]);
  [x0 + 8, x0 + w - 10].forEach((bx) => {
    pline(b, bx, y0 + 24, bx + 2, y0 + 26, R.steel[3]);
    vline(b, bx, y0 + 24, 3, R.steel[4]);
    hline(b, bx, y0 + 26, 3, R.steel[3]);
  });
  return outline(b);
}

// ----- progression props (appear as missions are completed) -----

function prizeBoard() {
  // a finished little circuit board leaning on the bench (mission 2)
  const x0 = 299, y0 = 83, w = 13, h = 9;
  const b = sprite(x0, y0, w, h);
  fill(b, x0, y0, w, h, R.forest[4]);
  hline(b, x0, y0, w, R.forest[6]);
  vline(b, x0, y0, h, R.forest[5]);
  hline(b, x0 + 2, y0 + 3, 6, R.amber[4]);
  pline(b, x0 + 8, y0 + 3, x0 + 10, y0 + 6, R.amber[4]);
  hline(b, x0 + 2, y0 + 6, 4, R.amber[3]);
  fill(b, x0 + 5, y0 + 1, 4, 3, R.char[2]);
  b.pset(x0 + 10, y0 + 1, R.brick[5]); // a tiny LED (animated)
  return outline(b);
}
const BOARD_LED = { x: 309, y: 84 };

function chipTubes() {
  // a rack of NOT/NAND chip tubes on the parts shelf (mission 3)
  const x0 = 284, y0 = 18, w = 18, h = 16;
  const b = sprite(x0, y0, w, h);
  [R.teal, R.amber, R.cream].forEach((rp, i) => {
    const x = x0 + 2 + i * 5;
    fill(b, x, y0 + 1 + i, 4, h - 1 - i, rp[4]);
    vline(b, x, y0 + 1 + i, h - 1 - i, rp[5]);
    vline(b, x + 3, y0 + 1 + i, h - 1 - i, rp[2]);
    fill(b, x + 1, y0 + 3 + i, 2, 3, R.char[2]);
  });
  return outline(b);
}

const LIGHTS_Y = 9;
function stringLights() {
  // fairy lights along the top of the wall (mission 4). Bulbs are drawn "off";
  // the game draws their glow.
  const b = sprite(118, 4, 104, 12);
  const bulbs = [];
  for (let x = 118; x < 222; x++) {
    const t = (x - 118) / 104;
    const y = Math.round(LIGHTS_Y + Math.sin(t * Math.PI * 3) * 2.2 + 2.2 * Math.sin(t * Math.PI));
    b.pset(x, y, R.char[3]);
    if ((x - 120) % 9 === 0) bulbs.push([x, y + 1]);
  }
  bulbs.forEach(([x, y]) => {
    fill(b, x, y, 2, 2, R.amber[2]);
    b.pset(x, y, R.amber[3]);
  });
  return { buf: b, bulbs };
}

function certificate() {
  // a framed certificate for completing the first five missions (mission 5)
  const x0 = 147, y0 = 15, w = 28, h = 20;
  const b = sprite(x0, y0, w, h);
  fill(b, x0, y0, w, h, R.wood[5]);
  hline(b, x0, y0, w, R.wood[7]);
  vline(b, x0 + w - 1, y0, h, R.wood[3]);
  hline(b, x0, y0 + h - 1, w, R.wood[3]);
  fill(b, x0 + 2, y0 + 2, w - 4, h - 4, R.cream[5]);
  hline(b, x0 + 5, y0 + 5, w - 10, R.teal[3]);
  hline(b, x0 + 7, y0 + 8, w - 14, R.cream[2]);
  hline(b, x0 + 7, y0 + 10, w - 14, R.cream[2]);
  ellipse(b, x0 + w - 8, y0 + h - 6, 2.5, 2.5, R.brick[4]);
  b.pset(x0 + w - 9, y0 + h - 2, R.brick[3]);
  b.pset(x0 + w - 7, y0 + h - 2, R.brick[3]);
  return outline(b);
}

// ----- window views and light layers -----

function windowView(kind, PANE) {
  const b = sprite(PANE.x, PANE.y, PANE.w, PANE.h);
  const sky = kind === "day" ? R.sky : kind === "dusk" ? R.dusk : R.night;
  const n = sky.length;
  for (let y = PANE.y; y < PANE.y + PANE.h; y++)
    for (let x = PANE.x; x < PANE.x + PANE.w; x++) {
      const v = (y - PANE.y) / (PANE.h * 0.8);
      b.pset(x, y, sky[P.band(P.clamp(kind === "night" ? v * 0.9 : 0.15 + v * 0.85), n, x, y, 0.3)]);
    }
  if (kind === "night") {
    const rnd = P.rng(4);
    for (let i = 0; i < 14; i++) b.pset(PANE.x + Math.floor(rnd() * PANE.w), PANE.y + Math.floor(rnd() * 20), rnd() < 0.3 ? R.cream[5] : R.cream[2]);
    ellipse(b, PANE.x + 40, PANE.y + 7, 3, 3, R.cream[5]);
    ellipse(b, PANE.x + 41, PANE.y + 6, 2.2, 2.2, sky[0]);
  }
  if (kind === "day") {
    // two flat-bottomed clouds
    [[PANE.x + 10, PANE.y + 8], [PANE.x + 34, PANE.y + 14]].forEach(([cx, cy]) => {
      ellipse(b, cx, cy, 6, 2.4, R.cream[5]);
      ellipse(b, cx + 3, cy - 2, 3.5, 2.6, R.cream[5]);
      hline(b, cx - 5, cy + 2, 11, R.sky[4]);
    });
  }
  // distant rooftops and a tree
  const hz = PANE.y + 30;
  const roof = kind === "night" ? R.night[3] : kind === "dusk" ? R.dusk[1] : R.teal[4];
  const roofDark = kind === "night" ? R.night[2] : kind === "dusk" ? R.dusk[0] : R.teal[3];
  const houses = [[0, 8, 6], [7, 10, 9], [18, 6, 4], [25, 12, 8], [38, 9, 5], [46, 6, 7]];
  houses.forEach(([dx, hw, hh]) => {
    const x = PANE.x + dx;
    fill(b, x, hz - hh, hw, PANE.h, roofDark);
    for (let i = 0; i < 3; i++) hline(b, x + i, hz - hh - 3 + i, hw - i * 2, roof);
    if (kind !== "day")
      for (let wy = hz - hh + 2; wy < PANE.y + PANE.h - 2; wy += 4)
        for (let wx = x + 1; wx < x + hw - 1; wx += 3) if (P.hash(wx, wy, 2) > 0.8) b.pset(wx, wy, kind === "night" ? R.amber[4] : R.amber[3]);
  });
  const treeC = kind === "night" ? R.night : kind === "dusk" ? [R.dusk[0], R.dusk[1], R.dusk[1]] : [R.leaf[2], R.leaf[3], R.leaf[4]];
  ellipse(b, PANE.x + 31, hz - 2, 6, 7, treeC[1]);
  ellipse(b, PANE.x + 30, hz - 4, 4, 4, treeC[2]);
  vline(b, PANE.x + 31, hz + 4, 8, treeC[0]);
  return b;
}

/** A glow layer: flat alpha bands with a dithered seam, radial. */
function glow(cx, cy, rx, ry, color, alphas, opt = {}) {
  const w = Math.ceil(rx * 2) + 2, h = Math.ceil(ry * 2) + 2;
  const b = sprite(Math.round(cx - rx) - 1, Math.round(cy - ry) - 1, w, h);
  const { withAlpha } = require("./draw.cjs");
  for (let y = b.oy; y < b.oy + h; y++)
    for (let x = b.ox; x < b.ox + w; x++) {
      if (opt.below != null && y < opt.below) continue;
      const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
      if (d >= 1) continue;
      const k = P.band(1 - d, alphas.length + 1, x, y, 0.3);
      if (k === 0) continue;
      b.pset(x, y, withAlpha(color, alphas[k - 1]));
    }
  return b;
}

/** Window light falling on the floor: a slanted shape split by the mullions. */
function sunPatch() {
  const { withAlpha } = require("./draw.cjs");
  const b = sprite(60, 100, 130, 60);
  for (let y = 101; y < 158; y++) {
    const t = (y - 101) / 57;
    const x0 = 66 + t * 52, x1 = 112 + t * 64;
    for (let x = Math.floor(x0); x < x1; x++) {
      const u = (x - x0) / (x1 - x0);
      if (Math.abs(u - 0.5) < 0.035 || Math.abs(t - 0.45) < 0.03) continue; // mullion shadows
      const edge = Math.min(u, 1 - u, t * 2, 1 - t);
      const k = P.band(P.clamp(edge * 5), 3, x, y, 0.3);
      if (k === 0) continue;
      b.pset(x, y, withAlpha(R.cream[6], k === 1 ? 0.07 : 0.13));
    }
  }
  return b;
}

module.exports = {
  bookshelf, desk, computer, lamp, mug, notebook, chair, workbench, componentShelf,
  prizeBoard, chipTubes, stringLights, certificate, windowView, glow, sunPatch,
  SCREEN, LAMP_LIGHT, MUG_STEAM, BOARD_LED,
};
