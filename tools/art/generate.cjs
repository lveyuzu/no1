// Generates every KernelCraft pixel-art asset from code.
//   node tools/art/generate.cjs          -> writes public/assets/** and src/workshop/layout.json
//   node tools/art/generate.cjs --preview -> also writes tools/art/preview/*.png for review
const fs = require("fs");
const path = require("path");
const { R } = require("./palette.cjs");
const { P, stamp } = require("./draw.cjs");
const room = require("./room.cjs");
const F = require("./furniture.cjs");
const G = require("./gates.cjs");
const U = require("./ui.cjs");

const ROOT = path.resolve(__dirname, "../..");
const OUT = path.join(ROOT, "public/assets");
const PREVIEW = process.argv.includes("--preview");
fs.mkdirSync(path.join(OUT, "workshop"), { recursive: true });

const save = (buf, rel) => {
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  P.save(buf, file);
  return "assets/" + rel;
};

// ---------- workshop ----------
const bg = room.build();
const layers = []; // draw order
const add = (id, buf, extra = {}) => {
  layers.push({ id, buf, ...extra });
  return buf;
};

add("desk", F.desk());
add("lamp", F.lamp());
add("mug", F.mug());
add("computer", F.computer(), { interactive: true });
add("notebook", F.notebook(false), { interactive: true });
add("chair", F.chair());
add("bookshelf", F.bookshelf(), { interactive: true });
add("workbench", F.workbench(), { interactive: true });
add("shelf", F.componentShelf(), { interactive: true });
const lights = F.stringLights();
const extras = {
  notebookDone: F.notebook(true),
  board: F.prizeBoard(),
  chips: F.chipTubes(),
  lights: lights.buf,
  certificate: F.certificate(),
};

const layout = {
  width: room.W,
  height: room.H,
  background: save(bg, "workshop/background.png"),
  pane: room.PANE,
  screen: F.SCREEN,
  lampLight: F.LAMP_LIGHT,
  mugSteam: F.MUG_STEAM,
  boardLed: F.BOARD_LED,
  towerLed: { x: 200, y: 109 },
  bulbs: lights.bulbs,
  sprites: layers.map((l) => ({ id: l.id, src: save(l.buf, `workshop/${l.id}.png`), x: l.buf.ox, y: l.buf.oy, w: l.buf.w, h: l.buf.h, interactive: !!l.interactive })),
  extras: Object.fromEntries(Object.entries(extras).map(([k, b]) => [k, { src: save(b, `workshop/${k}.png`), x: b.ox, y: b.oy, w: b.w, h: b.h }])),
  windowViews: Object.fromEntries(["day", "dusk", "night"].map((k) => {
    const b = F.windowView(k, room.PANE);
    return [k, { src: save(b, `workshop/window_${k}.png`), x: b.ox, y: b.oy }];
  })),
  glows: Object.fromEntries(Object.entries({
    lamp: F.glow(F.LAMP_LIGHT.x, F.LAMP_LIGHT.y + 18, 44, 28, R.amber[5], [0.04, 0.09, 0.15, 0.22]),
    crt: F.glow(F.SCREEN.x + 15, F.SCREEN.y + 9, 30, 22, R.teal[6], [0.05, 0.1]),
    bulb: F.glow(3, 3, 3.5, 3.5, R.amber[5], [0.25, 0.5]),
    sun: F.sunPatch(),
  }).map(([k, b]) => [k, { src: save(b, `workshop/glow_${k}.png`), x: b.ox, y: b.oy }])),
};
fs.writeFileSync(path.join(ROOT, "src/workshop/layout.json"), JSON.stringify(layout, null, 1));

// ---------- circuit lab + ui ----------
const gates = G.all();
const gateManifest = Object.fromEntries(Object.entries(gates).map(([k, b]) => [k, { src: save(b, `lab/${k}.png`), w: b.w, h: b.h }]));
const ui = U.all();
const uiManifest = Object.fromEntries(Object.entries(ui).map(([k, b]) => [k, save(b, `ui/${k}.png`)]));
fs.writeFileSync(path.join(ROOT, "src/assets.json"), JSON.stringify({ gates: gateManifest, ui: uiManifest }, null, 1));

// ---------- favicon: a tiny CRT ----------
{
  const { glyph } = require("./draw.cjs");
  const f = new P.Buf(16, 16);
  glyph(f, 0, 0, [
    "................",
    "..############..",
    ".#aaaaaaaaaaaab#",
    ".#acccccccccccb#",
    ".#acdddddddddcb#",
    ".#acdeedddddcbb#",
    ".#acdddeddddcbb#",
    ".#acdeedddddcbb#",
    ".#acddddffddcbb#",
    ".#acccccccccccb#",
    ".#abbbbbbbbbgbb#",
    "..############..",
    ".....#aaaa#.....",
    "....########....",
    "................",
    "................",
  ], { "#": R.wood[0], a: R.cream[5], b: R.cream[2], c: R.cream[1], d: R.char[1], e: R.teal[6], f: R.amber[4], g: R.teal[5] });
  P.save(f, path.join(ROOT, "public/favicon.png"));
}

// ---------- preview ----------
if (PREVIEW) {
  fs.mkdirSync(path.join(__dirname, "preview"), { recursive: true });
  const compose = (view, all) => {
    const c = new P.Buf(room.W, room.H);
    stamp(c, F.windowView(view, room.PANE));
    stamp(c, bg);
    layers.forEach((l) => stamp(c, l.buf));
    if (all) Object.values(extras).forEach((b) => stamp(c, b));
    return c;
  };
  const day = compose("day", false), night = compose("night", true);
  P.save(P.sheet([{ buf: day.scaled(3), label: "start (day) 3x" }, { buf: night.scaled(3), label: "all rewards (night) 3x" }, { buf: day, label: "1x" }], { cols: 1 }), path.join(__dirname, "preview/workshop.png"));
}
console.log("assets written");
