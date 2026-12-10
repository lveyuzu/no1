import { sfx } from "../audio/sound";
import { partInfo } from "../content/parts";
import { isMissionOpen, missionById, MISSIONS } from "../missions/missions";
import { useGame } from "../state/store";
import { Button, Icon, Overlay } from "../ui/Pixel";
import { GateImg } from "../ui/Sprites";

export function Notebook() {
  const close = useGame((s) => s.closeOverlay);
  const completed = useGame((s) => s.progress.completed);
  const selected = useGame((s) => s.selectedMission);
  const select = useGame((s) => s.selectMission);
  const goToLab = useGame((s) => s.goToLab);
  const m = missionById(selected) ?? MISSIONS[0];
  const done = completed.includes(m.id);

  return (
    <Overlay onClose={() => { sfx.close(); close(); }} label="Notebook">
      <div className="notebook">
        <div className="notebook-page left">
          <h2 className="hand">My first challenges</h2>
          <p className="muted">{completed.length} of {MISSIONS.length} done</p>
          <ol className="mission-list">
            {MISSIONS.map((mm) => {
              const open = isMissionOpen(mm, completed);
              const isDone = completed.includes(mm.id);
              return (
                <li key={mm.id}>
                  <button
                    className={`mission-item ${mm.id === m.id ? "is-selected" : ""} ${isDone ? "is-done" : ""}`}
                    disabled={!open}
                    onClick={() => { sfx.open(); select(mm.id); }}
                  >
                    <span className="mission-num">{mm.number}</span>
                    <span className="mission-title">{open ? mm.title : "???"}</span>
                    {isDone ? <Icon name="check" /> : !open ? <Icon name="lock" /> : null}
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="margin-note">Tip: everything here is real logic. If the lamp lights, it's because your wires made it so.</p>
        </div>
        <div className="notebook-spine" />
        <div className="notebook-page right">
          {done && <div className="stamp" aria-label="Completed" />}
          <p className="eyebrow">Mission {m.number}</p>
          <h2 className="hand">{m.title}</h2>
          {m.story.map((t, i) => <p key={i}>{t}</p>)}
          <h3>Objective</h3>
          <p className="objective">{m.objective}</p>
          <h3>To complete</h3>
          <ul className="checklist">
            {m.conditions.map((c) => <li key={c} className={done ? "is-met" : ""}>{c}</li>)}
          </ul>
          <h3>You'll need</h3>
          <div className="needs">
            {m.required.map((k) => (
              <figure key={k}>
                <GateImg k={partInfo(k).sprite} scale={2} />
                <figcaption>{partInfo(k).name}</figcaption>
              </figure>
            ))}
          </div>
          <h3>Reward</h3>
          <p className="reward"><Icon name="star" /> <strong>{m.reward.title}.</strong> {m.reward.text}</p>
          <div className="page-actions">
            <Button variant="amber" icon="play" onClick={() => goToLab(m.id)}>{done ? "Rebuild at the workbench" : "Go to the workbench"}</Button>
            <Button icon="close" onClick={close} title="Close notebook" />
          </div>
        </div>
      </div>
    </Overlay>
  );
}
