import { useRef, useState } from "react";
import { gateSprite } from "../assets";
import { sfx } from "../audio/sound";
import { canConnect, connect, isGate, moveComponent, type Circuit, type Component, type PinRef, type Signal, type SimResult } from "../engine";
import { CELL, pinPos, pins, size, spriteKey, wirePath } from "./geometry";

export type Selection = { type: "component"; id: string } | { type: "wire"; id: string } | null;
export interface View {
  zoom: number;
  x: number;
  y: number;
}

interface Props {
  circuit: Circuit;
  sim: SimResult;
  view: View;
  setView: (v: View) => void;
  selection: Selection;
  onSelect: (s: Selection) => void;
  onChange: (c: Circuit) => void;
  onToggle: (id: string) => void;
  onMessage: (text: string, kind?: "info" | "error" | "ok") => void;
  boardRef: React.RefObject<HTMLDivElement>;
  reducedMotion: boolean;
  onZoomAt: (dir: 1 | -1, cx: number, cy: number) => void;
}

type Mode =
  | null
  | { type: "pan"; sx: number; sy: number; vx: number; vy: number }
  | { type: "move"; id: string; dx: number; dy: number; sx: number; sy: number; moved: boolean }
  | { type: "wire"; from: PinRef & { side: "in" | "out" }; x: number; y: number };

const sigClass = (v: Signal | undefined) => (v === 1 ? "sig-1" : v === 0 ? "sig-0" : "sig-x");

