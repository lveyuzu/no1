import { evaluateSignals, inputCount, isGate } from "./gates";
import type { Circuit, Component, Issue, Signal, SimResult } from "./types";

const key = (id: string, pin: number) => `${id}:${pin}`;

/**
 * Propagates signals through the circuit in topological order.
 *
 * Feedback loops are not supported in V1 (the editor refuses to create them),
 * but a loaded circuit may still contain one: every component on a cycle gets
 * an unknown (null) output and a "cycle" issue instead of looping forever.
 *
 * `inputs` can override the value of INPUT components by id, which is how the
 * truth table and the mission checker test every combination.
 */
export function simulate(circuit: Circuit, inputs: Record<string, 0 | 1> = {}): SimResult {
  const byId = new Map<string, Component>(circuit.components.map((c) => [c.id, c]));
  const driver = new Map<string, string>(); // input pin key -> wire id
  const wireById = new Map(circuit.wires.map((w) => [w.id, w]));
  const succ = new Map<string, Set<string>>();
  const indeg = new Map<string, number>();
  circuit.components.forEach((c) => {
    succ.set(c.id, new Set());
    indeg.set(c.id, 0);
  });

  for (const w of circuit.wires) {
    if (!byId.has(w.from.component) || !byId.has(w.to.component)) continue;
    const k = key(w.to.component, w.to.pin);
    if (driver.has(k)) continue; // a second driver on one input is ignored (the editor prevents it)
    driver.set(k, w.id);
    const s = succ.get(w.from.component)!;
    if (!s.has(w.to.component)) {
      s.add(w.to.component);
      indeg.set(w.to.component, indeg.get(w.to.component)! + 1);
    }
  }

  // Kahn's algorithm
  const order: string[] = [];
  const queue = circuit.components.filter((c) => indeg.get(c.id) === 0).map((c) => c.id);
  const deg = new Map(indeg);
  while (queue.length) {
    const id = queue.shift()!;
    order.push(id);
    for (const n of succ.get(id)!) {
      deg.set(n, deg.get(n)! - 1);
      if (deg.get(n) === 0) queue.push(n);
    }
  }
  const ordered = new Set(order);

  const result: SimResult = { output: {}, input: {}, wire: {}, issues: [] };
  const issues: Issue[] = result.issues;

  const readInput = (c: Component, pin: number): Signal => {
    const wid = driver.get(key(c.id, pin));
    if (!wid) return null;
    const w = wireById.get(wid)!;
    return result.output[w.from.component] ?? null;
  };

  const evaluate = (c: Component) => {
    const n = inputCount(c.kind, c.inputs);
    const ins: Signal[] = [];
    for (let i = 0; i < n; i++) {
      const v = readInput(c, i);
      result.input[key(c.id, i)] = v;
      ins.push(v);
      if (!driver.has(key(c.id, i))) issues.push({ type: "unconnected-input", component: c.id, pin: i });
    }
    let out: Signal;
    if (c.kind === "INPUT") out = c.id in inputs ? inputs[c.id] : (c.value ?? 0);
    else if (c.kind === "CONST0") out = 0;
    else if (c.kind === "CONST1") out = 1;
    else if (c.kind === "OUTPUT") out = ins[0];
    else if (isGate(c.kind)) out = evaluateSignals(c.kind, ins);
    else out = null;
    result.output[c.id] = out;
  };

  for (const id of order) evaluate(byId.get(id)!);

  // components on (or downstream of) a cycle
  for (const c of circuit.components) {
    if (ordered.has(c.id)) continue;
    issues.push({ type: "cycle", component: c.id });
    result.output[c.id] = null;
    const n = inputCount(c.kind, c.inputs);
    for (let i = 0; i < n; i++) result.input[key(c.id, i)] = null;
  }
  // re-read inputs of cycle members now that their sources are known as null
  for (const w of circuit.wires) {
    result.wire[w.id] = byId.has(w.from.component) ? (result.output[w.from.component] ?? null) : null;
  }

  // gates whose output goes nowhere (a hint, not an error)
  const used = new Set(circuit.wires.map((w) => w.from.component));
  for (const c of circuit.components) if (isGate(c.kind) && !used.has(c.id)) issues.push({ type: "unconnected-output", component: c.id });

  return result;
}
