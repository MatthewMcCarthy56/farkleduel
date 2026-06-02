"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { CollectedDie } from "@/types/dice";
import { getDieDef, DIE_CATALOG } from "@/types/dice";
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
  onUpgrade: (uid: string) => void;
  onLeave: () => void;
}

export default function UpgradeView({ collection, onUpgrade, onLeave }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  // Only dice that have a next-level entry in the catalog can be upgraded
  const upgradable = collection.filter(d =>
    d.tier !== "standard" &&
    DIE_CATALOG.some(entry => entry.tier === d.tier && entry.level === d.level + 1)
  );

  function handleConfirm() {
    if (!selected || confirmed) return;
    setConfirmed(true);
    onUpgrade(selected);
    setTimeout(onLeave, 800);
  }

  const selectedDie = selected ? collection.find(d => d.uid === selected) : null;
  const nextDef = selectedDie ? getDieDef(selectedDie.tier, selectedDie.level + 1) : null;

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
        padding: "24px 16px", gap: 28,
        overflowY: "auto",
      }}
    >
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}
        style={{ textAlign: "center", flexShrink: 0 }}
      >
        <div style={{ fontSize: 48, marginBottom: 8 }}>⚒️</div>
        <h2 style={{ fontSize: 26, fontWeight: 900, color: "#fff", margin: 0 }}>The Forge</h2>
        <p style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", margin: "6px 0 0" }}>
          {upgradable.length > 0
            ? "Choose one die to upgrade for free."
            : "Nothing to upgrade — all your special dice are maxed."}
        </p>
      </motion.div>

      {upgradable.length === 0 ? (
        <div style={{
          textAlign: "center", padding: "32px 20px",
          background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)",
          borderRadius: 16, maxWidth: 380,
        }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🎲</div>
          <div style={{ fontSize: 13, color: "rgba(255,255,255,0.45)", lineHeight: 1.6 }}>
            Win battles to get special dice, then return to a Forge to level them up.
          </div>
        </div>
      ) : (
        <>
          {/* Die grid */}
          <div style={{ width: "100%", maxWidth: 640, flexShrink: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "rgba(255,255,255,0.4)",
              textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 12 }}>
              Your upgradable dice
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center" }}>
              {upgradable.map((cd, i) => {
                const def   = getDieDef(cd.tier, cd.level);
                const color = RARITY_COLOR[cd.rarity];
                const isSel = selected === cd.uid;

                return (
                  <motion.button
                    key={cd.uid}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 + i * 0.05 }}
                    onClick={() => !confirmed && setSelected(isSel ? null : cd.uid)}
                    whileHover={!confirmed ? { scale: 1.06 } : undefined}
                    whileTap={!confirmed ? { scale: 0.94 } : undefined}
                    style={{
                      width: 110, padding: "10px 6px 8px",
                      borderRadius: 14,
                      background: isSel ? `${color}20` : "rgba(255,255,255,0.03)",
                      border: `2px solid ${isSel ? color : "rgba(255,255,255,0.08)"}`,
                      boxShadow: isSel ? `0 0 18px ${color}44` : "none",
                      cursor: confirmed ? "default" : "pointer",
                      display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
                      transition: "all 0.15s",
                    }}
                  >
                    <div style={{
                      width: 56, height: 56, borderRadius: 12,
                      background: TIER_BG[cd.tier] ?? TIER_BG.standard,
                      border: `2px solid ${color}`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      position: "relative",
                      boxShadow: isSel ? `0 0 12px ${color}66` : "none",
                    }}>
                      <DiceFaceDisplay face={1} size={40} />
                      {TIER_ICON[cd.tier] && (
                        <span style={{ position: "absolute", bottom: -3, right: -3, fontSize: 12 }}>
                          {TIER_ICON[cd.tier]}
                        </span>
                      )}
                      <span style={{
                        position: "absolute", top: -7, left: -7,
                        background: color, color: "#000",
                        fontSize: 8, fontWeight: 900, padding: "2px 4px", borderRadius: 5,
                      }}>
                        L{cd.level}
                      </span>
                    </div>
                    <div style={{ fontSize: 10, fontWeight: 700,
                      color: isSel ? "#fff" : "rgba(255,255,255,0.6)", textAlign: "center", lineHeight: 1.3 }}>
                      {def.name}
                    </div>
                    <div style={{ fontSize: 9, color, fontWeight: 600 }}>
                      {RARITY_LABEL[cd.rarity]}
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Preview of upgrade result */}
          <AnimatePresence>
            {selectedDie && nextDef && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                style={{
                  width: "100%", maxWidth: 460, flexShrink: 0,
                  background: "rgba(6,182,212,0.06)",
                  border: "1px solid rgba(6,182,212,0.3)",
                  borderRadius: 16, padding: "16px 20px",
                  display: "flex", alignItems: "center", gap: 16,
                }}
              >
                {/* Before */}
                <div style={{ textAlign: "center", flex: 1 }}>
                  <div style={{ fontSize: 9, color: "rgba(255,255,255,0.35)", marginBottom: 6,
                    textTransform: "uppercase", letterSpacing: "0.08em" }}>Before</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>
                    {getDieDef(selectedDie.tier, selectedDie.level).name}
                  </div>
                  <div style={{ fontSize: 10, color: RARITY_COLOR[selectedDie.rarity], marginTop: 2 }}>
                    {getDieDef(selectedDie.tier, selectedDie.level).tagline}
                  </div>
                </div>

                <div style={{ fontSize: 22, color: "#06b6d4" }}>→</div>

                {/* After */}
                <div style={{ textAlign: "center", flex: 1 }}>
                  <div style={{ fontSize: 9, color: "#06b6d4", marginBottom: 6,
                    textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 700 }}>After</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>{nextDef.name}</div>
                  <div style={{ fontSize: 10, color: RARITY_COLOR[nextDef.rarity], marginTop: 2 }}>
                    {nextDef.tagline}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Confirm */}
          <motion.button
            animate={{ opacity: selected ? 1 : 0.35 }}
            onClick={handleConfirm}
            disabled={!selected || confirmed}
            whileHover={selected && !confirmed ? { scale: 1.04 } : undefined}
            whileTap={selected && !confirmed ? { scale: 0.96 } : undefined}
            style={{
              padding: "12px 44px",
              background: confirmed ? "#22c55e" : selected ? "#06b6d4" : "rgba(255,255,255,0.08)",
              color: "#fff", fontWeight: 700, fontSize: 16,
              border: "none", borderRadius: 12,
              cursor: selected && !confirmed ? "pointer" : "not-allowed",
              boxShadow: selected && !confirmed ? "0 4px 20px rgba(6,182,212,0.45)" : "none",
              transition: "all 0.2s", flexShrink: 0,
            }}
          >
            {confirmed ? "✓ Upgraded!" : "Upgrade Die →"}
          </motion.button>
        </>
      )}

      {/* Leave button */}
      {!confirmed && (
        <motion.button
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
          onClick={onLeave}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          style={{
            padding: "11px 36px",
            background: "rgba(255,255,255,0.07)",
            color: "rgba(255,255,255,0.6)",
            fontWeight: 700, fontSize: 14,
            border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12,
            cursor: "pointer", flexShrink: 0,
          }}
        >
          Leave Forge →
        </motion.button>
      )}
    </motion.div>
  );
}
