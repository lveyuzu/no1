import { useEffect } from "react";
import { sfx } from "../audio/sound";
import { PARTS } from "../content/parts";
import { MISSIONS } from "../missions/missions";
import { useGame } from "../state/store";
import { Button, Icon, Overlay } from "../ui/Pixel";
import { GateImg } from "../ui/Sprites";

export function PartsShelf() {
  const close = useGame((s) => s.closeOverlay);
  const unlocked = useGame((s) => s.progress.unlocked);
  const fresh = useGame((s) => s.progress.fresh);
  const clearFresh = useGame((s) => s.clearFresh);
  // looking at the shelf is what "sees" the new parts
  useEffect(() => () => clearFresh(), [clearFresh]);
  return (
    <Overlay onClose={() => { sfx.close(); close(); }} label="Parts shelf">
      <div className="parts px-panel px-panel-wood">
        <div className="parts-head">
          <h2>Parts shelf</h2>
          <span className="muted-light">{unlocked.length} / {PARTS.length} parts</span>
          <Button icon="close" onClick={close} title="Close" />
        </div>
        <div className="parts-grid">
          {PARTS.map((p) => {
            const have = unlocked.includes(p.kind);
            const by = MISSIONS[p.unlockedBy - 1];
            return (
              <div key={p.kind} className={`part-card ${have ? "" : "is-locked"}`}>
                {fresh.includes(p.kind) && <span className="new-tag">NEW</span>}
                <div className="part-sprite"><GateImg k={p.sprite} scale={2} dim={!have} /></div>
                <strong>{have ? p.name : "Locked"}</strong>
                <p>{have ? p.short : <><Icon name="lock" light /> Finish mission {by?.number}: {by?.title}</>}</p>
              </div>
            );
          })}
        </div>
      </div>
    </Overlay>
  );
}
