// UI sprites: 9-slice panels, buttons, stamp, paper and icons.
const { R, OUT_SHADE } = require("./palette.cjs");
const { P, sprite, fill, hline, vline, ellipse, glyph } = require("./draw.cjs");

/** Cream paper panel, 24x24, slice 8. */
function paperPanel() {
  const b = sprite(0, 0, 24, 24);
  fill(b, 1, 1, 22, 22, R.cream[5]);
  hline(b, 2, 0, 20, OUT_SHADE); hline(b, 2, 23, 20, OUT_SHADE);
  vline(b, 0, 2, 20, OUT_SHADE); vline(b, 23, 2, 20, OUT_SHADE);
  [[1, 1], [22, 1], [1, 22], [22, 22]].forEach(([x, y]) => b.pset(x, y, OUT_SHADE));
  hline(b, 2, 1, 20, R.cream[6]);
  vline(b, 1, 2, 20, R.cream[6]);
  hline(b, 2, 22, 20, R.cream[3]);
  vline(b, 22, 2, 20, R.cream[3]);
  hline(b, 3, 21, 18, R.cream[4]);
  return b;
}

/** Dark wood frame panel, 24x24, slice 8. */
function woodPanel() {
  const b = sprite(0, 0, 24, 24);
  fill(b, 1, 1, 22, 22, R.wood[4]);
  hline(b, 2, 0, 20, OUT_SHADE); hline(b, 2, 23, 20, OUT_SHADE);
  vline(b, 0, 2, 20, OUT_SHADE); vline(b, 23, 2, 20, OUT_SHADE);
  [[1, 1], [22, 1], [1, 22], [22, 22]].forEach(([x, y]) => b.pset(x, y, OUT_SHADE));
  hline(b, 2, 1, 20, R.wood[6]);
  vline(b, 1, 2, 20, R.wood[5]);
  hline(b, 2, 22, 20, R.wood[2]);
  vline(b, 22, 2, 20, R.wood[3]);
  // inner recessed area
  fill(b, 5, 5, 14, 14, R.wood[1]);
  hline(b, 5, 5, 14, R.wood[0]);
  vline(b, 5, 5, 14, R.wood[0]);
  hline(b, 5, 18, 14, R.wood[5]);
  vline(b, 18, 5, 14, R.wood[5]);
  [[3, 3], [20, 3], [3, 20], [20, 20]].forEach(([x, y]) => b.pset(x, y, R.amber[4])); // brass tacks
  return b;
}

/** Inset dark screen panel (terminal), 24x24, slice 8. */
function screenPanel() {
  const b = sprite(0, 0, 24, 24);
  fill(b, 0, 0, 24, 24, R.cream[3]);
  hline(b, 0, 0, 24, R.cream[5]); vline(b, 0, 0, 24, R.cream[4]);
  hline(b, 0, 23, 24, R.cream[1]); vline(b, 23, 0, 24, R.cream[1]);
  fill(b, 4, 4, 16, 16, R.char[1]);
  hline(b, 4, 4, 16, R.cream[1]); vline(b, 4, 4, 16, R.cream[1]);
  hline(b, 4, 19, 16, R.cream[4]); vline(b, 19, 4, 16, R.cream[4]);
  return b;
}

/** Button, 12x12, slice 4. kind: cream | amber | teal; pressed shifts the bevel. */
function button(kind, pressed) {
  const rp = kind === "amber" ? R.amber : kind === "teal" ? R.teal : R.cream;
  const base = kind === "cream" ? 4 : 4, b = sprite(0, 0, 12, 12);
  fill(b, 1, 1, 10, 10, rp[base]);
  hline(b, 2, 0, 8, OUT_SHADE); hline(b, 2, 11, 8, OUT_SHADE);
  vline(b, 0, 2, 8, OUT_SHADE); vline(b, 11, 2, 8, OUT_SHADE);
  [[1, 1], [10, 1], [1, 10], [10, 10]].forEach(([x, y]) => b.pset(x, y, OUT_SHADE));
  if (!pressed) {
    hline(b, 2, 1, 8, rp[base + 2] ?? rp[base + 1]);
    hline(b, 2, 9, 8, rp[base - 2]);
    hline(b, 2, 10, 8, rp[base - 2]);
  } else {
    hline(b, 2, 1, 8, rp[base - 2]);
    hline(b, 2, 10, 8, rp[base - 1]);
  }
  return b;
}

/** Lined notebook paper tile, 16x12. */
function paperTile() {
  const b = sprite(0, 0, 16, 12);
  fill(b, 0, 0, 16, 12, R.cream[5]);
  hline(b, 0, 11, 16, R.teal[6]);
  b.pset(5, 4, R.cream[4]);
  b.pset(12, 8, R.cream[4]);
  return b;
}

