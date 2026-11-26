// The workshop background (320x180): walls, window frame, floor, rug, wall decor.
// The window pane is left transparent: the game draws the sky behind it.
const { R } = require("./palette.cjs");
const { P, sprite, fill, hline, vline, tex, shadeField, ellipse, pline, glyph } = require("./draw.cjs");

const W = 320, H = 180;
const WIN = { x0: 58, y0: 10, x1: 114, y1: 64 }; // outer window frame
const PANE = { x: 61, y: 13, w: 50, h: 46 }; // transparent glass area
const WALL_BOTTOM = 96, FLOOR_TOP = 101;

// window light falls from the left: lighter near the window
const winLight = (x, y) => {
  const d = Math.hypot((x - 86) * 0.8, (y - 36) * 1.2);
  return P.clamp(1 - d / 150) * 2 - 0.6;
};

function wall(b) {
  // crown molding
  fill(b, 0, 0, W, 3, R.wood[2]);
  hline(b, 0, 3, W, R.wood[1]);
  // wallpaper
  // one flat wall tone with a shadow band under the molding; window light is a runtime layer
  shadeField(b, 0, 4, W, 62, R.sage, 3, 4, (x, y) => (y < 7 ? 0 : 1));
  // small diamond motif, one fixed ramp step lighter than the band below it
  for (let gy = 10; gy < 64; gy += 12)
    for (let gx = (gy / 12) % 2 ? 0 : 6; gx < W; gx += 12) {
      const c = b.get(gx, gy);
      const i = R.sage.indexOf(c);
      if (i < 0) continue;
      const up = R.sage[Math.min(i + 1, R.sage.length - 1)];
      [[0, -1], [-1, 0], [1, 0], [0, 1]].forEach(([dx, dy]) => b.pset(gx + dx, gy + dy, up));
    }
  // chair rail
  hline(b, 0, 66, W, R.wood[6]);
  fill(b, 0, 67, W, 2, R.wood[5]);
  hline(b, 0, 69, W, R.wood[2]);
  // wainscot boards
  for (let x = 0; x < W; x += 10) {
    tex(b, x, 70, 10, 26, R.wood, 4, { sx: 0.3, sy: 0.02, seed: 7 + x });
    vline(b, x, 70, 26, R.wood[2]);
    vline(b, x + 1, 70, 26, R.wood[5]);
  }
  hline(b, 0, 70, W, R.wood[1]); // shadow under the rail
  // baseboard
  hline(b, 0, 96, W, R.wood[5]);
  fill(b, 0, 97, W, 3, R.wood[3]);
  hline(b, 0, 100, W, R.wood[1]);
}

function floor(b) {
  const plankH = 7;
  for (let row = 0, y = FLOOR_TOP; y < H; row++, y += plankH) {
    const off = (row * 37) % 53;
    for (let x = -off; x < W; x += 53 + ((row * 11) % 17)) {
      const w = 53 + ((row * 11) % 17);
      const base = 4 + (P.hash(row, x, 3) > 0.7 ? 1 : 0);
      tex(b, x, y, w, plankH - 1, R.floor, base, { sx: 0.02, sy: 0.3, seed: row * 13 + x, spread: 1 });
      vline(b, x, y, plankH - 1, R.floor[1]);
    }
    hline(b, 0, y + plankH - 1, W, R.floor[1]);
  }
}

// soft contact shadows under furniture (drawn on the floor)
function shadows(b) {
  const sh = (x, y, w, h) => {
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) {
        const c = b.get(xx, yy), i = R.floor.indexOf(c);
        if (i > 0) b.pset(xx, yy, R.floor[Math.max(0, i - (yy < y + h - 2 || (xx + yy) % 2 ? 2 : 1))]);
      }
  };
  sh(4, 101, 50, 10); // bookshelf
  sh(114, 101, 104, 26); // desk
  sh(218, 101, 98, 36); // workbench
}

function rug(b) {
  const x0 = 104, y0 = 134, x1 = 242, y1 = 174;
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const e = Math.min(x - x0, x1 - 1 - x, y - y0, y1 - 1 - y);
      let c;
      if (e < 2) c = R.brick[3];
      else if (e < 3) c = R.cream[4];
      else if (e < 5) c = R.brick[4];
      else if (e < 6) c = R.cream[4];
      else {
        // diamond lattice in the field
        const u = (x - x0 + (y - y0) * 2) % 16, v = (x - x0 - (y - y0) * 2 + 1600) % 16;
        c = u === 0 || v === 0 ? R.teal[5] : R.teal[4];
        if (Math.abs(x - (x0 + x1) / 2) / 1.7 + Math.abs(y - (y0 + y1) / 2) < 8) c = R.amber[3];
        if (Math.abs(x - (x0 + x1) / 2) / 1.7 + Math.abs(y - (y0 + y1) / 2) < 5) c = R.cream[4];
      }
      b.pset(x, y, c);
    }
  hline(b, x0, y0 - 1, x1 - x0, R.floor[1]);
  // fringe
  for (let y = y0 + 1; y < y1 - 1; y += 2) {
    b.pset(x0 - 1, y, R.cream[3]);
    b.pset(x0 - 2, y, R.cream[2]);
    b.pset(x1, y, R.cream[3]);
    b.pset(x1 + 1, y, R.cream[2]);
  }
  hline(b, x0, y1, x1 - x0, R.floor[1]);
}

