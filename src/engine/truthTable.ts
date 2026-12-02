import { simulate } from "./simulate";
import type { Circuit, Component, Signal } from "./types";

export interface TruthRow {
  inputs: (0 | 1)[];
  outputs: Signal[];
}

export interface TruthTable {
  inputs: Component[];
  outputs: Component[];
  rows: TruthRow[];
}

export const MAX_TABLE_INPUTS = 5;

const byLabel = (a: Component, b: Component) => (a.label ?? "").localeCompare(b.label ?? "") || a.y - b.y || a.x - b.x;

/** INPUT pins in table order (by label, then top to bottom). */
export const tableInputs = (c: Circuit) => c.components.filter((k) => k.kind === "INPUT").sort(byLabel);
export const tableOutputs = (c: Circuit) => c.components.filter((k) => k.kind === "OUTPUT").sort(byLabel);

/**
 * Runs the circuit once per combination of its INPUT pins (counting up in
 * binary, first input is the most significant bit) and records every OUTPUT.
 * Returns null when there are too many inputs to list.
 */
export function truthTable(circuit: Circuit): TruthTable | null {
  const inputs = tableInputs(circuit);
  const outputs = tableOutputs(circuit);
  if (inputs.length > MAX_TABLE_INPUTS) return null;
  const rows: TruthRow[] = [];
  const n = inputs.length;
  for (let m = 0; m < 1 << n; m++) {
    const bits = inputs.map((_, i) => ((m >> (n - 1 - i)) & 1) as 0 | 1);
    const res = simulate(circuit, Object.fromEntries(inputs.map((c, i) => [c.id, bits[i]])));
    rows.push({ inputs: bits, outputs: outputs.map((o) => res.output[o.id] ?? null) });
  }
  return { inputs, outputs, rows };
}