/** Ink stamp "DONE" with a check mark, 34x34. */
function stampDone() {
  const b = sprite(0, 0, 34, 34);
  const ink = R.brick[3], soft = R.brick[4];
  for (let y = 0; y < 34; y++)
    for (let x = 0; x < 34; x++) {
      const d = Math.hypot(x + 0.5 - 17, y + 0.5 - 17);
      if ((d <= 16.5 && d >= 14) || (d <= 12.5 && d >= 11.5)) b.pset(x, y, P.hash(x, y, 9) > 0.86 ? soft : ink);
    }
  P.text(b, 10, 9, "DONE", ink, 1);
  glyph(b, 11, 17, [
    "..........##",
    ".........##.",
    "##......##..",
    ".##....##...",
    "..##..##....",
    "...####.....",
    "....##......",
  ], { "#": ink });
  // worn ink: knock out a few pixels
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(P.hash(i, 1, 3) * 34), y = Math.floor(P.hash(i, 2, 3) * 34);
    if (b.get(x, y) >>> 24 && P.hash(i, 3, 3) > 0.5) b.pset(x, y, 0);
  }
  return b;
}

// 9x9 icons, drawn on a 1px grid. '#' = ink, 'o' = light, '.' = clear
const ICONS = {
  sound: ["....#....", "...##..#.", "#####...#", "#####.#.#", "#####.#.#", "#####.#.#", "#####...#", "...##..#.", "....#...."],
  mute: ["....#....", "...##....", "#####....", "#####.#.#", "#####..#.", "#####.#.#", "#####....", "...##....", "....#...."],
  music: ["...######", "...######", "...#....#", "...#....#", "...#....#", ".###..###", "####.####", "####.####", ".##...##."],
  sun: ["....#....", ".#.....#.", "...###...", "..#####..", "#.#####.#", "..#####..", "...###...", ".#.....#.", "....#...."],
  moon: ["...###...", ".####....", ".###.....", "###......", "###......", "###......", ".###....#", ".######..", "...###..."],
  close: ["##.....##", "###...###", ".###.###.", "..#####..", "...###...", "..#####..", ".###.###.", "###...###", "##.....##"],
  back: ["...#.....", "..##.....", ".########", "#########", ".########", "..##.....", "...#.....", ".........", "........."],
  check: ["........#", ".......##", "......##.", "#....##..", "##..##...", ".####....", "..##.....", ".........", "........."],
  lock: ["..#####..", ".##...##.", ".#.....#.", ".#.....#.", "#########", "####.####", "####.####", "#########", "#########"],
  star: ["....#....", "...###...", "#########", ".#######.", "..#####..", "..#####..", ".###.###.", ".##...##.", "#.......#"],
  motion: [".........", ".##...##.", "#..#.#..#", ".....#...", ".........", ".##...##.", "#..#.#..#", ".....#...", "........."],
  still: ["##....##.", "##....##.", "##....##.", "##....##.", "##....##.", "##....##.", "##....##.", "##....##.", "##....##."],
  gear: ["...#.#...", ".#######.", ".##...##.", "##.....##", ".#..#..#.", "##.....##", ".##...##.", ".#######.", "...#.#..."],
  rain: ["..#####..", ".#######.", "#########", ".#######.", ".........", ".#..#..#.", "#..#..#..", ".........", ".#..#..#."],
  play: ["##.......", "####.....", "######...", "########.", "#########", "########.", "######...", "####.....", "##......."],
  trash: ["...###...", "#########", ".........", ".#######.", ".#.#.#.#.", ".#.#.#.#.", ".#.#.#.#.", ".#.#.#.#.", "..#####.."],
  reset: ["..####...", ".#....##.", "#....###.", "#.....##.", "#........", "#.......#", ".#.....#.", "..#####..", "........."],
  plus: ["...###...", "...###...", "...###...", "#########", "#########", "#########", "...###...", "...###...", "...###..."],
  minus: [".........", ".........", ".........", "#########", "#########", "#########", ".........", ".........", "........."],
  fit: ["###...###", "#.......#", "#.......#", ".........", "...###...", ".........", "#.......#", "#.......#", "###...###"],
};

function icon(rows, color) {
  const b = sprite(0, 0, 9, 9);
  glyph(b, 0, 0, rows, { "#": color });
  return b;
}

function all() {
  const out = {
    panel_paper: paperPanel(),
    panel_wood: woodPanel(),
    panel_screen: screenPanel(),
    btn_cream: button("cream", false),
    btn_cream_down: button("cream", true),
    btn_amber: button("amber", false),
    btn_amber_down: button("amber", true),
    btn_teal: button("teal", false),
    btn_teal_down: button("teal", true),
    paper_tile: paperTile(),
    stamp_done: stampDone(),
  };
  Object.entries(ICONS).forEach(([k, rows]) => {
    out[`icon_${k}`] = icon(rows, R.wood[1]);
    out[`icon_${k}_light`] = icon(rows, R.cream[5]);
  });
  return out;
}

module.exports = { all };