function windowFrame(b) {
  const { x0, y0, x1, y1 } = WIN;
  // frame painted cream, light from top-left
  fill(b, x0, y0, x1 - x0, y1 - y0, R.cream[3]);
  hline(b, x0, y0, x1 - x0, R.cream[5]);
  vline(b, x0, y0, y1 - y0, R.cream[4]);
  vline(b, x1 - 1, y0, y1 - y0, R.cream[1]);
  // pane: transparent, with an inner shadow line under the top of the frame
  b.rect(PANE.x, PANE.y, PANE.x + PANE.w, PANE.y + PANE.h, 0);
  // mullions
  fill(b, 85, PANE.y, 2, PANE.h, R.cream[4]);
  vline(b, 87, PANE.y, PANE.h, R.cream[2]);
  fill(b, PANE.x, 35, PANE.w, 2, R.cream[4]);
  hline(b, PANE.x, 37, PANE.w, R.cream[2]);
  hline(b, PANE.x, PANE.y - 1, PANE.w, R.cream[1]);
  vline(b, PANE.x + PANE.w, PANE.y, PANE.h, R.cream[5]);
  // sill
  fill(b, x0 - 4, 60, x1 - x0 + 8, 2, R.cream[5]);
  fill(b, x0 - 4, 62, x1 - x0 + 8, 2, R.cream[2]);
  hline(b, x0 - 3, 64, x1 - x0 + 6, R.sage[1]);
}

function curtains(b) {
  // rod
  fill(b, 44, 5, 84, 2, R.steel[4]);
  hline(b, 44, 6, 84, R.steel[2]);
  ellipse(b, 43, 5, 1.6, 1.6, R.amber[3]);
  ellipse(b, 128, 5, 1.6, 1.6, R.amber[3]);
  const curtain = (x0, w, flip) => {
    for (let y = 7; y < 76; y++) {
      // tied back at y=44: the curtain narrows there
      const pinch = y > 34 && y < 56 ? Math.round(3 * Math.sin(((y - 34) / 22) * Math.PI)) : 0;
      const ww = w - pinch;
      for (let i = 0; i < ww; i++) {
        const x = flip ? x0 + w - 1 - i : x0 + i;
        // folds: a soft wave across the width
        const f = 0.5 + 0.5 * Math.sin((i / ww) * Math.PI * 3 + (flip ? 1 : 0));
        let v = 0.2 + f * 0.65 - (y > 70 ? 0.2 : 0);
        if (!flip) v += 0.1; // left curtain catches more window light
        b.pset(x, y, R.teal[2 + P.band(P.clamp(v), 4, x, y, 0.3)]);
      }
      if (y === 7) for (let i = 0; i < ww; i += 3) b.pset(flip ? x0 + w - 1 - i : x0 + i, 7, R.steel[3]);
    }
    // hem
    for (let i = 0; i < w; i++) b.pset(x0 + i, 75, R.teal[1]);
    // tie-back band
    const tx = flip ? x0 + 3 : x0;
    fill(b, tx, 44, w - 3, 2, R.amber[3]);
    hline(b, tx, 44, w - 3, R.amber[4]);
  };
  curtain(48, 13, false);
  curtain(111, 13, true);
}

function sillPlants(b) {
  // small terracotta pot with a succulent rosette
  const pot = (x, w) => {
    fill(b, x, 55, w, 5, R.brick[4]);
    hline(b, x - 1, 55, w + 2, R.brick[5]);
    vline(b, x + w - 1, 56, 4, R.brick[2]);
    hline(b, x, 59, w, R.brick[2]);
  };
  pot(64, 8);
  glyph(b, 63, 47, [
    "...a......",
    "..aba.a...",
    ".abcbab...",
    "abcdcbcba.",
    ".bcdddcb..",
    "..bcccb...",
    "...bbb....",
    "....b.....",
  ], { a: R.leaf[5], b: R.leaf[4], c: R.leaf[3], d: R.leaf[2] });
  pot(98, 6);
  // a little cactus
  glyph(b, 98, 45, [
    "..ab..",
    "..ab..",
    "a.ab..",
    "abab.b",
    "aaabab",
    "..abbb",
    "..ab..",
    "..ab..",
    "..ab..",
    "..ab..",
  ], { a: R.leaf[5], b: R.leaf[3] });
  b.pset(99, 44, R.brick[5]);
}

