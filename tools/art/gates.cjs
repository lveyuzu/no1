// Logic gate and pin sprites for the Circuit Lab.
// Geometry must match src/lab/geometry.ts (gateSize / pin offsets).
const { R, OUT_SHADE } = require("./palette.cjs");
const { P, sprite, fill, hline, ellipse, glyph, outline } = require("./draw.cjs");

const GATE_W = 32;
const gateH = (n) => (n <= 3 ? 32 : 40);
const inputYs = (n) => ({ 1: [16], 2: [8, 24], 3: [8, 16, 24], 4: [8, 16, 24, 32] })[n];

/** Body mask for each gate family, in sprite coords. */
function bodyMask(kind, h) {
  const c = h / 2, ry = (h - 6) / 2;
  const inv = kind === "NAND" || kind === "NOR" || kind === "XNOR" || kind === "NOT";
  const right = inv ? 24 : 27;
  if (kind === "AND" || kind === "NAND") {
    const flat = right - 13;
    return (x, y) => {
      const yy = y + 0.5 - c;
      if (Math.abs(yy) > ry) return false;
      if (x < 5) return false;
      if (x < flat) return true;
      return ((x + 0.5 - flat) / 13) ** 2 + (yy / ry) ** 2 <= 1;
    };
  }
  if (kind === "NOT") {
    return (x, y) => {
      const yy = Math.abs(y + 0.5 - c), t = (x + 0.5 - 6) / (right - 6);
      return t >= 0 && t <= 1 && yy <= 10 * (1 - t) + 0.5;
    };
  }
  // OR family: concave back, pointed front
  const shift = kind.startsWith("X") ? 3 : 0;
  return (x, y) => {
    const u = (y + 0.5 - c) / ry;
    if (Math.abs(u) > 1) return false;
    const xl = 5 + shift + 4 * (1 - u * u);
    const xr = right - (right - 5 - shift) * Math.abs(u) ** 1.8 * 0.72;
    return x + 0.5 >= xl && x + 0.5 <= xr;
  };
}

function gate(kind, n) {
  const h = gateH(n), w = GATE_W;
  const b = sprite(0, 0, w, h);
  const mask = bodyMask(kind, h);
  const inv = kind === "NAND" || kind === "NOR" || kind === "XNOR" || kind === "NOT";
  const c = h / 2;
  // body: flat cream bands lit from the top left
  const body = new P.Buf(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!mask(x, y)) continue;
      const v = 0.75 - ((x - 5) / 22) * 0.25 - ((y - 3) / (h - 6)) * 0.45;
      body.pset(x, y, R.cream[3 + P.band(P.clamp(v), 3, x, y, 0.3)]);
    }
  const ob = P.selout(body, R.cream[1], OUT_SHADE); // body outline only
  // stubs and pins
  const stub = R.steel[4];
  inputYs(n).forEach((py) => {
    let x = 0;
    while (x < w && !mask(x, py)) x++;
    hline(b, 0, py, x + 1, stub);
    hline(b, 0, py - 1, 2, R.steel[5]);
    hline(b, 0, py, 2, R.steel[5]);
  });
  // stamp the outlined body (offset by the outline growth)
  for (let y = 0; y < ob.h; y++)
    for (let x = 0; x < ob.w; x++) {
      const px = ob.px[y * ob.w + x];
      if (px >>> 24) b.pset(x - 1, y - 1, px);
    }
  if (kind.startsWith("X")) {
    // the extra back curve of XOR / XNOR
    const ry = (h - 6) / 2;
    for (let y = 3; y < h - 3; y++) {
      const u = (y + 0.5 - c) / ry;
      b.pset(Math.round(4 + 4 * (1 - u * u) - 0.5), y, R.cream[2]);
    }
  }
  let ox = 0;
  for (let x = w - 1; x >= 0; x--) if (mask(x, Math.floor(c)) || mask(x, Math.ceil(c) - 1)) { ox = x + 1; break; }
  if (inv) {
    glyph(b, ox, c - 3, [".aaa.", "abbba", "abbba", "abbba", ".aaa."], { a: R.cream[3], b: OUT_SHADE });
    ox += 5;
  } else ox += 1;
  hline(b, ox, c - 1, w - ox, stub);
  hline(b, w - 2, c - 2, 2, R.steel[5]);
  hline(b, w - 2, c - 1, 2, R.steel[5]);
  return b;
}

const DIGIT = {
  0: [".##.", "#..#", "#..#", "#..#", ".##."],
  1: [".#.", "##.", ".#.", ".#.", "###"],
};

