import { describe, expect, it } from "vitest";
import { addComponent, connect, type Circuit, type ComponentKind } from "../engine";
import { checkMission, missionCircuit } from "./check";
import { MISSIONS, missionById } from "./missions";

const pin = (c: Circuit, label: string) => c.components.find((k) => k.label === label)!.id;

function wire(c: Circuit, from: string, to: string, toPin = 0): Circuit {
  const r = connect(c, { component: from, pin: 0 }, { component: to, pin: toPin });
  if (!r.check.ok) throw new Error(r.check.reason);
  return r.circuit;
}
function gate(c: Circuit, kind: ComponentKind): [Circuit, string] {
  const r = addComponent(c, kind, 16, 8);
  return [r.circuit, r.component.id];
}

const m = (id: string) => missionById(id)!;

describe("mission boards", () => {
  it("every mission starts with its labelled, locked pins", () => {
    for (const mission of MISSIONS) {
      const c = missionCircuit(mission);
      expect(c.components.filter((k) => k.kind === "INPUT").map((k) => k.label)).toEqual(mission.inputs);
      expect(c.components.filter((k) => k.kind === "OUTPUT").map((k) => k.label)).toEqual(mission.outputs);
      expect(c.components.every((k) => k.locked)).toBe(true);
      expect(checkMission(c, mission).passed).toBe(false);
    }
  });
});

describe("mission 1: the first signal", () => {
  const base = missionCircuit(m("first-signal"));
  const solved = wire(base, pin(base, "A"), pin(base, "Q"));
  it("needs the wire", () => expect(checkMission(base, m("first-signal"), 5).passed).toBe(false));
  it("needs the switch to be flipped", () => {
    const r = checkMission(solved, m("first-signal"), 1);
    expect(r.behaviour).toBe(true);
    expect(r.passed).toBe(false);
  });
  it("passes once wired and flipped", () => expect(checkMission(solved, m("first-signal"), 2).passed).toBe(true));
});

describe("mission 2: AND", () => {
  const base = missionCircuit(m("two-inputs"));
  it("passes with an AND gate", () => {
    let [c, g] = gate(base, "AND");
    c = wire(wire(wire(c, pin(c, "A"), g, 0), pin(c, "B"), g, 1), g, pin(c, "Q"));
    const r = checkMission(c, m("two-inputs"));
    expect(r.rows.map((x) => x.actual[0])).toEqual([0, 0, 0, 1]);
    expect(r.passed).toBe(true);
  });
  it("fails with a plain wire from A", () => {
    const c = wire(base, pin(base, "A"), pin(base, "Q"));
    expect(checkMission(c, m("two-inputs")).passed).toBe(false);
  });
  it("fails with OR instead of AND", () => {
    let [c, g] = gate(base, "OR");
    c = wire(wire(wire(c, pin(c, "A"), g, 0), pin(c, "B"), g, 1), g, pin(c, "Q"));
    const r = checkMission(c, m("two-inputs"));
    expect(r.behaviour).toBe(false);
    expect(r.passed).toBe(false);
  });
});

describe("mission 3: OR", () => {
  it("passes with an OR gate", () => {
    const base = missionCircuit(m("different-way"));
    let [c, g] = gate(base, "OR");
    c = wire(wire(wire(c, pin(c, "A"), g, 0), pin(c, "B"), g, 1), g, pin(c, "Q"));
    expect(checkMission(c, m("different-way")).passed).toBe(true);
  });
});

describe("mission 4: NOT", () => {
  const base = missionCircuit(m("inverter"));
  it("passes with a NOT gate", () => {
    let [c, g] = gate(base, "NOT");
    c = wire(wire(c, pin(c, "A"), g), g, pin(c, "Q"));
    expect(checkMission(c, m("inverter")).passed).toBe(true);
  });
  it("a NAND acting as NOT gives the right behaviour but breaks the 'use a NOT gate' rule", () => {
    let [c, g] = gate(base, "NAND");
    c = wire(wire(wire(c, pin(c, "A"), g, 0), pin(c, "A"), g, 1), g, pin(c, "Q"));
    const r = checkMission(c, m("inverter"));
    expect(r.behaviour).toBe(true);
    expect(r.passed).toBe(false);
  });
});

describe("mission 5: AND from NANDs", () => {
  const base = missionCircuit(m("universal-gate"));
  it("passes with two NANDs", () => {
    let [c, n1] = gate(base, "NAND");
    let n2: string;
    [c, n2] = gate(c, "NAND");
    c = wire(wire(c, pin(c, "A"), n1, 0), pin(c, "B"), n1, 1);
    c = wire(wire(c, n1, n2, 0), n1, n2, 1);
    c = wire(c, n2, pin(c, "Q"));
    const r = checkMission(c, m("universal-gate"));
    expect(r.passed).toBe(true);
    expect(r.met.every(Boolean)).toBe(true);
  });
  it("rejects a plain AND gate even though it behaves the same", () => {
    let [c, g] = gate(base, "AND");
    c = wire(wire(wire(c, pin(c, "A"), g, 0), pin(c, "B"), g, 1), g, pin(c, "Q"));
    const r = checkMission(c, m("universal-gate"));
    expect(r.behaviour).toBe(true);
    expect(r.passed).toBe(false);
    expect(r.met[1]).toBe(false);
  });
});
