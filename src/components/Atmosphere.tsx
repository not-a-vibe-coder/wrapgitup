import type { CSSProperties } from "react";

export type AuroraPalette = [string, string, string, string];

export const PALETTES = {
  dusk: ["#7c5cff", "#ff5fa2", "#3fd4e8", "#ffb547"],
  tide: ["#3fd4e8", "#2a5bff", "#7c5cff", "#5cf2a8"],
  ember: ["#ff5fa2", "#ffb547", "#ff6b3d", "#7c5cff"],
  orchid: ["#b06bff", "#ff5fa2", "#5a3dff", "#f1eeff"],
  mint: ["#5cf2a8", "#3fd4e8", "#7c5cff", "#ffb547"],
  night: ["#3a2a8f", "#7c5cff", "#1d5f8a", "#ff5fa2"],
} satisfies Record<string, AuroraPalette>;

export type PaletteName = keyof typeof PALETTES;

/** Aurora blobs + grain + vignette. Fills its nearest positioned parent. */
export function Atmosphere({
  palette = "dusk",
  intensity = 1,
  fixed = false,
  className = "",
}: {
  palette?: PaletteName;
  intensity?: number;
  fixed?: boolean;
  className?: string;
}) {
  const colors = PALETTES[palette];
  return (
    <div className={`${fixed ? "fixed" : "absolute"} inset-0 overflow-hidden ${className}`} aria-hidden>
      <div className="aurora" style={{ opacity: intensity } as CSSProperties}>
        {colors.map((c, i) => (
          <div key={i} className="aurora-blob" style={{ backgroundColor: c }} />
        ))}
      </div>
      <div className="grain" />
      <div className="vignette" />
    </div>
  );
}
