"use client";

import { motion, AnimatePresence } from "framer-motion";
import type { PowerUpId } from "@/types/game";
import { getPowerUpDef } from "@/types/powerups";

interface Props {
  powerUp: PowerUpId;
  used: boolean;        // true when power-up no longer in player's list
  active: boolean;      // true when currently activated (e.g. hot streak pending)
  disabled: boolean;    // can't use right now (not your turn, etc.)
  onUse: () => void;
}

export default function PowerUpButton({ powerUp, used, active, disabled, onUse }: Props) {
  const def = getPowerUpDef(powerUp);

  if (def.type === "passive") {
    // Passive power-ups show as a badge, not a button
    return (
      <div
        style={{
          display: "flex", alignItems: "center", gap: 6,
          padding: "5px 10px", borderRadius: 8,
          background: used ? "rgba(255,255,255,0.04)" : `${def.color}18`,
          border: `1px solid ${used ? "rgba(255,255,255,0.08)" : def.color + "44"}`,
          opacity: used ? 0.45 : 1,
        }}
      >
        <span style={{ fontSize: 14 }}>{def.icon}</span>
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, color: used ? "rgba(255,255,255,0.4)" : def.color }}>
            {def.name}
          </div>
          <div style={{ fontSize: 9, color: "rgba(255,255,255,0.3)" }}>
            {used ? "Used" : "Auto-triggers"}
          </div>
        </div>
      </div>
    );
  }

  return (
    <motion.button
      onClick={!disabled && !used ? onUse : undefined}
      whileHover={!disabled && !used ? { scale: 1.05 } : undefined}
      whileTap={!disabled && !used ? { scale: 0.95 } : undefined}
      style={{
        display: "flex", alignItems: "center", gap: 6,
        padding: "6px 12px", borderRadius: 8,
        background: active
          ? `${def.color}33`
          : used
          ? "rgba(255,255,255,0.04)"
          : `${def.color}18`,
        border: `1px solid ${active ? def.color : used ? "rgba(255,255,255,0.08)" : def.color + "44"}`,
        cursor: disabled || used ? "default" : "pointer",
        opacity: used ? 0.45 : disabled ? 0.55 : 1,
        transition: "all 0.15s",
      }}
    >
      <motion.span
        animate={active ? { scale: [1, 1.2, 1] } : undefined}
        transition={active ? { duration: 0.6, repeat: Infinity } : undefined}
        style={{ fontSize: 14 }}
      >
        {def.icon}
      </motion.span>
      <div>
        <div style={{ fontSize: 10, fontWeight: 700, color: used ? "rgba(255,255,255,0.4)" : active ? def.color : "rgba(255,255,255,0.8)" }}>
          {def.name}
        </div>
        <div style={{ fontSize: 9, color: "rgba(255,255,255,0.3)" }}>
          {used ? "Used" : active ? "Active!" : "Tap to use"}
        </div>
      </div>
    </motion.button>
  );
}
