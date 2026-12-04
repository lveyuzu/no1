import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Circuit, ComponentKind } from "../engine";

export type Screen = "workshop" | "lab";
export type Overlay = null | "notebook" | "library" | "shelf" | "terminal";
export type TimeOfDay = "auto" | "day" | "dusk" | "night";

export interface Settings {
  sfxVolume: number; // 0..1
  music: boolean;
  ambience: boolean;
  reducedMotion: boolean;
  time: TimeOfDay;
  rain: boolean;
}

export interface Progress {
  completed: string[];
  unlocked: ComponentKind[];
  /** Parts unlocked by the last mission that the player hasn't looked at yet. */
  fresh: ComponentKind[];
  /** Saved board per mission id, plus "sandbox". */
  circuits: Record<string, Circuit>;
  notebookOpened: boolean;
  /** Mission 1 asks the player to flip the switch both ways. */
  toggles: Record<string, number>;
}

/** Parts available from the very start. */
export const STARTING_PARTS: ComponentKind[] = ["INPUT", "OUTPUT"];

const defaultSettings: Settings = { sfxVolume: 0.6, music: false, ambience: true, reducedMotion: false, time: "auto", rain: true };
const defaultProgress = (): Progress => ({ completed: [], unlocked: [...STARTING_PARTS], fresh: [], circuits: {}, notebookOpened: false, toggles: {} });

interface GameState {
  screen: Screen;
  overlay: Overlay;
  /** Mission currently open in the lab (null = free build). */
  activeMission: string | null;
  /** Mission the notebook is showing. */
  selectedMission: string | null;
  /** Shown once after a mission is completed and the player returns to the room. */
  celebrate: string | null;
  settings: Settings;
  progress: Progress;

  openOverlay: (o: Overlay) => void;
  closeOverlay: () => void;
  selectMission: (id: string) => void;
  goToLab: (mission: string | null) => void;
  goToWorkshop: () => void;
  saveCircuit: (key: string, c: Circuit) => void;
  countToggle: (mission: string) => void;
  completeMission: (id: string, unlocks: ComponentKind[]) => void;
  clearFresh: () => void;
  clearCelebrate: () => void;
  setSetting: <K extends keyof Settings>(k: K, v: Settings[K]) => void;
  resetProgress: () => void;
}

export const useGame = create<GameState>()(
  persist(
    (set) => ({
      screen: "workshop",
      overlay: null,
      activeMission: null,
      selectedMission: null,
      celebrate: null,
      settings: defaultSettings,
      progress: defaultProgress(),

      openOverlay: (overlay) =>
        set((s) => ({ overlay, progress: overlay === "notebook" ? { ...s.progress, notebookOpened: true } : s.progress })),
      closeOverlay: () => set({ overlay: null }),
      selectMission: (selectedMission) => set({ selectedMission }),
      goToLab: (activeMission) => set({ screen: "lab", overlay: null, activeMission }),
      goToWorkshop: () => set({ screen: "workshop", overlay: null }),
      saveCircuit: (key, c) => set((s) => ({ progress: { ...s.progress, circuits: { ...s.progress.circuits, [key]: c } } })),
      countToggle: (m) => set((s) => ({ progress: { ...s.progress, toggles: { ...s.progress.toggles, [m]: (s.progress.toggles[m] ?? 0) + 1 } } })),
      completeMission: (id, unlocks) =>
        set((s) => {
          if (s.progress.completed.includes(id)) return {};
          const fresh = unlocks.filter((k) => !s.progress.unlocked.includes(k));
          return {
            celebrate: id,
            progress: { ...s.progress, completed: [...s.progress.completed, id], unlocked: [...s.progress.unlocked, ...fresh], fresh: [...s.progress.fresh, ...fresh] },
          };
        }),
      clearFresh: () => set((s) => ({ progress: { ...s.progress, fresh: [] } })),
      clearCelebrate: () => set({ celebrate: null }),
      setSetting: (k, v) => set((s) => ({ settings: { ...s.settings, [k]: v } })),
      resetProgress: () => set({ progress: defaultProgress(), activeMission: null, selectedMission: null, celebrate: null, screen: "workshop", overlay: null }),
    }),
    {
      name: "kernelcraft-save",
      version: 1,
      // only progress and settings survive a refresh; the room is always where you wake up
      partialize: (s) => ({ settings: s.settings, progress: s.progress, selectedMission: s.selectedMission }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<GameState>;
        return {
          ...current,
          ...p,
          settings: { ...defaultSettings, ...p.settings },
          progress: { ...defaultProgress(), ...p.progress },
        };
      },
    },
  ),
);

/** Resolves "auto" to the player's local time. */
export function resolveTime(t: TimeOfDay, now = new Date()): Exclude<TimeOfDay, "auto"> {
  if (t !== "auto") return t;
  const h = now.getHours();
  if (h >= 7 && h < 17) return "day";
  if (h >= 17 && h < 20) return "dusk";
  return "night";
}
