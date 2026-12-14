// Board geometry in "world" units = art pixels. One grid cell is 8 art pixels.
// Pin offsets must match tools/art/gates.cjs.
import { inputCount, isGate, outputCount, type Component, type Signal } from "../engine";

export const CELL = 8;

export const gateH = (n: number) => (n <= 3 ? 32 : 40);
const INPUT_YS: Record<number, number[]> = { 1: [16], 2: [8, 24], 3: [8, 16, 24], 4: [8, 16, 24, 32] };

export function size(c: Component): { w: number; h: number } {
  if (isGate(c.kind)) return { w: 32, h: c.kind === "NOT" ? 32 : gateH(inputCount(c.kind, c.inputs)) };
  return { w: 24, h: 16 };
}

/** Pin position relative to the component's top-left. */
export function pinOffset(c: Component, side: "in" | "out", i: number): { x: number; y: number } {
  const { w, h } = size(c);
  if (isGate(c.kind)) return side === "out" ? { x: w, y: h / 2 } : { x: 0, y: INPUT_YS[inputCount(c.kind, c.inputs)][i] };
  return side === "out" ? { x: 24, y: 8 } : { x: 0, y: 8 };
}

export function pinPos(c: Component, side: "in" | "out", i: number) {
  const o = pinOffset(c, side, i);
  return { x: c.x * CELL + o.x, y: c.y * CELL + o.y };
}

export function pins(c: Component) {
  const list: { side: "in" | "out"; i: number; x: number; y: number }[] = [];
  for (let i = 0; i < inputCount(c.kind, c.inputs); i++) list.push({ side: "in", i, ...pinPos(c, "in", i) });
  for (let i = 0; i < outputCount(c.kind); i++) list.push({ side: "out", i, ...pinPos(c, "out", i) });
  return list;
}

/** Which generated sprite draws this component in its current state. */
export function spriteKey(c: Component, value: Signal): string {
  if (c.kind === "INPUT") return c.value === 1 ? "INPUT_1" : "INPUT_0";
  if (c.kind === "OUTPUT") return value === 1 ? "OUTPUT_1" : "OUTPUT_0";
  if (c.kind === "CONST0" || c.kind === "CONST1") return c.kind;
  if (c.kind === "NOT") return "NOT_1";
  return `${c.kind}_${inputCount(c.kind, c.inputs)}`;
}

/** Orthogonal wire route from an output pin to an input pin. */
export function wirePath(a: { x: number; y: number }, b: { x: number; y: number }): string {
  if (b.x >= a.x + 8) {
    const mx = Math.round((a.x + b.x) / 2);
    return `M${a.x} ${a.y}H${mx}V${b.y}H${b.x}`;
  }
  // going backwards: leave to the right, run between the rows, enter from the left
  const ym = a.y === b.y ? a.y + 20 : Math.round((a.y + b.y) / 2);
  return `M${a.x} ${a.y}H${a.x + 6}V${ym}H${b.x - 6}V${b.y}H${b.x}`;
}

export const ZOOMS = [0.5, 1, 1.5, 2, 2.5, 3];
