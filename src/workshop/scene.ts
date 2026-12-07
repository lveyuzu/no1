// Renders the workshop at its native 320x180 resolution. The canvas is scaled
// up by CSS with nearest-neighbour filtering, so every art pixel stays crisp.
import { asset } from "../assets";
import layout from "./layout.json";

export type ObjectId = "computer" | "notebook" | "bookshelf" | "workbench" | "shelf";
export type Time = "day" | "dusk" | "night";

export interface SceneState {
  time: Time;
  rain: boolean;
  reducedMotion: boolean;
  hovered: ObjectId | null;
  /** Progress-driven props. */
  ribbon: boolean;
  board: boolean;
  chips: boolean;
  lights: boolean;
  certificate: boolean;
  /** Show the "!" hint above the notebook. */
  notebookHint: boolean;
  /** Show the "!" hint above the workbench. */
  benchHint: boolean;
}

type Img = HTMLImageElement;
interface Sprite {
  id: string;
  img: Img;
  x: number;
  y: number;
  w: number;
  h: number;
  interactive: boolean;
  mask?: Uint8Array;
  halo?: HTMLCanvasElement;
}

const load = (src: string) =>
  new Promise<Img>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = asset(src);
  });

const HALO = "#f2e8cf";
const hash = (i: number, s = 0) => {
  let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(s + 7, 0xc2b2ae35);
  h ^= h >>> 13;
  h = Math.imul(h, 0x27d4eb2f);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export class WorkshopScene {
  readonly width = layout.width;
  readonly height = layout.height;
  private bg!: Img;
  private sprites: Sprite[] = [];
  private extras: Record<string, Sprite> = {};
  private views: Record<Time, Img> = {} as Record<Time, Img>;
  private glows: Record<string, { img: Img; x: number; y: number }> = {};
  private ready = false;

  async load() {
    const scratch = document.createElement("canvas");
    const sctx = scratch.getContext("2d", { willReadFrequently: true })!;
    const toSprite = async (s: { id?: string; src: string; x: number; y: number; w: number; h: number; interactive?: boolean }, id: string): Promise<Sprite> => {
      const img = await load(s.src);
      const sp: Sprite = { id, img, x: s.x, y: s.y, w: s.w, h: s.h, interactive: !!s.interactive };
      if (sp.interactive) {
        scratch.width = s.w;
        scratch.height = s.h;
        sctx.clearRect(0, 0, s.w, s.h);
        sctx.drawImage(img, 0, 0);
        const data = sctx.getImageData(0, 0, s.w, s.h).data;
        sp.mask = new Uint8Array(s.w * s.h);
        for (let i = 0; i < s.w * s.h; i++) sp.mask[i] = data[i * 4 + 3] > 0 ? 1 : 0;
        sp.halo = makeHalo(img, s.w, s.h);
      }
      return sp;
    };
    const [bg, sprites, extras, views, glows] = await Promise.all([
      load(layout.background),
      Promise.all(layout.sprites.map((s) => toSprite(s, s.id))),
      Promise.all(Object.entries(layout.extras).map(async ([k, s]) => [k, await toSprite(s, k)] as const)),
      Promise.all(Object.entries(layout.windowViews).map(async ([k, v]) => [k, await load(v.src)] as const)),
      Promise.all(Object.entries(layout.glows).map(async ([k, v]) => [k, { img: await load(v.src), x: v.x, y: v.y }] as const)),
    ]);
    this.bg = bg;
    this.sprites = sprites;
    this.extras = Object.fromEntries(extras);
    this.views = Object.fromEntries(views) as Record<Time, Img>;
    this.glows = Object.fromEntries(glows);
    this.ready = true;
  }

  /** Bounding boxes of interactive objects (for keyboard focus rings and tooltips). */
  objects() {
    return this.sprites.filter((s) => s.interactive).map((s) => ({ id: s.id as ObjectId, x: s.x, y: s.y, w: s.w, h: s.h }));
  }

  /** Topmost interactive object under a point, by sprite alpha. */
  hitTest(x: number, y: number): ObjectId | null {
    for (let i = this.sprites.length - 1; i >= 0; i--) {
      const s = this.sprites[i];
      const lx = Math.floor(x - s.x), ly = Math.floor(y - s.y);
      if (lx < 0 || ly < 0 || lx >= s.w || ly >= s.h) continue;
      if (s.interactive && s.mask![ly * s.w + lx]) return s.id as ObjectId;
    }
    return null;
  }

  render(ctx: CanvasRenderingContext2D, tMs: number, st: SceneState) {
    if (!this.ready) return;
    const t = st.reducedMotion ? 0 : tMs / 1000;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. sky behind the window, then rain on it
    const pane = layout.pane;
    ctx.drawImage(this.views[st.time], pane.x, pane.y);
    if (st.rain) this.drawRain(ctx, t, st);

    // 2. room
    ctx.drawImage(this.bg, 0, 0);
    if (st.time === "day") {
      ctx.globalAlpha = st.rain ? 0.45 : 1;
      this.glow(ctx, "sun");
      ctx.globalAlpha = 1;
    }
    if (st.certificate) this.drawSprite(ctx, this.extras.certificate);
    if (st.lights) this.drawSprite(ctx, this.extras.lights);

    for (const s of this.sprites) {
      const sp = s.id === "notebook" && st.ribbon ? { ...this.extras.notebookDone, halo: s.halo, id: s.id } : s;
      if (st.hovered === s.id && s.halo) ctx.drawImage(s.halo, s.x - 1, s.y - 1);
      this.drawSprite(ctx, sp);
      if (s.id === "workbench" && st.board) this.drawSprite(ctx, this.extras.board);
      if (s.id === "shelf" && st.chips) this.drawSprite(ctx, this.extras.chips);
      if (s.id === "computer") this.drawScreen(ctx, t, st);
    }

    // 3. small living details
    this.blink(ctx, layout.towerLed, t, 0.9, "#a7c1b1", "#3f5a59");
    if (st.board) this.blink(ctx, layout.boardLed, t + 0.4, 1.3, "#d69a76", "#6b3330");
    this.steam(ctx, t, st);
    if (st.time === "day" && !st.rain && !st.reducedMotion) this.dust(ctx, t);

    // 4. lighting: darken for dusk/night, then add light sources on top
    if (st.time !== "day") {
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = st.time === "night" ? "#7a7f9c" : "#c4a898";
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.globalCompositeOperation = "lighter";
      const flicker = st.reducedMotion ? 1 : 0.92 + 0.08 * Math.sin(t * 2.1) * Math.sin(t * 0.7);
      ctx.globalAlpha = (st.time === "night" ? 1 : 0.7) * flicker;
      this.glow(ctx, "lamp");
      ctx.globalAlpha = 0.9;
      this.glow(ctx, "crt");
      if (st.lights) this.drawBulbs(ctx, t, st, true);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    } else {
      ctx.globalAlpha = 0.35;
      this.glow(ctx, "lamp");
      ctx.globalAlpha = 1;
    }
    if (st.lights) this.drawBulbs(ctx, t, st, false);

    // 5. hints
    if (st.notebookHint) this.hint(ctx, 128, 69, t);
    else if (st.benchHint) this.hint(ctx, 262, 76, t);
    ctx.restore();
  }

  private drawSprite(ctx: CanvasRenderingContext2D, s: Sprite) {
    ctx.drawImage(s.img, s.x, s.y);
  }

  private glow(ctx: CanvasRenderingContext2D, k: string) {
    const g = this.glows[k];
    if (g) ctx.drawImage(g.img, g.x, g.y);
  }

  private drawRain(ctx: CanvasRenderingContext2D, t: number, st: SceneState) {
    const p = layout.pane;
    ctx.save();
    ctx.beginPath();
    ctx.rect(p.x, p.y, p.w, p.h);
    ctx.clip();
    ctx.fillStyle = st.time === "night" ? "rgba(160,180,200,0.35)" : "rgba(242,232,207,0.45)";
    // falling streaks: rain falls ~9 m/s; at this scale that's a few px per frame
    const W = p.w + 10, H = p.h + 8;
    const mod = (v: number, m: number) => ((v % m) + m) % m;
    for (let i = 0; i < 34; i++) {
      const speed = 70 + hash(i, 1) * 30;
      const x = p.x - 5 + Math.floor(mod(hash(i, 2) * W - t * speed * 0.15, W));
      const y = p.y - 4 + Math.floor(mod(hash(i, 3) * H + t * speed, H));
      ctx.fillRect(x, y, 1, 3);
    }
    // a few drops sliding down the glass, slowly
    ctx.fillStyle = "rgba(242,232,207,0.55)";
    for (let i = 0; i < 6; i++) {
      const x = p.x + 3 + Math.floor(hash(i, 9) * (p.w - 6));
      const y = p.y + Math.floor((hash(i, 8) * p.h + t * (3 + hash(i, 7) * 4)) % p.h);
      ctx.fillRect(x, y, 1, 1);
      ctx.fillRect(x, y - 2, 1, 1);
    }
    ctx.restore();
  }

  private drawScreen(ctx: CanvasRenderingContext2D, t: number, st: SceneState) {
    const s = layout.screen;
    const phosphor = "#82a59a";
    const dim = "#3f5a59";
    // text-like lines of a terminal prompt
    const lines = [16, 10, 20, 7];
    lines.forEach((w, i) => {
      ctx.fillStyle = i === 0 ? "#d9a65a" : dim;
      for (let x = 0; x < w; x += 1) if (hash(i * 31 + x, 4) > 0.2 && (x + 1) % 5 !== 0) ctx.fillRect(s.x + 2 + x, s.y + 2 + i * 3, 1, 1);
    });
    // prompt + blinking cursor
    ctx.fillStyle = phosphor;
    ctx.fillRect(s.x + 2, s.y + 14, 2, 1);
    if (st.reducedMotion || Math.floor(t * 1.6) % 2 === 0) ctx.fillRect(s.x + 5, s.y + 13, 2, 2);
    // scanlines and a soft flicker band rolling down the glass
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    for (let y = s.y; y < s.y + s.h; y += 2) ctx.fillRect(s.x, y, s.w, 1);
    if (!st.reducedMotion) {
      const by = s.y + Math.floor((t * 6) % (s.h + 6)) - 3;
      ctx.fillStyle = "rgba(167,193,177,0.08)";
      ctx.fillRect(s.x, Math.max(s.y, by), s.w, Math.min(3, s.y + s.h - by));
    }
  }

  private blink(ctx: CanvasRenderingContext2D, p: { x: number; y: number }, t: number, rate: number, on: string, off: string) {
    ctx.fillStyle = Math.floor(t * rate) % 2 === 0 ? on : off;
    ctx.fillRect(p.x, p.y, 1, 1);
  }

  private steam(ctx: CanvasRenderingContext2D, t: number, st: SceneState) {
    const m = layout.mugSteam;
    ctx.fillStyle = "rgba(242,232,207,0.35)";
    for (let i = 0; i < 3; i++) {
      // steam rises ~2 px/s here and sways gently
      const life = st.reducedMotion ? i / 3 : ((t * 0.5 + i / 3) % 1);
      const y = m.y - Math.floor(life * 7);
      const x = m.x + Math.round(Math.sin(life * 6 + i) * 1.2);
      ctx.globalAlpha = 1 - life;
      ctx.fillRect(x, y, 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  private dust(ctx: CanvasRenderingContext2D, t: number) {
    ctx.fillStyle = "rgba(251,246,230,0.6)";
    for (let i = 0; i < 5; i++) {
      const life = (t * 0.03 + hash(i, 5)) % 1;
      const x = 80 + hash(i, 6) * 70 + life * 20;
      const y = 70 + hash(i, 7) * 50 + Math.sin(t * 0.4 + i) * 3 + life * 12;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
  }

  private drawBulbs(ctx: CanvasRenderingContext2D, t: number, st: SceneState, glowPass: boolean) {
    const colors = ["#f3dca3", "#e7c07b", "#d69a76", "#a7c1b1"];
    layout.bulbs.forEach(([x, y], i) => {
      const tw = st.reducedMotion ? 1 : 0.65 + 0.35 * Math.sin(t * 1.3 + i * 1.7);
      if (glowPass) {
        if (st.time === "day") return;
        ctx.globalAlpha = 0.8 * tw;
        const g = this.glows.bulb;
        ctx.drawImage(g.img, x - 3, y - 2);
      } else {
        ctx.globalAlpha = 0.6 + 0.4 * tw;
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(x, y, 2, 2);
      }
    });
    ctx.globalAlpha = 1;
  }

  private hint(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
    const bob = Math.round(Math.sin(t * 3) * 1.2);
    const rows = [".####.", "##aa##", "##aa##", "##aa##", "######", "##aa##", ".####.", "..##..", "...#.."];
    rows.forEach((r, j) =>
      [...r].forEach((ch, i) => {
        if (ch === ".") return;
        ctx.fillStyle = ch === "#" ? "#d9a65a" : "#302f2b";
        ctx.fillRect(x + i, y + j + bob, 1, 1);
      }),
    );
  }
}

/** A 1px light halo around a sprite's silhouette, drawn behind it on hover. */
function makeHalo(img: Img, w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w + 2;
  c.height = h + 2;
  const g = c.getContext("2d")!;
  for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) g.drawImage(img, dx, dy);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = HALO;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}
