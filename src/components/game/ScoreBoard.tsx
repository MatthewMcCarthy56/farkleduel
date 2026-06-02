"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { PlayerState } from "@/types/game";

interface Props {
  player: PlayerState;
  isActive: boolean;
  label: string;
  color?: string;
  lastBanked?: number;
}

export default function ScoreBoard({ player, isActive, label, color = "#7c3aed", lastBanked = 0 }: Props) {
  const hpPct = Math.max(0, (player.hp / player.maxHp) * 100);
  const hpColor = hpPct > 50 ? "#22c55e" : hpPct > 25 ? "#f59e0b" : "#ef4444";

  return (
    <motion.div
      animate={
        isActive
          ? { borderColor: `${color}bb`, backgroundColor: `${color}18` }
          : { borderColor: "rgba(255,255,255,0.08)", backgroundColor: "rgba(255,255,255,0.02)" }
      }
      transition={{ duration: 0.3 }}
      className="scoreboard-card"
      style={{ borderWidth: 2, borderStyle: "solid", borderRadius: 18, padding: "16px 18px", flex: 1, position: "relative", overflow: "hidden" }}
    >
      {/* Active glow */}
      {isActive && (
        <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse at 50% 0%, ${color}28, transparent 70%)`, pointerEvents: "none" }} />
      )}

      {/* Name row */}
      <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 12, position: "relative" }}>
        <AnimatePresence>
          {isActive && (
            <motion.span
              initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }}
              style={{ width: 8, height: 8, borderRadius: "50%", background: color, boxShadow: `0 0 10px ${color}`, display: "inline-block", flexShrink: 0 }}
            />
          )}
        </AnimatePresence>
        <span style={{ fontWeight: 700, fontSize: 11, color: isActive ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.4)", letterSpacing: "0.12em", textTransform: "uppercase" }}>
          {label}
        </span>
      </div>

      {/* HP number */}
      <div style={{ display: "flex", alignItems: "baseline", gap: 5, marginBottom: 8, position: "relative" }}>
        <motion.span
          key={player.hp}
          initial={{ scale: 1.35, color: hpColor }}
          animate={{ scale: 1, color: hpColor }}
          transition={{ type: "spring", stiffness: 380, damping: 18 }}
          className="scoreboard-hp-value"
          style={{ fontSize: 30, fontWeight: 900, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}
        >
          {player.hp.toLocaleString()}
        </motion.span>
        <span style={{ fontSize: 12, color: "rgba(255,255,255,0.22)" }}>/ {player.maxHp.toLocaleString()}</span>
        <span style={{ fontSize: 15 }}>❤️</span>
      </div>

      {/* HP bar */}
      <div style={{ height: 8, background: "rgba(255,255,255,0.07)", borderRadius: 999, overflow: "hidden", marginBottom: (player.barrierHp ?? 0) > 0 ? 6 : 14, position: "relative" }}>
        <motion.div
          animate={{ width: `${hpPct}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          style={{ height: "100%", background: `linear-gradient(90deg, ${hpColor}cc, ${hpColor})`, borderRadius: 999, boxShadow: `0 0 8px ${hpColor}88` }}
        />
      </div>

      {/* Barrier HP */}
      {(player.barrierHp ?? 0) > 0 && (
        <div style={{ marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
            <span style={{ fontSize: 10, color: "#10b981", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>🛡️ Barrier</span>
            <span style={{ fontSize: 11, fontWeight: 700, color: "#10b981" }}>{player.barrierHp!.toLocaleString()}</span>
          </div>
          <div style={{ height: 4, background: "rgba(16,185,129,0.15)", borderRadius: 999, overflow: "hidden" }}>
            <motion.div
              animate={{ width: `${Math.min(100, (player.barrierHp! / 1500) * 100)}%` }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              style={{ height: "100%", background: "linear-gradient(90deg, #10b98199, #10b981)", borderRadius: 999 }}
            />
          </div>
        </div>
      )}

      {/* Banked / Bust — always reserves space */}
      <div style={{ borderTop: "1px solid rgba(255,255,255,0.07)", paddingTop: 10, position: "relative", visibility: player.turnPhase === "busted" || lastBanked > 0 ? "visible" : "hidden" }}>
        <AnimatePresence mode="wait">
          {player.turnPhase === "busted" ? (
            <motion.div key="bust"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              style={{ fontSize: 14, fontWeight: 700, color: "#f87171" }}>
              BUST! 💀
            </motion.div>
          ) : (
            <motion.div key="banked" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              style={{ display: "flex", alignItems: "baseline", gap: 5 }}>
              <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>Banked</span>
              <motion.span
                key={lastBanked}
                initial={{ scale: 1.2 }}
                animate={{ scale: 1 }}
                style={{ fontSize: 17, fontWeight: 800, color: "#34d399" }}
              >
                +{lastBanked.toLocaleString()}
              </motion.span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
