/** The seven logic gates. */
export type GateKind = "AND" | "OR" | "NOT" | "NAND" | "NOR" | "XOR" | "XNOR";

/** Everything that can be placed on the circuit board. */
export type ComponentKind = GateKind | "INPUT" | "OUTPUT" | "CONST0" | "CONST1";

/** A binary signal, or null when the value is unknown (an undriven input or a cycle). */
export type Signal = 0 | 1 | null;

export interface Component {
  id: string;
  kind: ComponentKind;
  /** Grid position (top-left), in grid cells. */
  x: number;
  y: number;
  /** Number of inputs for multi-input gates (2-4). Ignored for NOT and pins. */
  inputs?: number;
  /** Name shown next to INPUT/OUTPUT pins, e.g. "A" or "Q". */
  label?: string;
  /** Current state of an INPUT switch. */
  value?: 0 | 1;
  /** Mission pins cannot be moved away or deleted. */
  locked?: boolean;
}

/** A pin on a component. Output pins and input pins are numbered separately from 0. */
export interface PinRef {
  component: string;
  pin: number;
}

/** A wire always goes from an output pin to an input pin. */
export interface Wire {
  id: string;
  from: PinRef;
  to: PinRef;
}

export interface Circuit {
  components: Component[];
  wires: Wire[];
}

export type Issue =
  | { type: "unconnected-input"; component: string; pin: number }
  | { type: "cycle"; component: string }
  | { type: "unconnected-output"; component: string };

export interface SimResult {
  /** Value on each component's output pin (outputs of OUTPUT pins are their displayed value). */
  output: Record<string, Signal>;
  /** Value arriving at each input pin, keyed "componentId:pin". */
  input: Record<string, Signal>;
  /** Value carried by each wire. */
  wire: Record<string, Signal>;
  issues: Issue[];
}
