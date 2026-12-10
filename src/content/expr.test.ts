import { describe, expect, it } from "vitest";
import { evaluate, parse, truthLines, variables } from "./expr";

const col = (src: string) => truthLines(src).slice(2).map((l) => Number(l.trim().slice(-1)));

describe("terminal expressions", () => {
  it("parses gates by name and symbol", () => {
    expect(col("A AND B")).toEqual([0, 0, 0, 1]);
    expect(col("a | b")).toEqual([0, 1, 1, 1]);
    expect(col("!A")).toEqual([1, 0]);
    expect(col("A XOR B")).toEqual([0, 1, 1, 0]);
    expect(col("A NAND B")).toEqual([1, 1, 1, 0]);
  });
  it("respects precedence and brackets", () => {
    expect(evaluate(parse("1 OR 0 AND 0"), {})).toBe(1);
    expect(evaluate(parse("(1 OR 0) AND 0"), {})).toBe(0);
    expect(evaluate(parse("NOT 1 AND 0"), {})).toBe(0);
  });
  it("builds NOT from NAND", () => expect(col("A NAND A")).toEqual([1, 0]));
  it("lists variables in order", () => expect(variables(parse("C AND (B OR A)"))).toEqual(["A", "B", "C"]));
  it("explains mistakes", () => {
    expect(() => parse("A AND")).toThrow();
    expect(() => parse("(A OR B")).toThrow();
    expect(() => parse("A ? B")).toThrow();
  });
});
