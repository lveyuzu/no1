export type TimeOfDay = "auto" | "day" | "dusk" | "night";

/** Resolves "auto" to the player's local time: day 7-17h, dusk 17-20h, night otherwise. */
export function resolveTime(t: TimeOfDay, now = new Date()): Exclude<TimeOfDay, "auto"> {
  if (t !== "auto") return t;
  const h = now.getHours();
  if (h >= 7 && h < 17) return "day";
  if (h >= 17 && h < 20) return "dusk";
  return "night";
}
