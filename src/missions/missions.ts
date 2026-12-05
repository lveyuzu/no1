import type { ComponentKind } from "../engine";

export interface Mission {
  id: string;
  number: number;
  title: string;
  /** Short, friendly explanation (one idea per paragraph). */
  story: string[];
  objective: string;
  /** Human-readable completion conditions shown in the notebook. */
  conditions: string[];
  hint: string;
  /** Parts the player needs for this mission. */
  required: ComponentKind[];
  /** When set, no other kind of part may be on the board. */
  allowed?: ComponentKind[];
  /** At least this many of each kind must be used. */
  mustUse?: Partial<Record<ComponentKind, number>>;
  /** Mission pins placed on the board for the player. */
  inputs: string[];
  outputs: string[];
  /** The target behaviour: input bits (in label order) -> output bits. */
  expect: (bits: number[]) => number[];
  /** Mission 1 asks the player to flip the switch a few times and watch. */
  toggles?: number;
  reward: { title: string; text: string; unlocks: ComponentKind[] };
}

export const MISSIONS: Mission[] = [
  {
    id: "first-signal",
    number: 1,
    title: "The First Signal",
    story: [
      "Computers only know two things: on and off. We write them as 1 and 0. A single 1-or-0 is called a bit.",
      "A switch makes a bit. A lamp shows one. Join them with a wire and the signal travels from one to the other.",
    ],
    objective: "Wire switch A to lamp Q, then flip A on and off and watch the lamp follow.",
    conditions: ["Q shows the same bit as A", "Flip switch A at least twice"],
    hint: "Drag from the little pin on the right of the switch to the pin on the left of the lamp. Click the switch to flip it.",
    required: ["INPUT", "OUTPUT"],
    inputs: ["A"],
    outputs: ["Q"],
    expect: ([a]) => [a],
    toggles: 2,
    reward: { title: "A ribbon bookmark", text: "Your notebook gets its first ribbon, and an AND gate arrives on the parts shelf.", unlocks: ["AND"] },
  },
  {
    id: "two-inputs",
    number: 2,
    title: "Two Inputs",
    story: [
      "A gate looks at its input bits and decides on one output bit.",
      "The AND gate is strict: its output is 1 only when ALL of its inputs are 1. Think of two switches in a row on one wire: the lamp lights only if both are on.",
    ],
    objective: "Build a circuit where Q is 1 only when A AND B are both 1.",
    conditions: ["Q = 1 only when A = 1 and B = 1", "Use an AND gate"],
    hint: "Place an AND gate between the switches and the lamp. A and B go into the gate's two inputs on the left; its output on the right goes to Q.",
    required: ["INPUT", "OUTPUT", "AND"],
    mustUse: { AND: 1 },
    inputs: ["A", "B"],
    outputs: ["Q"],
    expect: ([a, b]) => [a & b],
    reward: { title: "Your first circuit board", text: "A little finished board now sits on your workbench. The OR gate is unlocked.", unlocks: ["OR"] },
  },
  {
    id: "different-way",
    number: 3,
    title: "A Different Way",
    story: [
      "The OR gate is easy-going: its output is 1 when ANY input is 1, or both.",
      "Picture two switches side by side, each able to light the lamp on its own. Only when every switch is off does the lamp go dark.",
    ],
    objective: "Build a circuit where Q is 1 when A OR B (or both) is 1.",
    conditions: ["Q = 0 only when A = 0 and B = 0", "Use an OR gate"],
    hint: "Same wiring as the AND mission, but with an OR gate in the middle. Check the truth table: three rows should light up.",
    required: ["INPUT", "OUTPUT", "OR"],
    mustUse: { OR: 1 },
    inputs: ["A", "B"],
    outputs: ["Q"],
    expect: ([a, b]) => [a | b],
    reward: { title: "A rack of chips", text: "Tubes of logic chips appear on the parts shelf. The NOT gate is unlocked.", unlocks: ["NOT"] },
  },
  {
    id: "inverter",
    number: 4,
    title: "The Inverter",
    story: [
      "The NOT gate has just one input, and it always answers the opposite: 1 becomes 0, 0 becomes 1.",
      "It's also called an inverter. The small circle on its tip is the symbol for \u201cflip the bit\u201d, and you'll see it again on other gates.",
    ],
    objective: "Make lamp Q show the opposite of switch A.",
    conditions: ["Q = 1 when A = 0", "Q = 0 when A = 1", "Use a NOT gate"],
    hint: "Put a NOT gate between A and Q. Notice the lamp is ON while the switch is OFF.",
    required: ["INPUT", "OUTPUT", "NOT"],
    mustUse: { NOT: 1 },
    inputs: ["A"],
    outputs: ["Q"],
    expect: ([a]) => [1 - a],
    reward: { title: "String lights", text: "Warm little lights now hang over your desk. The NAND gate is unlocked.", unlocks: ["NAND"] },
  },
  {
    id: "universal-gate",
    number: 5,
    title: "The Universal Gate",
    story: [
      "NAND means NOT-AND: an AND gate with an inverter built in. Its output is 0 only when all inputs are 1.",
      "Here's the surprise: with enough NAND gates you can build every other gate, and so a whole computer. That's why it's called universal.",
      "A NAND with both inputs joined to the same signal acts like a NOT gate. What happens if you flip a NAND's answer back?",
    ],
    objective: "Build an AND gate using only NAND gates.",
    conditions: ["Q = 1 only when A = 1 and B = 1", "Use only NAND gates (no AND, OR or NOT)", "Use at least two NAND gates"],
    hint: "First NAND: A and B. Second NAND: feed the first NAND's output into BOTH of its inputs. That inverts it back into AND.",
    required: ["INPUT", "OUTPUT", "NAND"],
    allowed: ["INPUT", "OUTPUT", "NAND"],
    mustUse: { NAND: 2 },
    inputs: ["A", "B"],
    outputs: ["Q"],
    expect: ([a, b]) => [a & b],
    reward: {
      title: "Workshop certificate",
      text: "A framed certificate goes on the wall. NOR, XOR, XNOR and constant 0/1 are unlocked for free building.",
      unlocks: ["NOR", "XOR", "XNOR", "CONST0", "CONST1"],
    },
  },
];

export const missionById = (id: string | null | undefined) => MISSIONS.find((m) => m.id === id) ?? null;

/** A mission is available once the one before it is done. */
export const isMissionOpen = (m: Mission, completed: string[]) => m.number === 1 || completed.includes(MISSIONS[m.number - 2].id);

/** The first mission not yet completed. */
export const currentMission = (completed: string[]) => MISSIONS.find((m) => !completed.includes(m.id)) ?? null;
