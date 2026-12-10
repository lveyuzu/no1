import type { ComponentKind } from "../engine";

export interface PartInfo {
  kind: ComponentKind;
  name: string;
  short: string;
  /** Sprite key for the parts list (pins show their "off" state). */
  sprite: string;
  /** Mission number that unlocks it (0 = from the start). */
  unlockedBy: number;
}

export const PARTS: PartInfo[] = [
  { kind: "INPUT", name: "Switch", short: "Makes a bit. Click it to flip between 0 and 1.", sprite: "INPUT_0", unlockedBy: 0 },
  { kind: "OUTPUT", name: "Lamp", short: "Shows the bit arriving on its wire: lit means 1.", sprite: "OUTPUT_0", unlockedBy: 0 },
  { kind: "AND", name: "AND gate", short: "1 only when every input is 1.", sprite: "AND_2", unlockedBy: 1 },
  { kind: "OR", name: "OR gate", short: "1 when any input is 1.", sprite: "OR_2", unlockedBy: 2 },
  { kind: "NOT", name: "NOT gate", short: "Flips its one input: 1 becomes 0, 0 becomes 1.", sprite: "NOT_1", unlockedBy: 3 },
  { kind: "NAND", name: "NAND gate", short: "NOT-AND: 0 only when every input is 1.", sprite: "NAND_2", unlockedBy: 4 },
  { kind: "NOR", name: "NOR gate", short: "NOT-OR: 1 only when every input is 0.", sprite: "NOR_2", unlockedBy: 5 },
  { kind: "XOR", name: "XOR gate", short: "Exclusive OR: 1 when an odd number of inputs are 1.", sprite: "XOR_2", unlockedBy: 5 },
  { kind: "XNOR", name: "XNOR gate", short: "1 when an even number of inputs are 1 (for two inputs: when they match).", sprite: "XNOR_2", unlockedBy: 5 },
  { kind: "CONST0", name: "Constant 0", short: "Always sends 0.", sprite: "CONST0", unlockedBy: 5 },
  { kind: "CONST1", name: "Constant 1", short: "Always sends 1.", sprite: "CONST1", unlockedBy: 5 },
];

export const partInfo = (k: ComponentKind) => PARTS.find((p) => p.kind === k)!;