function floorPlant(b) {
  // pot
  for (let y = 110; y < 126; y++) {
    const inset = Math.floor((y - 110) / 5);
    for (let x = 66 + inset; x < 82 - inset; x++) {
      const v = 0.75 - (x - 66) / 16 * 0.7;
      b.pset(x, y, R.brick[2 + P.band(P.clamp(v), 3, x, y, 0.3)]);
    }
  }
  fill(b, 65, 108, 18, 3, R.brick[5]);
  hline(b, 65, 110, 18, R.brick[3]);
  hline(b, 66, 108, 16, R.brick[6]);
  // soil
  hline(b, 67, 108, 14, R.wood[1]);
  // leaves: long ovals fanning out of the pot, each with a darker midrib
  const leaves = [
    [74, 108, -0.9, 13], [74, 108, -0.45, 15], [74, 108, -0.1, 17], [74, 108, 0.3, 15], [74, 108, 0.75, 13],
    [74, 108, -1.25, 10], [74, 108, 1.15, 10],
  ];
  leaves.forEach(([bx, by, a, len], li) => {
    const dx = Math.sin(a), dy = -Math.cos(a);
    const cx = bx + dx * len * 0.55, cy = by + dy * len * 0.55;
    const nx = -dy, ny = dx;
    for (let y = Math.floor(cy - len); y < cy + len; y++)
      for (let x = Math.floor(cx - len); x < cx + len; x++) {
        const px = x + 0.5 - cx, py = y + 0.5 - cy;
        const u = (px * dx + py * dy) / (len * 0.55), v = (px * nx + py * ny) / 3.4;
        if (u * u + v * v > 1) continue;
        // tone: darker at the base, lighter toward the tip, the left half catches light
        const t = 0.3 + (u + 1) * 0.28 + (v * Math.sign(-dx || 1) > 0 ? 0.12 : -0.05);
        b.pset(x, y, R.leaf[1 + P.band(P.clamp(t), 5, x, y, 0.3)]);
      }
    pline(b, Math.round(bx + dx * 2), Math.round(by + dy * 2), Math.round(bx + dx * (len - 1)), Math.round(by + dy * (len - 1)), R.leaf[li % 2 ? 2 : 1]);
  });
}

function calendar(b) {
  fill(b, 124, 14, 16, 20, R.cream[5]);
  fill(b, 124, 14, 16, 4, R.brick[3]);
  hline(b, 124, 14, 16, R.brick[4]);
  vline(b, 139, 14, 20, R.cream[2]);
  hline(b, 124, 33, 16, R.cream[2]);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) b.pset(126 + c * 3, 20 + r * 3, r === 2 && c === 3 ? R.brick[3] : R.cream[1]);
  b.pset(132, 12, R.steel[2]);
  b.pset(132, 13, R.steel[4]);
}

function clock(b) {
  ellipse(b, 205, 22, 7, 7, R.wood[3]);
  ellipse(b, 205, 22, 6, 6, R.cream[5]);
  for (let i = 0; i < 12; i += 3) {
    const a = (i / 12) * Math.PI * 2;
    b.pset(Math.round(205 + Math.sin(a) * 5), Math.round(22 - Math.cos(a) * 5), R.wood[2]);
  }
  pline(b, 205, 22, 205, 18, R.char[2]);
  pline(b, 205, 22, 208, 23, R.char[2]);
  b.pset(205, 22, R.brick[3]);
}

function photoAndNotes(b) {
  // a small framed photo of a mountain trip
  fill(b, 182, 34, 12, 10, R.wood[4]);
  fill(b, 183, 35, 10, 8, R.sky[3]);
  glyph(b, 183, 38, ["...a......", "..aba..a..", ".abbba.ab.", "abbbbbabbb", "cccccccccc"], { a: R.cream[4], b: R.teal[3], c: R.leaf[3] });
  hline(b, 182, 43, 12, R.wood[2]);
  // sticky notes
  fill(b, 196, 36, 6, 6, R.amber[5]);
  hline(b, 197, 38, 4, R.amber[3]);
  hline(b, 197, 40, 3, R.amber[3]);
  fill(b, 203, 38, 6, 6, R.sage[6]);
  hline(b, 204, 40, 4, R.sage[4]);
}

function poster(b) {
  // a pinned schematic poster between the window and the bookshelf? -> above the workbench shelf area is busy,
  // so it goes on the far right wall edge
  fill(b, 312, 10, 8, 30, R.cream[4]);
  vline(b, 312, 10, 30, R.cream[2]);
  for (let y = 14; y < 38; y += 4) hline(b, 314, y, 5, R.teal[3]);
}

function build() {
  const b = sprite(0, 0, W, H);
  wall(b);
  floor(b);
  shadows(b);
  rug(b);
  windowFrame(b);
  curtains(b);
  sillPlants(b);
  floorPlant(b);
  calendar(b);
  clock(b);
  photoAndNotes(b);
  poster(b);
  return b;
}

module.exports = { build, W, H, WIN, PANE, WALL_BOTTOM, FLOOR_TOP, winLight };
