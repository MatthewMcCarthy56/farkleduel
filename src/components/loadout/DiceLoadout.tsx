"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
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

const TIER_ICON: Record<string, string> = {
  standard: "", lucky: "★", weighted: "⚖", exploding: "💥", wild: "✦",
};

interface Props {
  collection: CollectedDie[];
  currentLoadout: CollectedDie[];   // 6 dice already in loadout
  onConfirm: (selected: CollectedDie[]) => void;
}

export default function DiceLoadout({ collection, currentLoadout, onConfirm }: Props) {
  const [selected, setSelected] = useState<Set<string>>(
    new Set(currentLoadout.map(d => d.uid))
  );
  const [hoveredUid, setHoveredUid] = useState<string | null>(null);

  function toggle(uid: string) {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(uid)) {
        next.delete(uid);
      } else if (next.size < 6) {
        next.add(uid);
      }
      return next;
    });
  }

  const ready = selected.size === 6;
  const selectedDice = collection.filter(d => selected.has(d.uid));

  // Stable sort by rarity only — never re-sorts on select/deselect
  const RARITY_ORDER: Record<string, number> = {
    legendary: 5, epic: 4, rare: 3, uncommon: 2, common: 1,
  };
  const sorted = useMemo(() => (
    [...collection].sort((a, b) => (RARITY_ORDER[b.rarity] ?? 0) - (RARITY_ORDER[a.rarity] ?? 0))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [collection]);

  const hoveredDef = hoveredUid ? getDieDef(
    collection.find(d => d.uid === hoveredUid)!.tier,
    collection.find(d => d.uid === hoveredUid)!.level,
  ) : null;
  const hoveredColor = hoveredUid ? RARITY_COLOR[collection.find(d => d.uid === hoveredUid)!.rarity] : null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{
        position: "fixed", inset: 0, zIndex: 50,
        background: "rgba(0,0,0,0.88)",
        backdropFilter: "blur(6px)",
        display: "flex", flexDirection: "column",
        alignItems: "center",
        padding: "24px 16px",
        overflowY: "auto",
        gap: 20,
      }}
    >
      {/* Header */}
      <div style={{ textAlign: "center", flexShrink: 0 }}>
        <h2 style={{ fontSize: 24, fontWeight: 900, color: "#fff", margin: 0 }}>
          🎒 Choose Your 6 Dice
        </h2>
        <p style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", margin: "4px 0 0" }}>
          Select exactly 6 dice to bring into the match
        </p>
      </div>

      {/* Progress bar */}
      <div style={{ width: "100%", maxWidth: 560, flexShrink: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
          <span style={{ fontSize: 11, color: "rgba(255,255,255,0.45)" }}>Selecting</span>
          <span style={{ fontSize: 12, fontWeight: 700, color: ready ? "#22c55e" : "#a78bfa" }}>
            {selected.size} / 6
          </span>
        </div>
        <div style={{ height: 6, background: "rgba(255,255,255,0.08)", borderRadius: 999, overflow: "hidden" }}>
          <motion.div
            animate={{ width: `${(selected.size / 6) * 100}%` }}
            transition={{ duration: 0.2 }}
            style={{ height: "100%", background: ready ? "#22c55e" : "#7c3aed", borderRadius: 999 }}
          />
        </div>
      </div>

      {/* Dice grid */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center", maxWidth: 560, width: "100%" }}>
        {sorted.map(cd => {
          const def = getDieDef(cd.tier, cd.level);
          const color = RARITY_COLOR[cd.rarity];
          const isSel = selected.has(cd.uid);
          const disabled = !isSel && selected.size >= 6;

          return (
            <motion.button
              key={cd.uid}
              onClick={() => toggle(cd.uid)}
              onMouseEnter={() => setHoveredUid(cd.uid)}
              onMouseLeave={() => setHoveredUid(null)}
              whileHover={!disabled ? { scale: 1.06 } : undefined}
              whileTap={!disabled ? { scale: 0.94 } : undefined}
              style={{
                width: 100, padding: "10px 6px 8px",
                borderRadius: 14,
                background: isSel
                  ? `${color}22`
                  : "rgba(255,255,255,0.03)",
                border: `2px solid ${isSel ? color : "rgba(255,255,255,0.08)"}`,
                cursor: disabled ? "not-allowed" : "pointer",
                opacity: disabled ? 0.35 : 1,
                display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
                transition: "all 0.15s",
              }}
            >
              {/* Mini die */}
              <div style={{
                width: 52, height: 52, borderRadius: 12,
                background: TIER_BG[cd.tier] ?? TIER_BG.standard,
                border: `2px solid ${color}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                position: "relative",
                boxShadow: isSel ? `0 0 12px ${color}66` : "none",
              }}>
                <DiceFaceDisplay face={1} size={38} />
                {TIER_ICON[cd.tier] && (
                  <span style={{ position: "absolute", bottom: -3, right: -3, fontSize: 12 }}>
                    {TIER_ICON[cd.tier]}
                  </span>
                )}
                {isSel && (
                  <motion.div
                    initial={{ scale: 0 }} animate={{ scale: 1 }}
                    style={{
                      position: "absolute", top: -6, right: -6,
                      width: 16, height: 16, borderRadius: "50%",
                      background: color, display: "flex",
                      alignItems: "center", justifyContent: "center",
                      fontSize: 9, color: "#000", fontWeight: 900,
                    }}
                  >✓</motion.div>
                )}
              </div>

              <div style={{ fontSize: 10, fontWeight: 700, color: isSel ? "#fff" : "rgba(255,255,255,0.6)", textAlign: "center", lineHeight: 1.3 }}>
                {def.name}
              </div>
              <div style={{ fontSize: 9, color, fontWeight: 600, textAlign: "center" }}>
                {cd.level > 1 ? `L${cd.level} · ` : ""}{RARITY_LABEL[cd.rarity]}
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Hover tooltip */}
      <div style={{ width: "100%", maxWidth: 560, flexShrink: 0, minHeight: 56 }}>
        <AnimatePresence mode="wait">
          {hoveredDef && hoveredColor && (
            <motion.div
              key={hoveredUid}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.15 }}
              style={{
                background: `${hoveredColor}14`,
                border: `1px solid ${hoveredColor}44`,
                borderRadius: 12,
                padding: "10px 14px",
                display: "flex", flexDirection: "column", gap: 3,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 800, color: hoveredColor }}>
                {hoveredDef.name} — {hoveredDef.tagline}
              </div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", lineHeight: 1.5 }}>
                {hoveredDef.description}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Confirm */}
      <div style={{ flexShrink: 0, paddingBottom: 8 }}>
        <motion.button
          onClick={() => ready && onConfirm(selectedDice)}
          disabled={!ready}
          whileHover={ready ? { scale: 1.04 } : undefined}
          whileTap={ready ? { scale: 0.96 } : undefined}
          style={{
            padding: "12px 40px",
            background: ready ? "#059669" : "rgba(255,255,255,0.07)",
            color: ready ? "#fff" : "rgba(255,255,255,0.25)",
            fontWeight: 700, fontSize: 15,
            border: "none", borderRadius: 12,
            cursor: ready ? "pointer" : "not-allowed",
            boxShadow: ready ? "0 4px 16px rgba(5,150,105,0.45)" : "none",
            transition: "all 0.2s",
          }}
        >
          {ready ? "Go to Battle →" : `Select ${6 - selected.size} more`}
        </motion.button>
      </div>
    </motion.div>
  );
}
