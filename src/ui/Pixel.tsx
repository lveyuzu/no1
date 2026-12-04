import { useEffect, type CSSProperties, type ReactNode } from "react";
import { uiImg, type UiKey } from "../assets";
import { sfx } from "../audio/sound";

export type IconName =
  | "sound" | "mute" | "music" | "sun" | "moon" | "close" | "back" | "check" | "lock" | "star"
  | "motion" | "still" | "gear" | "rain" | "play" | "trash" | "reset" | "plus" | "minus" | "fit";

export function Icon({ name, light, scale = 2 }: { name: IconName; light?: boolean; scale?: number }) {
  return <img className="px-icon" src={uiImg(`icon_${name}${light ? "_light" : ""}` as UiKey)} alt="" style={{ width: 9 * scale, height: 9 * scale }} draggable={false} />;
}

export function Panel({ kind = "paper", className = "", style, children }: { kind?: "paper" | "wood" | "screen"; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <div className={`px-panel px-panel-${kind} ${className}`} style={style}>
      {children}
    </div>
  );
}

interface ButtonProps {
  variant?: "cream" | "amber" | "teal";
  icon?: IconName;
  children?: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  title?: string;
  active?: boolean;
  className?: string;
  silent?: boolean;
}

export function Button({ variant = "cream", icon, children, onClick, disabled, title, active, className = "", silent }: ButtonProps) {
  return (
    <button
      type="button"
      className={`px-btn px-btn-${variant} ${active ? "is-active" : ""} ${className}`}
      onClick={() => {
        if (!silent) sfx.click();
        onClick?.();
      }}
      disabled={disabled}
      title={title}
      aria-label={title}
      aria-pressed={active}
    >
      {icon && <Icon name={icon} light={variant === "teal"} />}
      {children && <span>{children}</span>}
    </button>
  );
}

/** A full-screen modal layer over the workshop. Esc or the close button dismiss it. */
export function Overlay({ onClose, children, label }: { onClose: () => void; children: ReactNode; label: string }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={label} onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="overlay-inner">{children}</div>
    </div>
  );
}

/** Applies the generated UI sprites as CSS variables. */
export function installUiImages() {
  const keys: UiKey[] = ["panel_paper", "panel_wood", "panel_screen", "btn_cream", "btn_cream_down", "btn_amber", "btn_amber_down", "btn_teal", "btn_teal_down", "paper_tile", "stamp_done"];
  const root = document.documentElement.style;
  // absolute URLs: a relative url() inside a custom property resolves against the stylesheet
  keys.forEach((k) => root.setProperty(`--img-${k.replace(/_/g, "-")}`, `url("${new URL(uiImg(k), document.baseURI).href}")`));
}
