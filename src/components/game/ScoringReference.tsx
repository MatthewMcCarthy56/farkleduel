"use client";

import type { ScoringUpgrades } from "@/types/game";
import { SCORE_UPGRADE_TIERS } from "@/types/game";

interface Props {
  upgrades?: ScoringUpgrades;
  label?: string;
}

type Row =
  | { key: keyof ScoringUpgrades; label: string; baseDisplay: string }
  | { key: null; label: string; pts: string }
  | { key: "computed"; label: string; compute: (u: ScoringUpgrades) => string };

const ROWS: Array<Row> = [
  { key: "single1",      label: "Single 1",       baseDisplay: "100"   },
  { key: "single5",      label: "Single 5",       baseDisplay: "50"    },
  { key: "computed",     label: "Three 1s",        compute: (u) => Math.round(1000 * (u.threeOfAKind ?? 1)).toLocaleString() },
  { key: "computed",     label: "Three 2s–6s",     compute: (u) => `face×${(u.threeOfAKind ?? 1) * 100}` },
  { key: "threeOfAKind", label: "Three of a Kind", baseDisplay: "×1"   },
  { key: "fourOfAKind",  label: "Four of a Kind",  baseDisplay: "×2"   },
  { key: "fiveOfAKind",  label: "Five of a Kind",  baseDisplay: "×4"   },
  { key: "sixOfAKind",   label: "Six of a Kind",   baseDisplay: "×8"   },
  { key: "straight",     label: "Straight 1–6",    baseDisplay: "1,500" },
  { key: "threePairs",   label: "Three Pairs",     baseDisplay: "1,500" },
];

const MULTIPLIER_KEYS = new Set<keyof ScoringUpgrades>(["threeOfAKind", "fourOfAKind", "fiveOfAKind", "sixOfAKind"]);

function displayValue(key: keyof ScoringUpgrades, val: number): string {
  if (MULTIPLIER_KEYS.has(key)) return `×${val}`;
  return val.toLocaleString();
}

export default function ScoringReference({ upgrades = {}, label = "Scoring" }: Props) {
  return (
    <div style={{
      width: 200,
      flexShrink: 0,
      background: "rgba(255,255,255,0.04)",
      border: "1px solid rgba(255,255,255,0.09)",
      borderRadius: 18,
      padding: "18px 16px",
    }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: "rgba(255,255,255,0.3)", textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 14, textAlign: "center" }}>
        {label}
      </div>

      {/* Header row */}
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, paddingBottom: 8, borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
        <span style={{ fontSize: 10, fontWeight: 600, color: "rgba(255,255,255,0.25)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Combo</span>
        <span style={{ fontSize: 10, fontWeight: 600, color: "rgba(255,255,255,0.25)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Pts</span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
        {ROWS.map(row => {
          if (row.key === null || row.key === "computed") {
            const pts = row.key === "computed" ? row.compute(upgrades) : row.pts;
            return (
              <div key={row.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 12, color: "rgba(255,255,255,0.55)" }}>{row.label}</span>
                <span style={{ fontSize: 12, fontWeight: 600, color: "rgba(255,255,255,0.7)" }}>{pts}</span>
              </div>
            );
          }

          const tierDef = SCORE_UPGRADE_TIERS[row.key];
          const currentVal = upgrades[row.key] ?? tierDef.base;
          const isMaxed = currentVal === tierDef.tiers[tierDef.tiers.length - 1].value;

          return (
            <div key={row.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 12, color: isMaxed ? "rgba(253,224,71,0.8)" : "rgba(255,255,255,0.55)" }}>
                {row.label}
              </span>
              <span style={{
                fontSize: 12,
                fontWeight: 600,
                color: isMaxed ? "#fde047" : "rgba(255,255,255,0.7)",
              }}>
                {isMaxed ? `★ ${displayValue(row.key, currentVal)}` : displayValue(row.key, currentVal)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
