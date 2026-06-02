"use client";

import { motion } from "framer-motion";
import { findScoringCombinations } from "@/lib/game-engine";
import type { Die, ScoringUpgrades } from "@/types/game";

interface Props {
  rolledDice: Die[];
  selectedDice: Die[];
  turnScore: number;
  scoringUpgrades?: ScoringUpgrades;
}

export default function ScoringHints({ rolledDice, selectedDice, turnScore, scoringUpgrades }: Props) {
  const selectedScore = findScoringCombinations(selectedDice, scoringUpgrades).reduce((s, c) => s + c.points, 0);
  const turnTotal = turnScore + selectedScore;

  if (rolledDice.length === 0) return null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>

      {/* Roll / Turn totals — always reserves space to avoid layout shift */}
      <div style={{ display: "flex", justifyContent: "center", gap: 18, visibility: selectedScore > 0 ? "visible" : "hidden" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Roll</div>
          <motion.div
            key={selectedScore}
            initial={{ scale: 1.3, color: "#fde047" }}
            animate={{ scale: 1, color: "#fde047" }}
            transition={{ type: "spring", stiffness: 400, damping: 18 }}
            style={{ fontSize: 15, fontWeight: 700 }}
          >
            +{selectedScore.toLocaleString()}
          </motion.div>
        </div>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Turn</div>
          <motion.div
            key={turnTotal}
            initial={{ scale: 1.15, color: "#a78bfa" }}
            animate={{ scale: 1, color: "#a78bfa" }}
            transition={{ type: "spring", stiffness: 400, damping: 18 }}
            style={{ fontSize: 15, fontWeight: 700 }}
          >
            +{turnTotal.toLocaleString()}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
