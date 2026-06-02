"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { CollectedDie } from "@/types/dice";
import { getDieDef } from "@/types/dice";
import { RARITY_COLOR, RARITY_LABEL } from "@/types/game";
import DiceFaceDisplay from "@/components/dice/DiceFace";

const TIER_BG: Record<string, string> = {
  standard:  "linear-gradient(135deg,#ffffff,#f1eeff)",
  lucky:     "linear-gradient(135deg,#fffef0,#fef3c7)",
  weighted:  "linear-gradient(135deg,#f0f8ff,#dbeafe)",
  exploding: "linear-gradient(135deg,#fff5f5,#fee2e2)",
  wild:      "linear-gradient(135deg,#f0fff8,#d1fae5)",
};

// Tier icons/emoji for the big die face preview
const TIER_ICON: Record<string, string> = {
  standard: "",
  lucky: "★",
  weighted: "⚖",
  exploding: "💥",
  wild: "✦",
};

interface Props {
  options: CollectedDie[];
  onPick: (die: CollectedDie) => void;
  nodeName?: string;
  title?: string;
  subtitle?: string;
  confirmText?: string;
}

export default function DiceDraft({ options, onPick, nodeName, title, subtitle, confirmText }: Props) {
  const [picked, setPicked] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  function handlePick(uid: string) {
    if (confirmed) return;
    setPicked(uid);
  }

  function handleConfirm() {
    if (!picked || confirmed) return;
    setConfirmed(true);
    const die = options.find(d => d.uid === picked)!;
    setTimeout(() => onPick(die), 600);
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{
        position: "fixed", inset: 0, zIndex: 50,
        background: "rgba(0,0,0,0.85)",
        backdropFilter: "blur(6px)",
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        padding: 20, gap: 24,
      }}
    >
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        style={{ textAlign: "center" }}
      >
        {nodeName && (
          <div style={{ fontSize: 13, color: "rgba(255,255,255,0.45)", marginBottom: 4 }}>
            Victory! — {nodeName}
          </div>
        )}
        <h2 style={{ fontSize: 26, fontWeight: 900, color: "#fde047", margin: 0 }}>
          {title ?? "🎁 Choose Your Reward"}
        </h2>
        <p style={{ fontSize: 13, color: "rgba(255,255,255,0.45)", margin: "6px 0 0" }}>
          {subtitle ?? "Pick 1 die to add to your collection"}
        </p>
      </motion.div>

      {/* Cards */}
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center" }}>
        {options.map((cd, i) => {
          const def = getDieDef(cd.tier, cd.level);
          const color = RARITY_COLOR[cd.rarity];
          const isPicked = picked === cd.uid;

          return (
            <motion.div
              key={cd.uid}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.08, type: "spring", stiffness: 280, damping: 22 }}
              whileHover={!confirmed ? { scale: 1.04 } : undefined}
              whileTap={!confirmed ? { scale: 0.97 } : undefined}
              onClick={() => handlePick(cd.uid)}
              style={{
                width: 180,
                borderRadius: 18,
                background: "rgba(255,255,255,0.04)",
                border: `2px solid ${isPicked ? color : "rgba(255,255,255,0.1)"}`,
                boxShadow: isPicked ? `0 0 24px ${color}55` : "none",
                cursor: confirmed ? "default" : "pointer",
                overflow: "hidden",
                transition: "border-color 0.2s, box-shadow 0.2s",
              }}
            >
              {/* Rarity banner */}
              <div style={{
                background: `${color}22`,
                borderBottom: `1px solid ${color}44`,
                padding: "6px 12px",
                display: "flex", alignItems: "center", gap: 6,
              }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: color,
                  boxShadow: `0 0 8px ${color}`, flexShrink: 0 }} />
                <span style={{ fontSize: 11, fontWeight: 700, color, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  {RARITY_LABEL[cd.rarity]}
                </span>
              </div>

              {/* Die visual */}
              <div style={{ padding: "16px 0 8px", display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                <motion.div
                  animate={cd.rarity === "legendary" ? {
                    boxShadow: [`0 0 12px ${color}66`, `0 0 28px ${color}cc`, `0 0 12px ${color}66`],
                  } : undefined}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  style={{
                    width: 72, height: 72, borderRadius: 16,
                    background: TIER_BG[cd.tier] ?? TIER_BG.standard,
                    border: `3px solid ${color}`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    position: "relative",
                    boxShadow: `0 6px 16px rgba(0,0,0,0.4), inset 0 1px 2px rgba(255,255,255,0.8)`,
                  }}
                >
                  <DiceFaceDisplay face={1} size={52} />
                  {TIER_ICON[cd.tier] && (
                    <span style={{
                      position: "absolute", bottom: -4, right: -4,
                      fontSize: 16, lineHeight: 1,
                      filter: `drop-shadow(0 0 4px ${color})`,
                    }}>
                      {TIER_ICON[cd.tier]}
                    </span>
                  )}
                  {cd.level > 1 && (
                    <span style={{
                      position: "absolute", top: -8, left: -8,
                      background: color, color: "#000",
                      fontSize: 9, fontWeight: 900,
                      padding: "2px 5px", borderRadius: 6,
                      letterSpacing: "0.05em",
                    }}>
                      L{cd.level}
                    </span>
                  )}
                </motion.div>
              </div>

              {/* Info */}
              <div style={{ padding: "0 14px 16px" }}>
                <div style={{ fontSize: 14, fontWeight: 800, color: "#fff", marginBottom: 3 }}>
                  {def.name}
                </div>
                <div style={{ fontSize: 11, color: color, fontWeight: 600, marginBottom: 6 }}>
                  {def.tagline}
                </div>
                <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", lineHeight: 1.5 }}>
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
                      padding: "6px 0",
                      background: `${color}22`,
                      border: `1px solid ${color}55`,
                      borderRadius: 8,
                      textAlign: "center",
                      fontSize: 12, fontWeight: 700, color,
                    }}
                  >
                    ✓ Selected
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>

      {/* Confirm button */}
      <motion.button
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: picked ? 1 : 0.35, y: 0 }}
        transition={{ delay: 0.4 }}
        onClick={handleConfirm}
        disabled={!picked || confirmed}
        whileHover={picked && !confirmed ? { scale: 1.04 } : undefined}
        whileTap={picked && !confirmed ? { scale: 0.96 } : undefined}
        style={{
          padding: "12px 40px",
          background: picked ? "#7c3aed" : "rgba(255,255,255,0.1)",
          color: "#fff", fontWeight: 700, fontSize: 16,
          border: "none", borderRadius: 12,
          cursor: picked && !confirmed ? "pointer" : "not-allowed",
          boxShadow: picked ? "0 4px 20px rgba(124,58,237,0.45)" : "none",
          transition: "all 0.2s",
        }}
      >
        {confirmed ? "Adding to collection…" : (confirmText ?? "Add to Collection →")}
      </motion.button>
    </motion.div>
  );
}
