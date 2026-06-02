"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { PowerUpId, Rarity } from "@/types/game";
import { RARITY_COLOR, RARITY_LABEL } from "@/types/game";
import { getPowerUpDef } from "@/types/powerups";

interface Props {
  options: PowerUpId[];
  onPick: (id: PowerUpId) => void;
  title?: string;
  subtitle?: string;
  confirmText?: string;
}

export default function PowerUpPicker({
  options,
  onPick,
  title = "Choose Your Power-Up",
  subtitle = "Pick one — it's yours for the entire campaign, refreshed each battle.",
  confirmText = "Begin Campaign →",
}: Props) {
  const [picked, setPicked] = useState<PowerUpId | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  function handleConfirm() {
    if (!picked || confirmed) return;
    setConfirmed(true);
    setTimeout(() => onPick(picked), 500);
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{
        position: "fixed", inset: 0, zIndex: 60,
        background: "rgba(0,0,0,0.92)",
        backdropFilter: "blur(8px)",
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        padding: 24, gap: 28,
        overflowY: "auto",
      }}
    >
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        style={{ textAlign: "center" }}
      >
        <div style={{ fontSize: 48, marginBottom: 10 }}>⚡</div>
        <h2 style={{ fontSize: 28, fontWeight: 900, color: "#fff", margin: 0 }}>
          {title}
        </h2>
        <p style={{ fontSize: 13, color: "rgba(255,255,255,0.4)", margin: "8px 0 0" }}>
          {subtitle}
        </p>
      </motion.div>

      {/* Cards */}
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center" }}>
        {options.map((id, i) => {
          const def = getPowerUpDef(id);
          const isPicked = picked === id;
          const rarityColor = RARITY_COLOR[def.rarity as Rarity];

          return (
            <motion.button
              key={id}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.08, type: "spring", stiffness: 260, damping: 20 }}
              whileHover={!confirmed ? { scale: 1.04 } : undefined}
              whileTap={!confirmed ? { scale: 0.96 } : undefined}
              onClick={() => !confirmed && setPicked(id)}
              style={{
                width: 200,
                borderRadius: 18,
                background: isPicked ? `${rarityColor}15` : "rgba(255,255,255,0.04)",
                border: `2px solid ${isPicked ? rarityColor : "rgba(255,255,255,0.1)"}`,
                boxShadow: isPicked ? `0 0 24px ${rarityColor}44` : "none",
                cursor: confirmed ? "default" : "pointer",
                padding: 0,
                overflow: "hidden",
                transition: "border-color 0.2s, box-shadow 0.2s, background 0.2s",
                textAlign: "left",
              }}
            >
              {/* Rarity + type badge */}
              <div style={{
                background: `${rarityColor}18`,
                borderBottom: `1px solid ${rarityColor}33`,
                padding: "6px 14px",
                display: "flex", alignItems: "center", gap: 6,
              }}>
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: rarityColor,
                  boxShadow: `0 0 6px ${rarityColor}`, flexShrink: 0 }} />
                <span style={{
                  fontSize: 10, fontWeight: 700, letterSpacing: "0.08em",
                  textTransform: "uppercase", color: rarityColor,
                }}>
                  {RARITY_LABEL[def.rarity as Rarity]}
                </span>
                <span style={{ marginLeft: "auto", fontSize: 10, color: def.color, fontWeight: 700 }}>
                  {def.icon} {def.type === "passive" ? "Passive" : "Active"}
                </span>
              </div>

              {/* Body */}
              <div style={{ padding: "14px 16px 16px" }}>
                <div style={{ fontSize: 17, fontWeight: 800, color: "#fff", marginBottom: 4 }}>
                  {def.name}
                </div>
                <div style={{ fontSize: 11, color: def.color, fontWeight: 600, marginBottom: 8 }}>
                  {def.tagline}
                </div>
                <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", lineHeight: 1.55 }}>
                  {def.description}
                </div>
              </div>

              {/* Selected indicator */}
              <AnimatePresence>
                {isPicked && (
                  <motion.div
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    style={{
                      margin: "0 14px 14px",
                      padding: "6px",
                      background: `${rarityColor}22`,
                      border: `1px solid ${rarityColor}55`,
                      borderRadius: 8,
                      textAlign: "center",
                      fontSize: 12, fontWeight: 700, color: rarityColor,
                    }}
                  >
                    ✓ Selected
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>
          );
        })}
      </div>

      {/* Confirm */}
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: picked ? 1 : 0.3 }}
        transition={{ delay: 0.4 }}
        onClick={handleConfirm}
        disabled={!picked || confirmed}
        whileHover={picked && !confirmed ? { scale: 1.04 } : undefined}
        whileTap={picked && !confirmed ? { scale: 0.96 } : undefined}
        style={{
          padding: "13px 44px",
          background: picked ? RARITY_COLOR[getPowerUpDef(picked).rarity as Rarity] : "rgba(255,255,255,0.08)",
          color: "#fff", fontWeight: 700, fontSize: 16,
          border: "none", borderRadius: 13,
          cursor: picked && !confirmed ? "pointer" : "not-allowed",
          boxShadow: picked ? `0 4px 20px ${RARITY_COLOR[getPowerUpDef(picked).rarity as Rarity]}88` : "none",
          transition: "all 0.2s",
        }}
      >
        {confirmed ? "Loading…" : confirmText}
      </motion.button>
    </motion.div>
  );
}
