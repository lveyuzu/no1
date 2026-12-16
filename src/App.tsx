import { useEffect, useState } from "react";
import { setAmbience, setMusic, setSfxVolume, sfx, unlockAudio } from "./audio/sound";
import { CircuitLab } from "./lab/CircuitLab";
import { currentMission, missionById } from "./missions/missions";
import { Library } from "./screens/Library";
import { Notebook } from "./screens/Notebook";
import { PartsShelf } from "./screens/PartsShelf";
import { Terminal } from "./screens/Terminal";
import { useGame } from "./state/store";
import { Hud } from "./ui/Hud";
import { Button, Icon } from "./ui/Pixel";
import { Workshop } from "./workshop/Workshop";

/** Largest whole-number scale at which the 320x180 room fits the window. */
function useScale() {
  const calc = () => Math.max(2, Math.floor(Math.min(window.innerWidth / 320, (window.innerHeight - 8) / 180)));
  const [s, setS] = useState(calc);
  useEffect(() => {
    const r = () => setS(calc());
    window.addEventListener("resize", r);
    return () => window.removeEventListener("resize", r);
  }, []);
  return s;
}

export function App() {
  const scale = useScale();
  const screen = useGame((s) => s.screen);
  const overlay = useGame((s) => s.overlay);
  const settings = useGame((s) => s.settings);
  const goToLab = useGame((s) => s.goToLab);
  const celebrate = useGame((s) => s.celebrate);
  const clearCelebrate = useGame((s) => s.clearCelebrate);
  const [fade, setFade] = useState(false);
  const [audioOn, setAudioOn] = useState(false);

  // browsers only allow audio after a gesture
  useEffect(() => {
    const go = () => {
      unlockAudio();
      setAudioOn(true);
    };
    window.addEventListener("pointerdown", go, { once: true });
    window.addEventListener("keydown", go, { once: true });
    return () => {
      window.removeEventListener("pointerdown", go);
      window.removeEventListener("keydown", go);
    };
  }, []);
  useEffect(() => setSfxVolume(settings.sfxVolume), [settings.sfxVolume]);
  useEffect(() => {
    if (!audioOn) return;
    setMusic(settings.music);
    setAmbience(settings.ambience && settings.rain && settings.sfxVolume > 0);
  }, [audioOn, settings.music, settings.ambience, settings.rain, settings.sfxVolume]);

  useEffect(() => {
    document.documentElement.classList.toggle("reduced-motion", settings.reducedMotion);
    document.documentElement.style.setProperty("--ui", `${scale >= 5 ? 3 : 2}px`);
  }, [settings.reducedMotion, scale]);

  /** A short dip to black between the room and the lab. */
  const transition = (fn: () => void) => {
    if (settings.reducedMotion) return fn();
    setFade(true);
    window.setTimeout(() => {
      fn();
      window.setTimeout(() => setFade(false), 40);
    }, 260);
  };

  const won = missionById(celebrate);
  // the reward note fades on its own after a while
  useEffect(() => {
    if (!celebrate || screen !== "workshop") return;
    const t = window.setTimeout(clearCelebrate, 12000);
    return () => window.clearTimeout(t);
  }, [celebrate, screen, clearCelebrate]);

  return (
    <div className="app">
      {screen === "workshop" ? (
        <div className="stage">
          <Workshop scale={scale} onLab={() => transition(() => goToLab(currentMission(useGame.getState().progress.completed)?.id ?? null))} />
          <Hud />
          {won && screen === "workshop" && !overlay && (
            <div className="toast" role="status">
              <Icon name="star" />
              <div>
                <strong>New in your workshop: {won.reward.title}</strong>
                <span>{won.reward.text}</span>
              </div>
              <Button icon="close" title="Dismiss" onClick={() => { sfx.close(); clearCelebrate(); }} />
            </div>
          )}
          {overlay === "notebook" && <Notebook />}
          {overlay === "library" && <Library />}
          {overlay === "shelf" && <PartsShelf />}
          {overlay === "terminal" && <Terminal />}
        </div>
      ) : (
        <CircuitLab onExit={(fn) => transition(fn)} />
      )}
      <div className={`fade ${fade ? "is-on" : ""}`} aria-hidden="true" />
    </div>
  );
}
