import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { sfx } from "../audio/sound";
import { partInfo } from "../content/parts";
import {
  addComponent, emptyCircuit, removeComponent, removeWire, setInputCount, setLabel, simulate, toggleInput,
  type Circuit, type ComponentKind,
} from "../engine";
import { checkMission, missionCircuit } from "../missions/check";
import { isMissionOpen, missionById, MISSIONS } from "../missions/missions";
import { useGame } from "../state/store";
import { Button, Icon } from "../ui/Pixel";
import { GateImg } from "../ui/Sprites";
import { Board, type Selection, type View } from "./Board";
import { CELL, size, ZOOMS } from "./geometry";
import { Inspector, MissionCard, Palette, TruthPanel } from "./Panels";

const SANDBOX = "sandbox";

function sandboxCircuit(): Circuit {
  let c = emptyCircuit();
  c = addComponent(c, "INPUT", 4, 6, { label: "A" }).circuit;
  c = addComponent(c, "INPUT", 4, 14, { label: "B" }).circuit;
  c = addComponent(c, "OUTPUT", 24, 10, { label: "Q" }).circuit;
  return c;
}

export function CircuitLab({ onExit }: { onExit: (fn: () => void) => void }) {
  const activeMission = useGame((s) => s.activeMission);
  const progress = useGame((s) => s.progress);
  const settings = useGame((s) => s.settings);
  const saveCircuit = useGame((s) => s.saveCircuit);
  const countToggle = useGame((s) => s.countToggle);
  const completeMission = useGame((s) => s.completeMission);
  const goToLab = useGame((s) => s.goToLab);
  const goToWorkshop = useGame((s) => s.goToWorkshop);

  const mission = missionById(activeMission);
  const key = mission?.id ?? SANDBOX;
  const circuit = useMemo(() => progress.circuits[key] ?? (mission ? missionCircuit(mission) : sandboxCircuit()), [progress.circuits, key, mission]);
  const setCircuit = useCallback((c: Circuit) => saveCircuit(key, c), [saveCircuit, key]);

  const sim = useMemo(() => simulate(circuit), [circuit]);
  const toggles = mission ? progress.toggles[mission.id] ?? 0 : 0;
  const check = useMemo(() => (mission ? checkMission(circuit, mission, toggles) : null), [circuit, mission, toggles]);
  const done = !!mission && progress.completed.includes(mission.id);

  const [selection, setSelection] = useState<Selection>(null);
  const [message, setMessage] = useState<{ text: string; kind: "info" | "error" | "ok"; key: number } | null>(null);
  const [view, setView] = useState<View>({ zoom: 1.5, x: 40, y: 20 });
  const [ghost, setGhost] = useState<{ kind: ComponentKind; x: number; y: number; moved: boolean } | null>(null);
  const [won, setWon] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const boardRef = useRef<HTMLDivElement>(null);

  const say = useCallback((text: string, kind: "info" | "error" | "ok" = "info") => setMessage({ text, kind, key: Date.now() }), []);

  // switching boards resets selection and frames the board
  useEffect(() => {
    setSelection(null);
    setWon(null);
    setConfirmClear(false);
    fit();
    say(mission ? `Mission ${mission.number}: ${mission.objective}` : "Free build: anything you've unlocked is on the shelf.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // real behaviour decides completion
  useEffect(() => {
    if (mission && check?.passed && !progress.completed.includes(mission.id)) {
      completeMission(mission.id, mission.reward.unlocks);
      setWon(mission.id);
      sfx.success();
      window.setTimeout(() => sfx.stamp(), 500);
    }
  }, [check?.passed, mission, progress.completed, completeMission]);

  const fit = () => {
    const el = boardRef.current;
    if (!el) return;
    const cs = (progress.circuits[key] ?? circuit).components;
    if (!cs.length) return setView({ zoom: 1.5, x: 40, y: 40 });
    const xs = cs.flatMap((c) => [c.x * CELL - 16, c.x * CELL + size(c).w + 24]);
    const ys = cs.flatMap((c) => [c.y * CELL - 16, c.y * CELL + size(c).h + 16]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const r = el.getBoundingClientRect();
    const best = [...ZOOMS].reverse().find((z) => (maxX - minX) * z * 2 <= r.width - 40 && (maxY - minY) * z * 2 <= r.height - 40) ?? ZOOMS[0];
    const S = best * 2;
    setView({ zoom: best, x: Math.round(r.width / 2 - ((minX + maxX) / 2) * S), y: Math.round(r.height / 2 - ((minY + maxY) / 2) * S) });
  };

  const zoomAt = (dir: 1 | -1, cx?: number, cy?: number) => {
    const i = ZOOMS.indexOf(view.zoom) + dir;
    if (i < 0 || i >= ZOOMS.length) return;
    const r = boardRef.current!.getBoundingClientRect();
    const px = cx ?? r.width / 2, py = cy ?? r.height / 2;
    const k = ZOOMS[i] / view.zoom;
    setView({ zoom: ZOOMS[i], x: Math.round(px - (px - view.x) * k), y: Math.round(py - (py - view.y) * k) });
  };

  const toggle = (id: string) => {
    const c = circuit.components.find((k) => k.id === id);
    if (!c || c.kind !== "INPUT") return;
    sfx.toggle(c.value !== 1);
    setCircuit(toggleInput(circuit, id));
    if (mission && c.locked) countToggle(mission.id);
  };

  const deleteSelection = () => {
    if (!selection) return;
    if (selection.type === "wire") {
      setCircuit(removeWire(circuit, selection.id));
      sfx.remove();
      setSelection(null);
      say("Wire cut.");
      return;
    }
    const c = circuit.components.find((k) => k.id === selection.id);
    if (c?.locked) {
      sfx.error();
      say("Mission switches and lamps stay on the board.", "error");
      return;
    }
    setCircuit(removeComponent(circuit, selection.id));
    sfx.remove();
    setSelection(null);
    say(`${c ? partInfo(c.kind).name : "Part"} removed.`);
  };

  // keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        deleteSelection();
      } else if (e.key === "Escape") {
        if (won) setWon(null);
        else setSelection(null);
      } else if (e.key === "+" || e.key === "=") zoomAt(1);
      else if (e.key === "-") zoomAt(-1);
      else if (e.key === "0") fit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // dragging a new part from the palette
  const grab = (kind: ComponentKind, e: React.PointerEvent) => {
    e.preventDefault();
    setGhost({ kind, x: e.clientX, y: e.clientY, moved: false });
  };
  useEffect(() => {
    if (!ghost) return;
    const move = (e: PointerEvent) => setGhost((g) => g && { ...g, x: e.clientX, y: e.clientY, moved: g.moved || Math.hypot(e.clientX - g.x, e.clientY - g.y) > 3 });
    const up = (e: PointerEvent) => {
      const g = ghost;
      setGhost(null);
      const r = boardRef.current!.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (g.moved && !inside) return;
      if (mission?.allowed && !mission.allowed.includes(g.kind)) {
        sfx.error();
        say(`This mission is NAND-only: ${partInfo(g.kind).name} isn't allowed here.`, "error");
        return;
      }
      const S = view.zoom * 2;
      const tmp = addComponent(emptyCircuit(), g.kind, 0, 0).component;
      const { w, h } = size(tmp);
      const sx = g.moved ? e.clientX - r.left : r.width / 2;
      const sy = g.moved ? e.clientY - r.top : r.height / 2;
      const gx = Math.round(((sx - view.x) / S - w / 2) / CELL);
      let gy = Math.round(((sy - view.y) / S - h / 2) / CELL);
      // a click drops the part in the middle; nudge it down if that spot is taken
      if (!g.moved) while (circuit.components.some((c) => c.x === gx && c.y === gy)) gy += 3;
      const extra = g.kind === "INPUT" ? { label: nextLabel(circuit, "INPUT") } : g.kind === "OUTPUT" ? { label: nextLabel(circuit, "OUTPUT") } : {};
      const r2 = addComponent(circuit, g.kind, gx, gy, extra);
      setCircuit(r2.circuit);
      setSelection({ type: "component", id: r2.component.id });
      sfx.place();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up, { once: true });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [ghost, circuit, mission, view, setCircuit, say]);

  const resetSwitches = () => {
    setCircuit({ ...circuit, components: circuit.components.map((c) => (c.kind === "INPUT" ? { ...c, value: 0 } : c)) });
    say("All switches back to 0.");
  };
  const clearBoard = () => {
    const fresh = mission ? missionCircuit(mission) : sandboxCircuit();
    setCircuit(fresh);
    setSelection(null);
    setConfirmClear(false);
    sfx.remove();
    say("Board cleared.");
  };

  const back = () => onExit(goToWorkshop);
  const nextMission = MISSIONS.find((m) => !progress.completed.includes(m.id));
  const currentBits = mission ? mission.inputs.map((l) => (circuit.components.find((c) => c.kind === "INPUT" && c.label === l)?.value ?? 0) as 0 | 1) : [];
  const issues = sim.issues.filter((i) => i.type === "unconnected-input").length;
  const wonMission = missionById(won);

  return (
    <div className="lab">
      <header className="lab-top px-panel px-panel-wood">
        <Button icon="back" onClick={back}>Workshop</Button>
        <h1 className="lab-title">Circuit Lab</h1>
        <nav className="lab-tabs" aria-label="Boards">
          {MISSIONS.map((m) => {
            const open = isMissionOpen(m, progress.completed);
            return (
              <Button key={m.id} variant={key === m.id ? "amber" : "cream"} disabled={!open} title={open ? `Mission ${m.number}: ${m.title}` : "Locked"} onClick={() => goToLab(m.id)}>
                {progress.completed.includes(m.id) ? <Icon name="check" /> : null}
                {m.number}
              </Button>
            );
          })}
          <Button variant={key === SANDBOX ? "amber" : "cream"} title="Free build" onClick={() => goToLab(null)}>Free</Button>
        </nav>
        <div className="lab-tools">
          <Button icon="reset" title="Set every switch to 0" onClick={resetSwitches}>Reset</Button>
          {confirmClear ? (
            <span className="confirm">
              Clear board?
              <Button variant="amber" onClick={clearBoard}>Yes</Button>
              <Button onClick={() => setConfirmClear(false)}>No</Button>
            </span>
          ) : (
            <Button icon="trash" title="Clear the board" onClick={() => setConfirmClear(true)}>Clear</Button>
          )}
          <span className="zoom">
            <Button icon="minus" title="Zoom out" onClick={() => zoomAt(-1)} disabled={view.zoom === ZOOMS[0]} />
            <span className="zoom-val">{view.zoom * 100}%</span>
            <Button icon="plus" title="Zoom in" onClick={() => zoomAt(1)} disabled={view.zoom === ZOOMS[ZOOMS.length - 1]} />
            <Button icon="fit" title="Fit to circuit" onClick={fit} />
          </span>
        </div>
      </header>

      <aside className="lab-left px-panel px-panel-wood">
        <Palette unlocked={progress.unlocked} allowed={mission?.allowed} fresh={progress.fresh} onGrab={grab} />
      </aside>

      <main className="lab-board">
        <Board
          circuit={circuit}
          sim={sim}
          view={view}
          setView={setView}
          selection={selection}
          onSelect={setSelection}
          onChange={setCircuit}
          onToggle={toggle}
          onMessage={say}
          boardRef={boardRef}
          reducedMotion={settings.reducedMotion}
          onZoomAt={zoomAt}
        />
        <div className={`status status-${message?.kind ?? "info"}`} key={message?.key} role="status" aria-live="polite">
          <span className={`led ${issues ? "led-warn" : "led-ok"}`} />
          {message?.text}
          {issues > 0 && <span className="status-issues">{issues} input{issues > 1 ? "s" : ""} not connected</span>}
        </div>
      </main>

      <aside className="lab-right">
        {mission && check && (
          <div className="px-panel px-panel-paper">
            {done && <div className="stamp small" aria-label="Completed" />}
            <MissionCard mission={mission} check={check} done={done} />
          </div>
        )}
        <div className="px-panel px-panel-wood">
          <TruthPanel circuit={circuit} check={check} mission={mission} current={currentBits} />
        </div>
        <div className="px-panel px-panel-wood">
          <Inspector
            circuit={circuit}
            sim={sim}
            selection={selection}
            onInputs={(id, n) => setCircuit(setInputCount(circuit, id, n))}
            onLabel={(id, l) => setCircuit(setLabel(circuit, id, l))}
            onDelete={deleteSelection}
            onToggle={toggle}
          />
        </div>
      </aside>

      {ghost && ghost.moved && (
        <div className="ghost" style={{ left: ghost.x, top: ghost.y }}>
          <GateImg k={partInfo(ghost.kind).sprite} scale={view.zoom * 2} />
        </div>
      )}

      {wonMission && (
        <div className="overlay" role="dialog" aria-modal="true" aria-label="Mission complete">
          <div className="complete px-panel px-panel-paper">
            <div className="stamp big" />
            <p className="eyebrow">Mission {wonMission.number} complete</p>
            <h2 className="hand">{wonMission.title}</h2>
            <p>Every row of the truth table matches. That's a real working circuit.</p>
            <p className="reward"><Icon name="star" /> <strong>{wonMission.reward.title}.</strong> {wonMission.reward.text}</p>
            {wonMission.reward.unlocks.length > 0 && (
              <div className="needs">
                {wonMission.reward.unlocks.map((k) => (
                  <figure key={k}><GateImg k={partInfo(k).sprite} scale={2} /><figcaption>{partInfo(k).name}</figcaption></figure>
                ))}
              </div>
            )}
            <div className="page-actions">
              <Button variant="amber" icon="back" onClick={back}>See it in the workshop</Button>
              {nextMission && <Button icon="play" onClick={() => goToLab(nextMission.id)}>Next: {nextMission.title}</Button>}
              <Button onClick={() => setWon(null)}>Keep tinkering</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function nextLabel(c: Circuit, kind: "INPUT" | "OUTPUT") {
  const used = new Set(c.components.filter((k) => k.kind === kind).map((k) => k.label));
  const pool = kind === "INPUT" ? "ABCDEFGH" : "QRSTUVWXYZ";
  return [...pool].find((l) => !used.has(l)) ?? "";
}
