import { useState } from "react";
import { PARTS, partInfo } from "../content/parts";
import { inputCount, isGate, MAX_INPUTS, MIN_INPUTS, truthTable, type Circuit, type ComponentKind, type SimResult } from "../engine";
import type { CheckResult } from "../missions/check";
import type { Mission } from "../missions/missions";
import { Button, Icon } from "../ui/Pixel";
import { GateImg } from "../ui/Sprites";
import type { Selection } from "./Board";

/** Parts list. Tiles start a drag (handled by the lab) or add on click. */
export function Palette({ unlocked, allowed, fresh, onGrab }: { unlocked: ComponentKind[]; allowed?: ComponentKind[]; fresh: ComponentKind[]; onGrab: (k: ComponentKind, e: React.PointerEvent) => void }) {
  return (
    <div className="palette">
      <h3 className="panel-title">Parts</h3>
      <div className="palette-list">
        {PARTS.map((p) => {
          const have = unlocked.includes(p.kind);
          const banned = !!allowed && !allowed.includes(p.kind);
          return (
            <button
              key={p.kind}
              className={`palette-tile ${!have ? "is-locked" : ""} ${banned ? "is-banned" : ""}`}
              disabled={!have}
              title={have ? (banned ? `${p.name}: not allowed in this mission` : `${p.name}: ${p.short}`) : "Locked"}
              onPointerDown={(e) => have && onGrab(p.kind, e)}
            >
              {fresh.includes(p.kind) && <span className="new-tag">NEW</span>}
              <GateImg k={p.sprite} scale={1} dim={!have} />
              <span>{have ? p.name.replace(" gate", "") : "???"}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Inspector({ circuit, sim, selection, onInputs, onLabel, onDelete, onToggle }: {
  circuit: Circuit;
  sim: SimResult;
  selection: Selection;
  onInputs: (id: string, n: number) => void;
  onLabel: (id: string, l: string) => void;
  onDelete: () => void;
  onToggle: (id: string) => void;
}) {
  if (!selection)
    return (
      <div className="inspector">
        <h3 className="panel-title">Properties</h3>
        <p className="muted-light small">Select a part or wire to see it here.</p>
        <ul className="keys small">
          <li><kbd>Del</kbd> remove selected</li>
          <li><kbd>Wheel</kbd> zoom · drag board to pan</li>
          <li><kbd>Esc</kbd> deselect</li>
        </ul>
      </div>
    );
  if (selection.type === "wire") {
    const w = circuit.wires.find((k) => k.id === selection.id);
    if (!w) return null;
    const v = sim.wire[w.id];
    return (
      <div className="inspector">
        <h3 className="panel-title">Wire</h3>
        <p className="prop">Carrying <span className={`bit-chip bit-${v ?? "x"}`}>{v ?? "?"}</span></p>
        <Button icon="trash" onClick={onDelete}>Cut wire</Button>
      </div>
    );
  }
  const c = circuit.components.find((k) => k.id === selection.id);
  if (!c) return null;
  const info = partInfo(c.kind);
  const out = sim.output[c.id];
  return (
    <div className="inspector">
      <h3 className="panel-title">{info.name}</h3>
      <p className="small muted-light">{info.short}</p>
      {c.kind !== "OUTPUT" && <p className="prop">Output <span className={`bit-chip bit-${out ?? "x"}`}>{out ?? "?"}</span></p>}
      {c.kind === "OUTPUT" && <p className="prop">Showing <span className={`bit-chip bit-${out ?? "x"}`}>{out ?? "?"}</span></p>}
      {isGate(c.kind) && c.kind !== "NOT" && (
        <div className="prop">
          Inputs
          <span className="stepper">
            <Button icon="minus" title="Fewer inputs" disabled={inputCount(c.kind, c.inputs) <= MIN_INPUTS} onClick={() => onInputs(c.id, inputCount(c.kind, c.inputs) - 1)} />
            <b>{inputCount(c.kind, c.inputs)}</b>
            <Button icon="plus" title="More inputs" disabled={inputCount(c.kind, c.inputs) >= MAX_INPUTS} onClick={() => onInputs(c.id, inputCount(c.kind, c.inputs) + 1)} />
          </span>
        </div>
      )}
      {(c.kind === "INPUT" || c.kind === "OUTPUT") && (
        <label className="prop">
          Label
          <input className="px-input" value={c.label ?? ""} maxLength={3} disabled={c.locked} onChange={(e) => onLabel(c.id, e.target.value)} />
        </label>
      )}
      {c.kind === "INPUT" && <Button variant="amber" onClick={() => onToggle(c.id)}>Flip to {c.value === 1 ? 0 : 1}</Button>}
      {c.locked ? <p className="small muted-light"><Icon name="lock" light /> Part of the mission: it stays on the board.</p> : <Button icon="trash" onClick={onDelete}>Remove</Button>}
    </div>
  );
}

export function MissionCard({ mission, check, done }: { mission: Mission; check: CheckResult; done: boolean }) {
  const [hint, setHint] = useState(false);
  return (
    <div className="mission-card">
      <p className="eyebrow">Mission {mission.number}</p>
      <h3 className="hand">{mission.title}</h3>
      <p className="small">{mission.objective}</p>
      <ul className="checklist small">
        {mission.conditions.map((c, i) => <li key={c} className={check.met[i] || done ? "is-met" : ""}>{c}</li>)}
      </ul>
      {!check.passed && check.problems[0] && <p className="small problem">{check.problems[0]}</p>}
      <button className="link" onClick={() => setHint(!hint)}>{hint ? "Hide hint" : "Need a hint?"}</button>
      {hint && <p className="small hint">{mission.hint}</p>}
    </div>
  );
}

/** Live truth table. In a mission it shows the target column and ticks. */
export function TruthPanel({ circuit, check, mission, current }: { circuit: Circuit; check: CheckResult | null; mission: Mission | null; current: (0 | 1)[] }) {
  if (mission && check && check.rows.length) {
    return (
      <div className="truth">
        <h3 className="panel-title">Truth table</h3>
        <table className="truth-table">
          <thead>
            <tr>
              {mission.inputs.map((l) => <th key={l}>{l}</th>)}
              {mission.outputs.map((l) => <th key={l} className="out">{l}</th>)}
              <th className="want">want</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {check.rows.map((r, i) => (
              <tr key={i} className={r.inputs.every((b, j) => b === current[j]) ? "is-now" : ""}>
                {r.inputs.map((b, j) => <td key={j}>{b}</td>)}
                {r.actual.map((v, j) => <td key={j} className={`out bit-${v ?? "x"}`}>{v ?? "?"}</td>)}
                <td className="want">{r.expected.join("")}</td>
                <td>{r.ok ? <Icon name="check" light /> : <span className="cross">·</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  const t = truthTable(circuit);
  return (
    <div className="truth">
      <h3 className="panel-title">Truth table</h3>
      {!t ? (
        <p className="small muted-light">Too many switches to list (5 at most).</p>
      ) : !t.inputs.length || !t.outputs.length ? (
        <p className="small muted-light">Add at least one switch and one lamp to see every case.</p>
      ) : (
        <table className="truth-table">
          <thead>
            <tr>
              {t.inputs.map((c, i) => <th key={c.id}>{c.label || `I${i + 1}`}</th>)}
              {t.outputs.map((c, i) => <th key={c.id} className="out">{c.label || `Q${i + 1}`}</th>)}
            </tr>
          </thead>
          <tbody>
            {t.rows.map((r, i) => (
              <tr key={i} className={r.inputs.every((b, j) => b === (t.inputs[j].value ?? 0)) ? "is-now" : ""}>
                {r.inputs.map((b, j) => <td key={j}>{b}</td>)}
                {r.outputs.map((v, j) => <td key={j} className={`out bit-${v ?? "x"}`}>{v ?? "?"}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