export function Board({ circuit, sim, view, setView, selection, onSelect, onChange, onToggle, onMessage, boardRef, reducedMotion, onZoomAt }: Props) {
  const [mode, setMode] = useState<Mode>(null);
  const [hoverPin, setHoverPin] = useState<string | null>(null);
  const [flash, setFlash] = useState<{ x: number; y: number; key: number } | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const S = view.zoom * 2;

  const toWorld = (cx: number, cy: number) => {
    const r = svg.current!.getBoundingClientRect();
    return { x: (cx - r.left - view.x) / S, y: (cy - r.top - view.y) / S };
  };

  const byId = new Map(circuit.components.map((c) => [c.id, c]));

  /** Which pin (if any) is under the pointer, read from data attributes. */
  const pinAt = (target: EventTarget | null) => {
    const el = (target as Element | null)?.closest?.("[data-pin]");
    if (!el) return null;
    const [component, side, pin] = el.getAttribute("data-pin")!.split("|");
    return { component, side: side as "in" | "out", pin: Number(pin) };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button === 2) return;
    svg.current?.setPointerCapture(e.pointerId);
    const w = toWorld(e.clientX, e.clientY);
    const pin = pinAt(e.target);
    if (pin && e.button === 0) {
      setMode({ type: "wire", from: pin, x: w.x, y: w.y });
      return;
    }
    const compEl = (e.target as Element).closest?.("[data-comp]");
    if (compEl && e.button === 0) {
      const c = byId.get(compEl.getAttribute("data-comp")!)!;
      setMode({ type: "move", id: c.id, dx: w.x - c.x * CELL, dy: w.y - c.y * CELL, sx: e.clientX, sy: e.clientY, moved: false });
      return;
    }
    const wireEl = (e.target as Element).closest?.("[data-wire]");
    if (wireEl && e.button === 0) {
      onSelect({ type: "wire", id: wireEl.getAttribute("data-wire")! });
      sfx.click();
      return;
    }
    // empty board: pan (left or middle button)
    onSelect(null);
    setMode({ type: "pan", sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y });
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const w = toWorld(e.clientX, e.clientY);
    const pin = pinAt(document.elementFromPoint(e.clientX, e.clientY));
    setHoverPin(pin ? `${pin.component}|${pin.side}|${pin.pin}` : null);
    if (!mode) return;
    if (mode.type === "pan") setView({ ...view, x: Math.round(mode.vx + e.clientX - mode.sx), y: Math.round(mode.vy + e.clientY - mode.sy) });
    else if (mode.type === "wire") setMode({ ...mode, x: w.x, y: w.y });
    else if (mode.type === "move") {
      const moved = mode.moved || Math.hypot(e.clientX - mode.sx, e.clientY - mode.sy) > 4;
      if (!moved) return;
      const nx = Math.round((w.x - mode.dx) / CELL), ny = Math.round((w.y - mode.dy) / CELL);
      const c = byId.get(mode.id)!;
      if (c.x !== nx || c.y !== ny) onChange(moveComponent(circuit, mode.id, nx, ny));
      if (!mode.moved) setMode({ ...mode, moved: true });
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (mode?.type === "wire") {
      const target = pinAt(document.elementFromPoint(e.clientX, e.clientY));
      if (target && !(target.component === mode.from.component && target.side === mode.from.side && target.pin === mode.from.pin)) {
        // allow dragging either way: normalise to output -> input
        const out = mode.from.side === "out" ? mode.from : target;
        const inp = mode.from.side === "out" ? target : mode.from;
        if (out.side !== "out" || inp.side !== "in") reject(target, out.side === inp.side ? (out.side === "out" ? "Two outputs can't be joined: one would shout over the other." : "Connect an input to an output, not to another input.") : "Wires go from an output to an input.");
        else {
          const r = connect(circuit, { component: out.component, pin: out.pin }, { component: inp.component, pin: inp.pin });
          if (r.check.ok) {
            onChange(r.circuit);
            sfx.connect();
            onMessage("Connected.", "ok");
          } else reject(target, r.check.reason);
        }
      }
    } else if (mode?.type === "move" && !mode.moved) {
      const c = byId.get(mode.id)!;
      onSelect({ type: "component", id: c.id });
      if (c.kind === "INPUT") onToggle(c.id);
      else sfx.click();
    } else if (mode?.type === "move" && mode.moved) sfx.place();
    setMode(null);
  };

  const reject = (t: { component: string; side: "in" | "out"; pin: number }, reason: string) => {
    const c = byId.get(t.component);
    if (c) setFlash({ ...pinPos(c, t.side, t.pin), key: Date.now() });
    sfx.error();
    onMessage(reason, "error");
  };

  const onWheel = (e: React.WheelEvent) => {
    const r = svg.current!.getBoundingClientRect();
    onZoomAt(e.deltaY < 0 ? 1 : -1, e.clientX - r.left, e.clientY - r.top);
  };

  // while dragging a wire, show which pins would accept it
  const validity = (c: Component, side: "in" | "out", i: number): "ok" | "bad" | null => {
    if (mode?.type !== "wire") return null;
    const f = mode.from;
    if (f.component === c.id && f.side === side && f.pin === i) return null;
    if (f.side === side) return "bad";
    const out = f.side === "out" ? f : { component: c.id, pin: i };
    const inp = f.side === "out" ? { component: c.id, pin: i } : f;
    return canConnect(circuit, out, inp).ok ? "ok" : "bad";
  };

  const fromPos = mode?.type === "wire" ? (() => { const c = byId.get(mode.from.component); return c ? pinPos(c, mode.from.side, mode.from.pin) : null; })() : null;

  return (
    <div className="board" ref={boardRef}>
      <svg
        ref={svg}
        className={`board-svg ${mode?.type === "pan" ? "is-panning" : ""} ${reducedMotion ? "" : "animate"}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => setMode(null)}
        onWheel={onWheel}
        onContextMenu={(e) => e.preventDefault()}
        shapeRendering="crispEdges"
      >
        <defs>
          <pattern id="grid" width={CELL * S} height={CELL * S} patternUnits="userSpaceOnUse" x={view.x} y={view.y}>
            <rect width={Math.max(1, Math.round(S / 2))} height={Math.max(1, Math.round(S / 2))} fill="#344d42" />
          </pattern>
          <pattern id="grid-major" width={CELL * S * 8} height={CELL * S * 8} patternUnits="userSpaceOnUse" x={view.x} y={view.y}>
            <rect width={Math.max(2, Math.round(S))} height={Math.max(2, Math.round(S))} fill="#426052" />
          </pattern>
        </defs>
        <rect className="board-bg" width="100%" height="100%" fill="url(#grid)" />
        <rect width="100%" height="100%" fill="url(#grid-major)" pointerEvents="none" />
        <g transform={`translate(${view.x} ${view.y}) scale(${S})`}>
          {/* wires */}
          {circuit.wires.map((w) => {
            const a = byId.get(w.from.component), b = byId.get(w.to.component);
            if (!a || !b) return null;
            const d = wirePath(pinPos(a, "out", w.from.pin), pinPos(b, "in", w.to.pin));
            const v = sim.wire[w.id];
            const sel = selection?.type === "wire" && selection.id === w.id;
            return (
              <g key={w.id} data-wire={w.id} className={`wire ${sigClass(v)} ${sel ? "is-selected" : ""}`}>
                <path d={d} className="wire-hit" />
                <path d={d} className="wire-outline" />
                <path d={d} className="wire-core" />
                {v === 1 && <path d={d} className="wire-flow" />}
              </g>
            );
          })}
          {/* fan-out junction dots */}
          {[...new Set(circuit.wires.map((w) => w.from.component))].map((id) => {
            const n = circuit.wires.filter((w) => w.from.component === id).length;
            const c = byId.get(id);
            if (n < 2 || !c) return null;
            const p = pinPos(c, "out", 0);
            return <rect key={id} x={p.x + 2} y={p.y - 1.5} width={3} height={3} className={`junction ${sigClass(sim.output[id])}`} />;
          })}
          {/* components */}
          {circuit.components.map((c) => {
            const { w, h } = size(c);
            const sp = gateSprite(spriteKey(c, sim.output[c.id]));
            const sel = selection?.type === "component" && selection.id === c.id;
            const x = c.x * CELL, y = c.y * CELL;
            return (
              <g key={c.id} data-comp={c.id} className={`comp comp-${c.kind.toLowerCase()} ${sel ? "is-selected" : ""}`}>
                {sel && <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} className="sel-box" />}
                {c.kind === "OUTPUT" && sim.output[c.id] === 1 && <path d={`M${x + 10} ${y - 2}h10l5 5v10l-5 5h-10l-5-5v-10z`} className="lamp-glow" />}
                {sp && <image href={sp.src} x={x} y={y} width={sp.w} height={sp.h} className="px-sprite" />}
                {isGate(c.kind) && (
                  <text x={x + 16} y={y - 2} className="comp-label" textAnchor="middle">
                    {c.kind}
                  </text>
                )}
                {c.kind === "INPUT" && (
                  <>
                    <text x={x - 3} y={y + 11} className="pin-label" textAnchor="end">{c.label ?? ""}</text>
                    <text x={x + 11} y={y - 2} className={`bit-label ${sigClass(c.value ?? 0)}`} textAnchor="middle">{c.value ?? 0}</text>
                  </>
                )}
                {c.kind === "OUTPUT" && (
                  <>
                    <text x={x + 27} y={y + 11} className="pin-label">{c.label ?? ""}</text>
                    <text x={x + 15} y={y - 2} className={`bit-label ${sigClass(sim.output[c.id])}`} textAnchor="middle">{sim.output[c.id] ?? "?"}</text>
                  </>
                )}
              </g>
            );
          })}
          {/* pins */}
          {circuit.components.map((c) =>
            pins(c).map((p) => {
              const k = `${c.id}|${p.side}|${p.i}`;
              const val = validity(c, p.side, p.i);
              const loose = p.side === "in" && sim.input[`${c.id}:${p.i}`] === null && !circuit.wires.some((w) => w.to.component === c.id && w.to.pin === p.i);
              return (
                <g key={k} data-pin={k} className={`pin ${hoverPin === k ? "is-hover" : ""} ${val ? `is-${val}` : ""} ${loose ? "is-loose" : ""}`}>
                  <rect x={p.x - 4} y={p.y - 4} width={8} height={8} className="pin-hit" />
                  <rect x={p.x - 1.5} y={p.y - 1.5} width={3} height={3} className="pin-dot" />
                </g>
              );
            }),
          )}
          {/* wire being dragged */}
          {mode?.type === "wire" && fromPos && (
            <path
              d={mode.from.side === "out" ? wirePath(fromPos, { x: mode.x, y: mode.y }) : wirePath({ x: mode.x, y: mode.y }, fromPos)}
              className="wire-preview"
            />
          )}
          {flash && (
            <g key={flash.key} className="flash-bad" transform={`translate(${flash.x} ${flash.y})`}>
              <rect x={-5} y={-5} width={10} height={10} />
              <path d="M-2 -2L2 2M2 -2L-2 2" />
            </g>
          )}
        </g>
      </svg>
      {circuit.components.length <= circuit.components.filter((c) => c.locked).length && circuit.wires.length === 0 && (
        <div className="board-tip">Drag parts from the left onto the board. Drag from a pin to another pin to wire them.</div>
      )}
    </div>
  );
}
