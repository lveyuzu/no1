import type { ComponentKind, GateKind, Signal } from "./types";

export const GATE_KINDS: GateKind[] = ["AND", "OR", "NOT", "NAND", "NOR", "XOR", "XNOR"];

export const isGate = (k: ComponentKind): k is GateKind => (GATE_KINDS as string[]).includes(k);

export const MIN_INPUTS = 2;
export const MAX_INPUTS = 4;

/** Number of input pins of a component. */
export function inputCount(kind: ComponentKind, inputs?: number): number {
  if (kind === "NOT" || kind === "OUTPUT") return 1;
  if (kind === "INPUT" || kind === "CONST0" || kind === "CONST1") return 0;
  return Math.min(MAX_INPUTS, Math.max(MIN_INPUTS, inputs ?? 2));
}

/** Number of output pins of a component. */
export function outputCount(kind: ComponentKind): number {
  return kind === "OUTPUT" ? 0 : 1;
}

/**
 * Evaluates a gate from its input bits with real Boolean logic.
 * Gates with more than two inputs generalise naturally: AND is true when all
 * inputs are 1, OR when any is, XOR when an odd number are (parity).
 */
export function evaluateGate(kind: GateKind, bits: (0 | 1)[]): 0 | 1 {
  const ones = bits.filter((b) => b === 1).length;
  const n = bits.length;
  switch (kind) {
    case "AND":
      return ones === n ? 1 : 0;
    case "OR":
      return ones > 0 ? 1 : 0;
    case "NOT":
      return bits[0] === 1 ? 0 : 1;
    case "NAND":
      return ones === n ? 0 : 1;
    case "NOR":
      return ones > 0 ? 0 : 1;
    case "XOR":
      return ones % 2 === 1 ? 1 : 0;
    case "XNOR":
      return ones % 2 === 1 ? 0 : 1;
  }
}

/** Like evaluateGate, but an unknown input makes the result unknown. */
export function evaluateSignals(kind: GateKind, inputs: Signal[]): Signal {
  if (inputs.some((s) => s === null)) return null;
  return evaluateGate(kind, inputs as (0 | 1)[]);
}
