import { useEffect, useRef, useState } from "react";
import { sfx } from "../audio/sound";
import { truthLines } from "../content/expr";
import { PARTS } from "../content/parts";
import { currentMission, MISSIONS } from "../missions/missions";
import { useGame } from "../state/store";
import { Button, Overlay } from "../ui/Pixel";

const BOOT = ["KERNEL/OS v0.1  (c) the workshop", "640K RAM OK.  1 floppy drive.  0 worries.", "", "Type HELP and press Enter."];

const HELP = [
  "HELP            this list",
  "STATUS          your progress",
  "MISSIONS        the notebook, in text",
  "PARTS           unlocked components",
  "TRUTH <expr>    truth table of an expression",
  "                e.g.  TRUTH A AND NOT B",
  "LAB             walk over to the workbench",
  "CLEAR           wipe the screen",
  "EXIT            step away from the desk",
  "",
  "More programs arrive in a later update...",
];

export function Terminal() {
  const close = useGame((s) => s.closeOverlay);
  const goToLab = useGame((s) => s.goToLab);
  const progress = useGame((s) => s.progress);
  const [lines, setLines] = useState<string[]>(BOOT);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [hIdx, setHIdx] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [lines]);
  useEffect(() => field.current?.focus(), []);

  const run = (raw: string) => {
    const cmd = raw.trim();
    const [head, ...rest] = cmd.split(/\s+/);
    const out: string[] = [`> ${cmd}`];
    switch ((head ?? "").toUpperCase()) {
      case "":
        break;
      case "HELP":
        out.push(...HELP);
        break;
      case "STATUS": {
        const next = currentMission(progress.completed);
        out.push(`Missions done: ${progress.completed.length}/${MISSIONS.length}`, `Parts unlocked: ${progress.unlocked.length}/${PARTS.length}`, next ? `Next up: mission ${next.number}, ${next.title}` : "All first missions complete. Nice work!");
        break;
      }
      case "MISSIONS":
        MISSIONS.forEach((m) => out.push(`${progress.completed.includes(m.id) ? "[x]" : "[ ]"} ${m.number}. ${m.title}`));
        break;
      case "PARTS":
        PARTS.forEach((p) => out.push(`${progress.unlocked.includes(p.kind) ? " + " : " - "}${p.name}`));
        break;
      case "TRUTH":
        if (!rest.length) out.push("Usage: TRUTH A OR B");
        else
          try {
            out.push(...truthLines(rest.join(" ")));
          } catch (e) {
            out.push(`?? ${(e as Error).message}`);
          }
        break;
      case "LAB":
        goToLab(null);
        return;
      case "CLEAR":
        setLines([]);
        return;
      case "EXIT":
        close();
        return;
      case "DATE":
        out.push(new Date().toString());
        break;
      case "WHOAMI":
        out.push("an apprentice computer engineer");
        break;
      default:
        out.push(`Unknown command "${head}". Try HELP.`);
    }
    setLines((l) => [...l, ...out, ""]);
  };

  return (
    <Overlay onClose={() => { sfx.close(); close(); }} label="Computer terminal">
      <div className="terminal px-panel px-panel-screen" onClick={() => field.current?.focus()}>
        <div className="terminal-screen" ref={box}>
          {lines.map((l, i) => <div key={i} className="term-line">{l || "\u00a0"}</div>)}
          <form
            className="term-input"
            onSubmit={(e) => {
              e.preventDefault();
              run(input);
              if (input.trim()) setHistory((h) => [input, ...h].slice(0, 30));
              setHIdx(-1);
              setInput("");
            }}
          >
            <span>&gt;</span>
            <input
              ref={field}
              value={input}
              spellCheck={false}
              autoComplete="off"
              aria-label="Terminal command"
              onChange={(e) => {
                setInput(e.target.value);
                sfx.type();
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowUp" && history.length) {
                  const i = Math.min(history.length - 1, hIdx + 1);
                  setHIdx(i);
                  setInput(history[i]);
                  e.preventDefault();
                } else if (e.key === "ArrowDown") {
                  const i = hIdx - 1;
                  setHIdx(Math.max(-1, i));
                  setInput(i >= 0 ? history[i] : "");
                  e.preventDefault();
                }
              }}
            />
          </form>
        </div>
        <div className="terminal-foot">
          <span className="led" /> KERNEL/OS
          <Button icon="close" onClick={close} title="Step away" />
        </div>
      </div>
    </Overlay>
  );
}
