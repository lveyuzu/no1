import { gateSprite } from "../assets";
import { evaluateGate, type GateKind } from "../engine";

/** A lab sprite at an integer scale. */
export function GateImg({ k, scale = 2, dim }: { k: string; scale?: number; dim?: boolean }) {
  const g = gateSprite(k);
  if (!g) return null;
  return <img className={`px-sprite ${dim ? "is-dim" : ""}`} src={g.src} width={g.w * scale} height={g.h * scale} alt="" draggable={false} />;
}

/** A small truth table for one gate. */
export function TruthMini({ gate }: { gate: GateKind }) {
  const rows: (0 | 1)[][] = gate === "NOT" ? [[0], [1]] : [[0, 0], [0, 1], [1, 0], [1, 1]];
  const names = gate === "NOT" ? ["A"] : ["A", "B"];
  return (
    <table className="truth-mini">
      <thead>
        <tr>
          {names.map((n) => <th key={n}>{n}</th>)}
          <th className="out">OUT</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => {
          const v = evaluateGate(gate, r);
          return (
            <tr key={i}>
              {r.map((b, j) => <td key={j}>{b}</td>)}
              <td className={`out bit-${v}`}>{v}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
