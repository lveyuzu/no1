import { describe, expect, it } from "vitest";
import { evaluateGate, evaluateSignals, inputCount, outputCount } from "./gates";
import type { GateKind } from "./types";

const combos = (n: number) => Array.from({ length: 1 << n }, (_, m) => Array.from({ length: n }, (_, i) => ((m >> i) & 1) as 0 | 1));

const truth2: Record<Exclude<GateKind, "NOT">, number[]> = {
  // rows: 00, 01, 10, 11
  AND: [0, 0, 0, 1],
  OR: [0, 1, 1, 1],
  NAND: [1, 1, 1, 0],
  NOR: [1, 0, 0, 0],
  XOR: [0, 1, 1, 0],
  XNOR: [1, 0, 0, 1],
};

describe("two-input truth tables", () => {
  for (const [kind, expected] of Object.entries(truth2)) {
    it(`${kind} matches its truth table`, () => {
      const rows: [0 | 1, 0 | 1][] = [[0, 0], [0, 1], [1, 0], [1, 1]];
      rows.forEach((r, i) => expect(evaluateGate(kind as GateKind, r)).toBe(expected[i]));
    });
  }
});

describe("NOT", () => {
  it("inverts its input", () => {
    expect(evaluateGate("NOT", [0])).toBe(1);
    expect(evaluateGate("NOT", [1])).toBe(0);
  });
});

describe("multi-input gates", () => {
  const ref: Record<Exclude<GateKind, "NOT">, (b: number[]) => number> = {
    AND: (b) => +b.every((x) => x),
    OR: (b) => +b.some((x) => x),
    NAND: (b) => +!b.every((x) => x),
    NOR: (b) => +!b.some((x) => x),
    XOR: (b) => b.reduce((a, x) => a ^ x, 0),
    XNOR: (b) => 1 - b.reduce((a, x) => a ^ x, 0),
  };
  for (const n of [3, 4])
    for (const [kind, fn] of Object.entries(ref))
      it(`${kind} with ${n} inputs`, () => {
        for (const bits of combos(n)) expect(evaluateGate(kind as GateKind, bits)).toBe(fn(bits));
      });

  it("NAND is NOT(AND) and NOR is NOT(OR) for every combination", () => {
    for (const n of [2, 3, 4])
      for (const bits of combos(n)) {
        expect(evaluateGate("NAND", bits)).toBe(1 - evaluateGate("AND", bits));
        expect(evaluateGate("NOR", bits)).toBe(1 - evaluateGate("OR", bits));
        expect(evaluateGate("XNOR", bits)).toBe(1 - evaluateGate("XOR", bits));
      }
  });
});

describe("unknown signals", () => {
  it("an unknown input makes the gate output unknown", () => {
    expect(evaluateSignals("AND", [1, null])).toBeNull();
    expect(evaluateSignals("NOT", [null])).toBeNull();
    expect(evaluateSignals("OR", [0, 1])).toBe(1);
  });
});

describe("pin counts", () => {
  it("counts pins per component kind", () => {
    expect(inputCount("NOT")).toBe(1);
    expect(inputCount("AND")).toBe(2);
    expect(inputCount("AND", 4)).toBe(4);
    expect(inputCount("OR", 9)).toBe(4);
    expect(inputCount("XOR", 1)).toBe(2);
    expect(inputCount("INPUT")).toBe(0);
    expect(inputCount("OUTPUT")).toBe(1);
    expect(outputCount("OUTPUT")).toBe(0);
    expect(outputCount("CONST1")).toBe(1);
  });
});
