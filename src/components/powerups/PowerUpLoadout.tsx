"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { PowerUpId } from "@/types/game";
import { POWER_UP_DEFS, getPowerUpDef } from "@/types/powerups";

interface Props {
  powerUpCollection: PowerUpId[];
  onConfirm: (selected: PowerUpId[]) => void;
}

export default function PowerUpLoadout({ powerUpCollection, onConfirm }: Props) {
  const passives = powerUpCollection.filter(id => getPowerUpDef(id).type === "passive");
  const actives  = powerUpCollection.filter(id => getPowerUpDef(id).type === "active");

  const [selectedPassive, setSelectedPassive] = useState<PowerUpId | null>(passives[0] ?? null);
  const [selectedActive,  setSelectedActive]  = useState<PowerUpId | null>(actives[0] ?? null);

  const ready = selectedPassive !== null || selectedActive !== null;
  const selected = [
    ...(selectedPassive ? [selectedPassive] : []),
    ...(selectedActive  ? [selectedActive]  : []),
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{
        position: "fixed", inset: 0, zIndex: 50,
        background: "rgba(0,0,0,0.9)",
        backdropFilter: "blur(8px)",
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        padding: "24px 16px", gap: 28,
        overflowY: "auto",
      }}
    >
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        style={{ textAlign: "center" }}
      >
        <div style={{ fontSize: 44, marginBottom: 10 }}>⚡</div>
        <h2 style={{ fontSize: 26, fontWeight: 900, color: "#fff", margin: 0 }}>
          Choose Your Power-Ups
        </h2>
        <p style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", margin: "6px 0 0" }}>
          Pick one passive and one active to bring into battle
        </p>
      </motion.div>

      <div style={{ display: "flex", gap: 32, flexWrap: "wrap", justifyContent: "center", width: "100%", maxWidth: 720 }}>
        {/* Passive column */}
        <Section
          label="Passive"
          color="#86efac"
          items={passives}
          selected={selectedPassive}
          onSelect={setSelectedPassive}
        />

        {/* Active column */}
        <Section
          label="Active"
          color="#fbbf24"
          items={actives}
          selected={selectedActive}
          onSelect={setSelectedActive}
        />
      </div>

      {/* Confirm */}
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: ready ? 1 : 0.35 }}
        onClick={() => ready && onConfirm(selected)}
        disabled={!ready}
        whileHover={ready ? { scale: 1.04 } : undefined}
        whileTap={ready ? { scale: 0.96 } : undefined}
        style={{
          padding: "13px 44px",
          background: ready ? "#7c3aed" : "rgba(255,255,255,0.08)",
          color: "#fff", fontWeight: 700, fontSize: 16,
          border: "none", borderRadius: 13,
          cursor: ready ? "pointer" : "not-allowed",
          boxShadow: ready ? "0 4px 20px rgba(124,58,237,0.5)" : "none",
          transition: "all 0.2s",
        }}
      >
        Enter Battle →
      </motion.button>
    </motion.div>
  );
}

function Section({
  label, color, items, selected, onSelect,
}: {
  label: string;
  color: string;
  items: PowerUpId[];
  selected: PowerUpId | null;
  onSelect: (id: PowerUpId) => void;
}) {
  if (items.length === 0) return null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 200 }}>
      <div style={{
        fontSize: 10, fontWeight: 800, letterSpacing: "0.1em",
        textTransform: "uppercase", color,
        borderBottom: `1px solid ${color}33`, paddingBottom: 6,
      }}>
        {label}
      </div>
      {items.map((id, i) => {
        const def = getPowerUpDef(id);
        const isPicked = selected === id;
        return (
          <motion.button
            key={id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 + i * 0.06, type: "spring", stiffness: 300, damping: 24 }}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onSelect(id)}
            style={{
              width: "100%",
              borderRadius: 14,
              background: isPicked ? `${def.color}18` : "rgba(255,255,255,0.04)",
              border: `2px solid ${isPicked ? def.color : "rgba(255,255,255,0.1)"}`,
              boxShadow: isPicked ? `0 0 20px ${def.color}44` : "none",
              cursor: "pointer", padding: 0, overflow: "hidden",
              textAlign: "left",
              transition: "border-color 0.2s, box-shadow 0.2s, background 0.2s",
            }}
          >
            <div style={{
              background: `${def.color}18`,
              borderBottom: `1px solid ${def.color}28`,
              padding: "6px 12px",
              display: "flex", alignItems: "center", gap: 6,
            }}>
              <span style={{ fontSize: 14 }}>{def.icon}</span>
              <span style={{ fontSize: 11, fontWeight: 800, color: def.color }}>{def.name}</span>
              <AnimatePresence>
                {isPicked && (
                  <motion.span
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0 }}
                    style={{ marginLeft: "auto", fontSize: 12, color: def.color }}
                  >
                    ✓
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
            <div style={{ padding: "10px 12px 12px" }}>
              <div style={{ fontSize: 10, color: def.color, fontWeight: 600, marginBottom: 4 }}>
                {def.tagline}
              </div>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.38)", lineHeight: 1.5 }}>
                {def.description}
              </div>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}
