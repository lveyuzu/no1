import { describe, expect, it } from "vitest";
import { resolveTime } from "./time";

const at = (h: number) => new Date(2026, 0, 1, h, 30);

describe("time of day", () => {
  it("keeps a fixed choice", () => expect(resolveTime("night", at(12))).toBe("night"));
  it("follows the clock on auto", () => {
    expect(resolveTime("auto", at(6))).toBe("night");
    expect(resolveTime("auto", at(7))).toBe("day");
    expect(resolveTime("auto", at(16))).toBe("day");
    expect(resolveTime("auto", at(18))).toBe("dusk");
    expect(resolveTime("auto", at(20))).toBe("night");
    expect(resolveTime("auto", at(0))).toBe("night");
  });
});
