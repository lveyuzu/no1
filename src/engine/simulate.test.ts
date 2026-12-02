import { describe, expect, it } from "vitest";
import { addComponent, canConnect, connect, emptyCircuit, removeComponent, setInputCount, toggleInput } from "./circuit";
import { simulate } from "./simulate";
import { truthTable } from "./truthTable";
import type { Circuit, ComponentKind } from "./types";

/** Tiny builder: parts by name, wires as "from>to:pin". */
function build(parts: Record<string, ComponentKind | [ComponentKind, number]>, wires: string[]): { c: Circuit; id: Record<string, string> } {
  let c = emptyCircuit();
  const id: Record<string, string> = {};
  let y = 0;
  for (const [name, spec] of Object.entries(parts)) {
    const [kind, inputs] = Array.isArray(spec) ? spec : [spec, undefined];
    const r = addComponent(c, kind, 0, y++, { label: name, ...(inputs ? { inputs } : {}) });
    c = r.circuit;
    id[name] = r.component.id;
  }
  for (const w of wires) {
    const [from, rest] = w.split(">");
    const [to, pin] = rest.split(":");
    const r = connect(c, { component: id[from], pin: 0 }, { component: id[to], pin: Number(pin ?? 0) });
    if (!r.check.ok) throw new Error(`${w}: ${r.check.reason}`);
    c = r.circuit;
  }
  return { c, id };
}

describe("signal propagation", () => {
  it("passes an input straight to an output", () => {
    const { c, id } = build({ A: "INPUT", Q: "OUTPUT" }, ["A>Q"]);
    expect(simulate(c).output[id.Q]).toBe(0);
    expect(simulate(toggleInput(c, id.A)).output[id.Q]).toBe(1);
  });

  it("evaluates a chain of gates in order, wherever they sit", () => {
    // Q = NOT(A AND B), built with the parts added in reverse order
    const { c, id } = build({ Q: "OUTPUT", N: "NOT", G: "AND", A: "INPUT", B: "INPUT" }, ["A>G:0", "B>G:1", "G>N", "N>Q"]);
    const t = truthTable(c)!;
    expect(t.rows.map((r) => r.outputs[0])).toEqual([1, 1, 1, 0]);
    expect(simulate(c, { [id.A]: 1, [id.B]: 1 }).output[id.Q]).toBe(0);
  });

  it("fans one output out to many inputs", () => {
    const { c } = build({ A: "INPUT", G: "AND", Q: "OUTPUT" }, ["A>G:0", "A>G:1", "G>Q"]);
    expect(truthTable(c)!.rows.map((r) => r.outputs[0])).toEqual([0, 1]);
  });

  it("builds XOR from four NAND gates", () => {
    const { c } = build({ A: "INPUT", B: "INPUT", N1: "NAND", N2: "NAND", N3: "NAND", N4: "NAND", Q: "OUTPUT" }, [
      "A>N1:0", "B>N1:1", "A>N2:0", "N1>N2:1", "N1>N3:0", "B>N3:1", "N2>N4:0", "N3>N4:1", "N4>Q",
    ]);
    expect(truthTable(c)!.rows.map((r) => r.outputs[0])).toEqual([0, 1, 1, 0]);
  });

  it("uses constants", () => {
    const { c } = build({ A: "INPUT", ONE: "CONST1", G: "XOR", Q: "OUTPUT" }, ["A>G:0", "ONE>G:1", "G>Q"]);
    expect(truthTable(c)!.rows.map((r) => r.outputs[0])).toEqual([1, 0]);
  });

  it("handles 4-input gates", () => {
    const { c } = build({ A: "INPUT", B: "INPUT", C: "INPUT", D: "INPUT", G: ["AND", 4], Q: "OUTPUT" }, ["A>G:0", "B>G:1", "C>G:2", "D>G:3", "G>Q"]);
    const out = truthTable(c)!.rows.map((r) => r.outputs[0]);
    expect(out.filter((v) => v === 1)).toHaveLength(1);
    expect(out[15]).toBe(1);
  });
});

describe("missing inputs", () => {
  it("reports unconnected inputs and gives an unknown result", () => {
    const { c, id } = build({ A: "INPUT", G: "AND", Q: "OUTPUT" }, ["A>G:0", "G>Q"]);
    const r = simulate(c);
    expect(r.output[id.G]).toBeNull();
    expect(r.output[id.Q]).toBeNull();
    expect(r.issues).toContainEqual({ type: "unconnected-input", component: id.G, pin: 1 });
  });

  it("an output with no wire shows unknown", () => {
    const { c, id } = build({ Q: "OUTPUT" }, []);
    expect(simulate(c).output[id.Q]).toBeNull();
  });
});

describe("cycles", () => {
  it("refuses to create a loop", () => {
    const { c, id } = build({ A: "INPUT", G1: "OR", G2: "NOT" }, ["A>G1:0", "G1>G2"]);
    const check = canConnect(c, { component: id.G2, pin: 0 }, { component: id.G1, pin: 1 });
    expect(check.ok).toBe(false);
  });

  it("survives a loop already present in saved data", () => {
    const { c, id } = build({ A: "INPUT", G1: "OR", G2: "NOT", Q: "OUTPUT" }, ["A>G1:0", "G1>G2", "G2>Q"]);
    const looped: Circuit = { ...c, wires: [...c.wires, { id: "loop", from: { component: id.G2, pin: 0 }, to: { component: id.G1, pin: 1 } }] };
    const r = simulate(looped);
    expect(r.output[id.G1]).toBeNull();
    expect(r.output[id.G2]).toBeNull();
    expect(r.output[id.Q]).toBeNull();
    expect(r.issues.filter((i) => i.type === "cycle").map((i) => i.component)).toEqual(expect.arrayContaining([id.G1, id.G2]));
    expect(r.output[id.A]).toBe(0);
  });
});

describe("connection rules", () => {
  const { c, id } = build({ A: "INPUT", B: "INPUT", G: "AND", Q: "OUTPUT" }, ["A>G:0"]);
  it("allows output -> free input", () => expect(canConnect(c, { component: id.B, pin: 0 }, { component: id.G, pin: 1 }).ok).toBe(true));
  it("rejects a second wire into one input", () => expect(canConnect(c, { component: id.B, pin: 0 }, { component: id.G, pin: 0 }).ok).toBe(false));
  it("rejects pins that don't exist", () => {
    expect(canConnect(c, { component: id.Q, pin: 0 }, { component: id.G, pin: 1 }).ok).toBe(false); // OUTPUT has no output pin
    expect(canConnect(c, { component: id.A, pin: 0 }, { component: id.B, pin: 0 }).ok).toBe(false); // INPUT has no input pin
    expect(canConnect(c, { component: id.A, pin: 0 }, { component: id.G, pin: 5 }).ok).toBe(false);
  });
  it("rejects wiring a part to itself", () => expect(canConnect(c, { component: id.G, pin: 0 }, { component: id.G, pin: 1 }).ok).toBe(false));
  it("drops wires when a part is removed", () => expect(removeComponent(c, id.A).wires).toHaveLength(0));
  it("drops wires on removed pins when inputs shrink", () => {
    const { c: c3, id: i3 } = build({ A: "INPUT", G: ["OR", 3] }, ["A>G:2"]);
    expect(setInputCount(c3, i3.G, 2).wires).toHaveLength(0);
  });
  it("keeps locked parts", () => {
    const r = addComponent(c, "INPUT", 0, 9, { locked: true });
    expect(removeComponent(r.circuit, r.component.id).components).toHaveLength(r.circuit.components.length);
  });
});
