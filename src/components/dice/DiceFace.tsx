"use client";

import type { DiceFace as Face } from "@/types/game";

// [left%, top%] percentages within the die face
const DOT_POSITIONS: Record<Face, [number, number][]> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 20], [72, 20], [28, 50], [72, 50], [28, 80], [72, 80]],
};

interface Props {
  face: Face;
  size: number;
  light?: boolean;    // true = light dots (on dark background)
  dotColor?: string;  // custom dot color for tier identity (ignored when light=true)
}

export default function DiceFaceDisplay({ face, size, light = false, dotColor }: Props) {
  const dots = DOT_POSITIONS[face];
  const dotPx = Math.round(size * 0.17);

  const dotBg = light
    ? "radial-gradient(circle at 38% 35%, #e9d5ff, #a78bfa)"
    : dotColor
    ? `radial-gradient(circle at 38% 35%, ${dotColor}cc, ${dotColor}88)`
    : "radial-gradient(circle at 38% 35%, #475569, #0f172a)";

  const dotShadow = light
    ? "inset 0 1px 2px rgba(0,0,0,0.2)"
    : "inset 0 1px 3px rgba(0,0,0,0.4), 0 0.5px 1px rgba(255,255,255,0.12)";

  return (
    <div style={{ position: "relative", width: size, height: size }}>
      {dots.map(([lx, ty], i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            width: dotPx,
            height: dotPx,
            left: `calc(${lx}% - ${dotPx / 2}px)`,
            top: `calc(${ty}% - ${dotPx / 2}px)`,
            borderRadius: "50%",
            background: dotBg,
            boxShadow: dotShadow,
          }}
        />
      ))}
    </div>
  );
}
