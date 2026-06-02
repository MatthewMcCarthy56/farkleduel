"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { RunModifier } from "@/types/runModifiers";

interface Props {
  options: RunModifier[];
  onPick: (modifierId: string) => void;
}

export default function ModifierPicker({ options, onPick }: Props) {
  const [picked, setPicked] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  function handleConfirm() {
    if (!picked || confirmed) return;
    setConfirmed(true);
    setTimeout(() => onPick(picked), 500);
  }

  const pickedMod = options.find(m => m.id === picked);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{
        position: "fixed", inset: 0, zIndex: 70,
        background: "rgba(0,0,0,0.94)",
        backdropFilter: "blur(10px)",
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
        transition={{ delay: 0.08 }}
        style={{ textAlign: "center" }}
      >
        <div style={{ fontSize: 48, marginBottom: 10 }}>🌀</div>
        <h2 style={{ fontSize: 28, fontWeight: 900, color: "#fff", margin: 0 }}>
          Choose Your Run Modifier
        </h2>
        <p style={{ fontSize: 13, color: "rgba(255,255,255,0.4)", margin: "8px 0 0" }}>
          This rule applies for the entire run — choose wisely.
        </p>
      </motion.div>

      {/* Cards */}
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center" }}>
        {options.map((mod, i) => {
          const isPicked = picked === mod.id;
          return (
            <motion.button
              key={mod.id}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 + i * 0.08, type: "spring", stiffness: 260, damping: 20 }}
              whileHover={!confirmed ? { scale: 1.04 } : undefined}
              whileTap={!confirmed ? { scale: 0.96 } : undefined}
              onClick={() => !confirmed && setPicked(mod.id)}
              style={{
                width: 210,
                borderRadius: 18,
                background: isPicked ? `${mod.color}18` : "rgba(255,255,255,0.04)",
                border: `2px solid ${isPicked ? mod.color : "rgba(255,255,255,0.1)"}`,
                boxShadow: isPicked ? `0 0 28px ${mod.color}44` : "none",
                cursor: confirmed ? "default" : "pointer",
                padding: 0,
                overflow: "hidden",
                transition: "border-color 0.2s, box-shadow 0.2s, background 0.2s",
                textAlign: "left",
              }}
            >
              {/* Icon strip */}
              <div style={{
                background: `${mod.color}22`,
                borderBottom: `1px solid ${mod.color}33`,
                padding: "14px 16px 10px",
                display: "flex", alignItems: "center", gap: 10,
              }}>
                <span style={{ fontSize: 28, lineHeight: 1 }}>{mod.icon}</span>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: "#fff" }}>{mod.name}</div>
                  <div style={{ fontSize: 10, color: mod.color, fontWeight: 600, fontStyle: "italic" }}>
                    {mod.flavor}
                  </div>
                </div>
              </div>

              {/* Description */}
              <div style={{ padding: "12px 16px 14px" }}>
                <div style={{ fontSize: 12, color: "rgba(255,255,255,0.55)", lineHeight: 1.55 }}>
                  {mod.description}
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
                      background: `${mod.color}22`,
                      border: `1px solid ${mod.color}55`,
                      borderRadius: 8,
                      textAlign: "center",
                      fontSize: 12, fontWeight: 700, color: mod.color,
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
          background: pickedMod ? pickedMod.color : "rgba(255,255,255,0.08)",
          color: "#fff", fontWeight: 700, fontSize: 16,
          border: "none", borderRadius: 13,
          cursor: picked && !confirmed ? "pointer" : "not-allowed",
          boxShadow: pickedMod ? `0 4px 20px ${pickedMod.color}88` : "none",
          transition: "all 0.2s",
        }}
      >
        {confirmed ? "Loading…" : "Lock In Modifier →"}
      </motion.button>
    </motion.div>
  );
}
