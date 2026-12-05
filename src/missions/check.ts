import { addComponent, emptyCircuit, simulate, type Circuit, type Component, type ComponentKind, type Signal } from "../engine";
import type { Mission } from "./missions";

export interface CheckRow {
  inputs: (0 | 1)[];
  expected: (0 | 1)[];
  actual: Signal[];
  ok: boolean;
}

export interface CheckResult {
  rows: CheckRow[];
  /** Every row of the truth table matches the target behaviour. */
  behaviour: boolean;
  /** Plain-language reasons the mission isn't complete yet (empty when passed). */
  problems: string[];
  /** Conditions in mission.conditions order, true when met. */
  met: boolean[];
  passed: boolean;
}

const pinsFor = (c: Circuit, kind: ComponentKind, labels: string[]) => labels.map((l) => c.components.find((k) => k.kind === kind && k.label === l));

/** Grades a circuit against a mission using its real simulated behaviour. */
export function checkMission(circuit: Circuit, m: Mission, toggles = 0): CheckResult {
  const ins = pinsFor(circuit, "INPUT", m.inputs);
  const outs = pinsFor(circuit, "OUTPUT", m.outputs);
  const problems: string[] = [];
  const rows: CheckRow[] = [];

  if (ins.some((p) => !p) || outs.some((p) => !p)) {
    problems.push(`The board needs switch${m.inputs.length > 1 ? "es" : ""} ${m.inputs.join(", ")} and lamp ${m.outputs.join(", ")}.`);
  } else {
    const n = m.inputs.length;
    for (let mask = 0; mask < 1 << n; mask++) {
      const bits = m.inputs.map((_, i) => ((mask >> (n - 1 - i)) & 1) as 0 | 1);
      const res = simulate(circuit, Object.fromEntries(ins.map((p, i) => [(p as Component).id, bits[i]])));
      const actual = outs.map((o) => res.output[(o as Component).id] ?? null);
      const expected = m.expect(bits).map((v) => (v ? 1 : 0)) as (0 | 1)[];
      rows.push({ inputs: bits, expected, actual, ok: actual.every((v, i) => v === expected[i]) });
    }
  }
  const behaviour = rows.length > 0 && rows.every((r) => r.ok);
  if (rows.length && !behaviour) {
    if (rows.some((r) => r.actual.some((v) => v === null))) problems.push("Some inputs aren't connected yet, so the lamp can't decide.");
    else problems.push("The lamp doesn't match the target for every row of the truth table yet.");
  }

  // part rules
  const count = (k: ComponentKind) => circuit.components.filter((c) => c.kind === k).length;
  const useOk: boolean[] = [];
  for (const [kind, min] of Object.entries(m.mustUse ?? {})) {
    const ok = count(kind as ComponentKind) >= (min as number);
    useOk.push(ok);
    if (!ok) problems.push(min === 1 ? `Use a ${kind} gate.` : `Use at least ${min} ${kind} gates.`);
  }
  let allowedOk = true;
  if (m.allowed) {
    const extra = [...new Set(circuit.components.map((c) => c.kind).filter((k) => !m.allowed!.includes(k)))];
    if (extra.length) {
      allowedOk = false;
      problems.push(`Only ${m.allowed.filter((k) => k !== "INPUT" && k !== "OUTPUT").join(", ")} gates are allowed here (remove: ${extra.join(", ")}).`);
    }
  }
  const togglesOk = !m.toggles || toggles >= m.toggles;
  if (!togglesOk) problems.push(`Flip switch ${m.inputs[0]} a few times and watch the lamp (${Math.min(toggles, m.toggles!)}/${m.toggles}).`);

  // map onto the mission's written conditions: behaviour first, then the rules in order
  const rules = [...(m.allowed ? [allowedOk] : []), ...useOk, ...(m.toggles ? [togglesOk] : [])];
  const met = m.conditions.map((_, i) => {
    const behaviourConds = m.conditions.length - rules.length;
    return i < behaviourConds ? behaviour : rules[i - behaviourConds];
  });

  return { rows, behaviour, problems, met, passed: behaviour && problems.length === 0 };
}

/** A fresh board for a mission: its switches on the left, its lamps on the right. */
export function missionCircuit(m: Mission): Circuit {
  let c = emptyCircuit();
  const gap = 6;
  const top = (n: number) => 10 - Math.floor(((n - 1) * gap) / 2);
  m.inputs.forEach((label, i) => {
    c = addComponent(c, "INPUT", 4, top(m.inputs.length) + i * gap, { label, locked: true }).circuit;
  });
  m.outputs.forEach((label, i) => {
    c = addComponent(c, "OUTPUT", 24, top(m.outputs.length) + i * gap, { label, locked: true }).circuit;
  });
  return c;
}
