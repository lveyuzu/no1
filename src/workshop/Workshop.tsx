import { useEffect, useMemo, useRef, useState } from "react";
import { sfx } from "../audio/sound";
import { currentMission } from "../missions/missions";
import { resolveTime, useGame, type Overlay } from "../state/store";
import { WorkshopScene, type ObjectId } from "./scene";

const OBJECTS: Record<ObjectId, { name: string; hint: string; overlay?: Overlay; lab?: boolean }> = {
  notebook: { name: "Notebook", hint: "Read your missions", overlay: "notebook" },
  workbench: { name: "Workbench", hint: "Build circuits in the lab", lab: true },
  computer: { name: "Old computer", hint: "Use the terminal", overlay: "terminal" },
  bookshelf: { name: "Bookshelf", hint: "Look things up", overlay: "library" },
  shelf: { name: "Parts shelf", hint: "See your components", overlay: "shelf" },
};

/** Keyboard order: the natural path through the room. */
const ORDER: ObjectId[] = ["notebook", "workbench", "computer", "bookshelf", "shelf"];

export function Workshop({ scale, onLab }: { scale: number; onLab: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useMemo(() => new WorkshopScene(), []);
  const [ready, setReady] = useState(false);
  const [hovered, setHovered] = useState<ObjectId | null>(null);
  const [mouse, setMouse] = useState<{ x: number; y: number } | null>(null);
  const settings = useGame((s) => s.settings);
  const progress = useGame((s) => s.progress);
  const overlay = useGame((s) => s.overlay);
  const openOverlay = useGame((s) => s.openOverlay);
  const selectMission = useGame((s) => s.selectMission);

  const time = resolveTime(settings.time);

  // the scene reads the latest state from a ref inside the animation loop
  const stateRef = useRef({ time, rain: settings.rain, reducedMotion: settings.reducedMotion, hovered, progress, overlay });
  stateRef.current = { time, rain: settings.rain, reducedMotion: settings.reducedMotion, hovered, progress, overlay };

  useEffect(() => {
    let alive = true;
    scene.load().then(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, [scene]);

  useEffect(() => {
    if (!ready) return;
    const ctx = canvas.current!.getContext("2d")!;
    let raf = 0;
    const loop = (t: number) => {
      const s = stateRef.current;
      const c = s.progress.completed;
      scene.render(ctx, t, {
        time: s.time,
        rain: s.rain,
        reducedMotion: s.reducedMotion,
        hovered: s.hovered,
        ribbon: c.includes("first-signal"),
        board: c.includes("two-inputs"),
        chips: c.includes("different-way"),
        lights: c.includes("inverter"),
        certificate: c.includes("universal-gate"),
        notebookHint: !s.progress.notebookOpened,
        benchHint: s.progress.notebookOpened && c.length === 0 && !s.overlay,
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [ready, scene]);

  const activate = (id: ObjectId) => {
    const o = OBJECTS[id];
    if (o.lab) {
      sfx.click();
      onLab();
      return;
    }
    sfx.open();
    if (id === "notebook") selectMission(currentMission(progress.completed)?.id ?? "first-signal");
    openOverlay(o.overlay!);
  };

  const toArt = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * scene.width, y: ((e.clientY - r.top) / r.height) * scene.height, sx: e.clientX - r.left, sy: e.clientY - r.top };
  };

  const onMove = (e: React.PointerEvent) => {
    const p = toArt(e);
    const hit = scene.hitTest(p.x, p.y);
    if (hit !== hovered) {
      if (hit) sfx.hover();
      setHovered(hit);
    }
    setMouse({ x: p.sx, y: p.sy });
  };

  const objects = ready ? scene.objects() : [];
  const tip = hovered ? OBJECTS[hovered] : null;
  const tipBox = hovered ? objects.find((o) => o.id === hovered) : null;
  // tooltips follow the mouse; for keyboard focus they sit above the object
  const tipPos = mouse && hovered ? mouse : tipBox ? { x: (tipBox.x + tipBox.w / 2) * scale, y: tipBox.y * scale } : null;

  const next = currentMission(progress.completed);
  const ribbon = !progress.notebookOpened
    ? "Your notebook is on the desk. Maybe start there?"
    : next
      ? `Mission ${next.number}: ${next.title}. Build it at the workbench.`
      : "All first missions done! The workbench is yours for free building.";

  return (
    <div className="workshop" style={{ width: scene.width * scale, height: scene.height * scale }}>
      <canvas
        ref={canvas}
        width={scene.width}
        height={scene.height}
        className={`workshop-canvas ${hovered ? "is-pointer" : ""}`}
        style={{ width: scene.width * scale, height: scene.height * scale }}
        onPointerMove={onMove}
        onPointerLeave={() => {
          setHovered(null);
          setMouse(null);
        }}
        onClick={(e) => {
          // hit-test the click itself so taps work without a hover first
          const r = canvas.current!.getBoundingClientRect();
          const hit = scene.hitTest(((e.clientX - r.left) / r.width) * scene.width, ((e.clientY - r.top) / r.height) * scene.height);
          if (hit) activate(hit);
        }}
        aria-hidden="true"
      />
      {/* invisible, focusable stand-ins so the room works from the keyboard too */}
      <div className="workshop-keys">
        {ORDER.map((id) => {
          const o = objects.find((k) => k.id === id);
          if (!o) return null;
          return (
            <button
              key={id}
              className="workshop-key"
              style={{ left: o.x * scale, top: o.y * scale, width: o.w * scale, height: o.h * scale }}
              aria-label={`${OBJECTS[id].name}: ${OBJECTS[id].hint}`}
              onFocus={() => {
                setMouse(null);
                setHovered(id);
              }}
              onBlur={() => setHovered(null)}
              onClick={() => activate(id)}
            />
          );
        })}
      </div>
      {tip && tipPos && (
        <div className="tooltip" style={{ left: tipPos.x, top: tipPos.y }}>
          <strong>{tip.name}</strong>
          <span>{tip.hint}</span>
        </div>
      )}
      <div className="ribbon" aria-live="polite">
        <span className="ribbon-dot" />
        {ribbon}
      </div>
      {!ready && <div className="loading">Unlocking the workshop…</div>}
    </div>
  );
}