/** Input switch, 24x16, output pin at (24, 8). */
function inputSwitch(on) {
  const b = sprite(0, 0, 24, 16);
  fill(b, 1, 2, 19, 12, R.wood[4]);
  hline(b, 1, 2, 19, R.wood[6]);
  hline(b, 1, 13, 19, R.wood[2]);
  // slot
  fill(b, 5, 6, 11, 4, R.char[2]);
  hline(b, 5, 9, 11, R.char[4]);
  // lever
  const lx = on ? 11 : 5;
  fill(b, lx, 5, 5, 6, on ? R.amber[4] : R.cream[3]);
  hline(b, lx, 5, 5, on ? R.amber[6] : R.cream[5]);
  hline(b, lx, 10, 5, on ? R.amber[2] : R.cream[1]);
  // indicator dot
  b.pset(17, 4, on ? R.amber[6] : R.char[3]);
  const o = outline(b);
  const out = sprite(0, 0, 24, 16);
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const c = o.px[y * o.w + x]; if (c >>> 24) out.pset(x - 1 + 1, y - 1 + 0, c); }
  hline(out, 21, 7, 3, R.steel[5]);
  hline(out, 21, 8, 3, R.steel[4]);
  return out;
}

/** Output lamp, 24x16, input pin at (0, 8). */
function outputLamp(on) {
  const b = sprite(0, 0, 24, 16);
  // socket
  fill(b, 4, 4, 5, 8, R.steel[3]);
  hline(b, 4, 4, 5, R.steel[5]);
  hline(b, 4, 11, 5, R.steel[2]);
  // bulb
  const ramp = on ? [R.amber[3], R.amber[4], R.amber[5], R.amber[6]] : [R.cream[1], R.cream[2], R.cream[3], R.cream[4]];
  for (let y = 1; y < 15; y++)
    for (let x = 8; x < 22; x++) {
      const u = (x + 0.5 - 15) / 6.5, v = (y + 0.5 - 8) / 6.5;
      if (u * u + v * v > 1) continue;
      const t = 0.7 - (u + v) * 0.35;
      b.pset(x, y, ramp[P.band(P.clamp(t), 4, x, y, 0.3)]);
    }
  b.pset(12, 5, on ? R.cream[6] : R.cream[5]);
  b.pset(13, 4, on ? R.cream[6] : R.cream[5]);
  // filament
  glyph(b, 13, 7, ["#.#.#", ".#.#."], { "#": on ? R.cream[6] : R.char[4] });
  const o = outline(b);
  const out = sprite(0, 0, 24, 16);
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const c = o.px[y * o.w + x]; if (c >>> 24 && x - 1 + 1 < 24) out.pset(x - 1 + 1, y - 1, c); }
  hline(out, 0, 7, 4, R.steel[5]);
  hline(out, 0, 8, 4, R.steel[4]);
  return out;
}

/** Constant source, 24x16, output pin at (24, 8). */
function constant(v) {
  const b = sprite(0, 0, 24, 16);
  const rp = v ? R.amber : R.char;
  fill(b, 2, 2, 16, 12, rp[v ? 3 : 4]);
  hline(b, 2, 2, 16, rp[v ? 5 : 6]);
  hline(b, 2, 13, 16, rp[v ? 1 : 2]);
  glyph(b, v ? 9 : 8, 5, DIGIT[v], { "#": v ? R.cream[6] : R.cream[3] });
  const o = outline(b);
  const out = sprite(0, 0, 24, 16);
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const c = o.px[y * o.w + x]; if (c >>> 24) out.pset(x - 1 + 1, y - 1, c); }
  hline(out, 20, 7, 4, R.steel[5]);
  hline(out, 20, 8, 4, R.steel[4]);
  return out;
}

const KINDS = ["AND", "OR", "XOR", "NAND", "NOR", "XNOR"];

function all() {
  const out = {};
  KINDS.forEach((k) => [2, 3, 4].forEach((n) => (out[`${k}_${n}`] = gate(k, n))));
  out.NOT_1 = gate("NOT", 1);
  out.INPUT_0 = inputSwitch(false);
  out.INPUT_1 = inputSwitch(true);
  out.OUTPUT_0 = outputLamp(false);
  out.OUTPUT_1 = outputLamp(true);
  out.CONST0 = constant(0);
  out.CONST1 = constant(1);
  return out;
}

module.exports = { all, gate, GATE_W, gateH, inputYs };
