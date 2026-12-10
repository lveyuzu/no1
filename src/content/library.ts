import type { GateKind } from "../engine";

export type Diagram =
  | { type: "bits"; bits: (0 | 1)[] }
  | { type: "gate"; gate: GateKind }
  | { type: "gates"; gates: GateKind[] }
  | { type: "nand-not" };

export interface Book {
  id: string;
  title: string;
  spine: "teal" | "brick" | "cream" | "sage" | "amber" | "forest";
  pages: { text: string[]; diagram?: Diagram }[];
}

export const BOOKS: Book[] = [
  {
    id: "binary",
    title: "Binary",
    spine: "teal",
    pages: [
      {
        text: [
          "Inside a computer, every wire is either on or off. We call on 1 and off 0.",
          "One 1-or-0 is a bit. Put bits in a row and you can count: 0, 1, 10, 11, 100... Each place is worth double the one on its right.",
        ],
        diagram: { type: "bits", bits: [1, 0, 1, 1] },
      },
      { text: ["The lamps above read 1011 in binary: 8 + 0 + 2 + 1 = 11.", "Letters, colours and sounds are all stored as long rows of bits."] },
    ],
  },
  {
    id: "gates",
    title: "Logic gates",
    spine: "sage",
    pages: [
      {
        text: [
          "A logic gate is a tiny decision-maker. It looks at its input bits on the left and puts one answer on its output on the right.",
          "Each kind of gate follows one simple rule. Wire a few together and they can add numbers, compare values or remember things.",
        ],
        diagram: { type: "gates", gates: ["AND", "OR", "NOT"] },
      },
    ],
  },
  {
    id: "and",
    title: "AND",
    spine: "amber",
    pages: [
      {
        text: ["AND outputs 1 only when all of its inputs are 1.", "Everyday AND: \u201cI'll go out if it's sunny AND I've finished my homework.\u201d"],
        diagram: { type: "gate", gate: "AND" },
      },
    ],
  },
  {
    id: "or",
    title: "OR",
    spine: "brick",
    pages: [
      {
        text: ["OR outputs 1 when at least one input is 1. It's only 0 when every input is 0.", "Everyday OR: \u201cThe doorbell rings if someone presses the front button OR the back one.\u201d"],
        diagram: { type: "gate", gate: "OR" },
      },
    ],
  },
  {
    id: "not",
    title: "NOT",
    spine: "cream",
    pages: [
      {
        text: ["NOT has one input and outputs the opposite bit. It's also called an inverter.", "The little circle on its tip means \u201cflip\u201d. Any gate drawn with that circle has a NOT built in."],
        diagram: { type: "gate", gate: "NOT" },
      },
    ],
  },
  {
    id: "nand",
    title: "NAND",
    spine: "forest",
    pages: [
      {
        text: ["NAND is AND followed by NOT. It outputs 0 only when all inputs are 1.", "It's universal: NOT, AND, OR and every other gate can be built from NANDs alone. Real chips are often made mostly of NAND gates."],
        diagram: { type: "gate", gate: "NAND" },
      },
      { text: ["Join both inputs of a NAND to the same wire and it becomes a NOT gate. Add one after another NAND and you get AND back."], diagram: { type: "nand-not" } },
    ],
  },
  {
    id: "truth",
    title: "Truth tables",
    spine: "teal",
    pages: [
      {
        text: [
          "A truth table lists every possible combination of inputs and the output for each one.",
          "With one input there are 2 rows, with two inputs 4 rows, with three 8: each new input doubles the table.",
          "The Circuit Lab builds the truth table of your circuit live, so you can check every case at once.",
        ],
        diagram: { type: "gate", gate: "XOR" },
      },
    ],
  },
];
