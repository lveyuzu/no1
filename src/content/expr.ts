// A tiny Boolean expression language for the terminal's `truth` command:
//   NOT A, A AND B, A OR B, A NAND B, A NOR B, A XOR B, A XNOR B, (..), 0, 1
// NOT binds tightest, then AND/NAND, then XOR/XNOR, then OR/NOR. Evaluation
// goes through the same gate logic as the circuit simulator.
import { evaluateGate, type GateKind } from "../engine";

export type Expr = { t: "var"; name: string } | { t: "const"; v: 0 | 1 } | { t: "not"; e: Expr } | { t: "bin"; op: GateKind; a: Expr; b: Expr };

const LEVELS: GateKind[][] = [["OR", "NOR"], ["XOR", "XNOR"], ["AND", "NAND"]];
const SYMBOLS: Record<string, string> = { "&": "AND", "|": "OR", "^": "XOR", "!": "NOT", "~": "NOT" };

function tokenize(src: string): string[] {
  const out: string[] = [];
  const re = /\s*([A-Za-z]+|[01]|[()&|^!~])/y;
  let m: RegExpExecArray | null;
  let i = 0;
  while (i < src.length) {
    re.lastIndex = i;
    m = re.exec(src);
    if (!m) {
      if (/^\s*$/.test(src.slice(i))) break;
      throw new Error(`I don't understand "${src.slice(i).trim()[0]}".`);
    }
    out.push(SYMBOLS[m[1]] ?? m[1].toUpperCase());
    i = re.lastIndex;
  }
  return out;
}

export function parse(src: string): Expr {
  const tk = tokenize(src);
  let p = 0;
  const peek = () => tk[p];
  const level = (l: number): Expr => {
    if (l === LEVELS.length) return unary();
    let a = level(l + 1);
    while (LEVELS[l].includes(peek() as GateKind)) {
      const op = tk[p++] as GateKind;
      a = { t: "bin", op, a, b: level(l + 1) };
    }
    return a;
  };
  const unary = (): Expr => {
    const t = tk[p++];
    if (t === undefined) throw new Error("The expression ends too early.");
    if (t === "NOT") return { t: "not", e: unary() };
    if (t === "(") {
      const e = level(0);
      if (tk[p++] !== ")") throw new Error("A bracket is missing its \")\".");
      return e;
    }
    if (t === "0" || t === "1") return { t: "const", v: t === "1" ? 1 : 0 };
    if (/^[A-Z]$/.test(t)) return { t: "var", name: t };
    throw new Error(`"${t}" isn't a gate or a one-letter input.`);
  };
  const e = level(0);
  if (p < tk.length) throw new Error(`Unexpected "${tk[p]}".`);
  return e;
}

export function variables(e: Expr, acc = new Set<string>()): string[] {
  if (e.t === "var") acc.add(e.name);
  if (e.t === "not") variables(e.e, acc);
  if (e.t === "bin") {
    variables(e.a, acc);
    variables(e.b, acc);
  }
  return [...acc].sort();
}

export function evaluate(e: Expr, env: Record<string, 0 | 1>): 0 | 1 {
  switch (e.t) {
    case "var":
      return env[e.name] ?? 0;
    case "const":
      return e.v;
    case "not":
      return evaluateGate("NOT", [evaluate(e.e, env)]);
    case "bin":
      return evaluateGate(e.op, [evaluate(e.a, env), evaluate(e.b, env)]);
  }
}

/** Truth table as text lines, for the terminal. */
export function truthLines(src: string): string[] {
  const e = parse(src);
  const vars = variables(e);
  if (vars.length > 5) throw new Error("Five inputs at most, please: that's already 32 rows.");
  const head = [...vars, "|", "OUT"].join(" ");
  const lines = [head, "-".repeat(head.length)];
  for (let m = 0; m < 1 << vars.length; m++) {
    const env = Object.fromEntries(vars.map((v, i) => [v, ((m >> (vars.length - 1 - i)) & 1) as 0 | 1]));
    lines.push([...vars.map((v) => String(env[v])), "|", " " + evaluate(e, env)].join(" "));
  }
  return lines;
}
