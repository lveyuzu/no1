import data from "./assets.json";

const base = import.meta.env.BASE_URL;
export const asset = (p: string) => base + p;

export type UiKey = keyof typeof data.ui;
export const uiImg = (k: UiKey) => asset(data.ui[k]);

export type GateSpriteKey = keyof typeof data.gates;
export const gateSprite = (k: string) => {
  const g = (data.gates as Record<string, { src: string; w: number; h: number }>)[k];
  return g ? { ...g, src: asset(g.src) } : null;
};
