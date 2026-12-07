import { useState } from "react";
import { resolveTime, useGame, type TimeOfDay } from "../state/store";
import { Button } from "./Pixel";

const TIMES: TimeOfDay[] = ["auto", "day", "dusk", "night"];

/** Small settings cluster: sound, music, rain, time of day, motion, reset. */
export function Hud() {
  const settings = useGame((s) => s.settings);
  const set = useGame((s) => s.setSetting);
  const reset = useGame((s) => s.resetProgress);
  const [confirm, setConfirm] = useState(false);
  const shown = resolveTime(settings.time);
  return (
    <div className="hud" role="toolbar" aria-label="Settings">
      <Button
        icon={settings.sfxVolume > 0 ? "sound" : "mute"}
        title={settings.sfxVolume > 0 ? "Sound effects: on" : "Sound effects: off"}
        active={settings.sfxVolume > 0}
        onClick={() => set("sfxVolume", settings.sfxVolume > 0 ? 0 : 0.6)}
      />
      <Button icon="music" title={settings.music ? "Music: on" : "Music: off"} active={settings.music} onClick={() => set("music", !settings.music)} />
      <Button icon="rain" title={settings.rain ? "Rain: on" : "Rain: off"} active={settings.rain} onClick={() => set("rain", !settings.rain)} />
      <Button
        icon={shown === "day" ? "sun" : "moon"}
        title={`Time of day: ${settings.time === "auto" ? `auto (${shown})` : settings.time}`}
        onClick={() => set("time", TIMES[(TIMES.indexOf(settings.time) + 1) % TIMES.length])}
      >
        {settings.time === "auto" ? "Auto" : settings.time[0].toUpperCase() + settings.time.slice(1)}
      </Button>
      <Button
        icon={settings.reducedMotion ? "still" : "motion"}
        title={settings.reducedMotion ? "Reduced motion: on" : "Reduced motion: off"}
        active={settings.reducedMotion}
        onClick={() => set("reducedMotion", !settings.reducedMotion)}
      />
      {confirm ? (
        <span className="hud-confirm">
          Start over?
          <Button variant="amber" onClick={() => { reset(); setConfirm(false); }}>Yes</Button>
          <Button onClick={() => setConfirm(false)}>No</Button>
        </span>
      ) : (
        <Button icon="reset" title="Reset progress" onClick={() => setConfirm(true)} />
      )}
    </div>
  );
}
