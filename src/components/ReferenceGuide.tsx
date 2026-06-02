"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { DIE_CATALOG, STANDARD_DIE } from "@/types/dice";
import { POWER_UP_DEFS } from "@/types/powerups";
import { RARITY_COLOR, RARITY_LABEL } from "@/types/game";
import type { Rarity } from "@/types/game";
import type { DieDef } from "@/types/dice";
import type { PowerUpDef } from "@/types/powerups";

type Tab = "dice" | "powerups";

type HoveredItem =
  | { kind: "die"; def: DieDef }
  | { kind: "powerup"; def: PowerUpDef }
  | null;

const RARITY_ORDER: Rarity[] = ["common", "uncommon", "rare", "epic", "legendary"];

function groupByRarityThenTier(defs: DieDef[]): Map<Rarity, Map<string, DieDef[]>> {
  const map = new Map<Rarity, Map<string, DieDef[]>>();
  for (const d of defs) {
    if (!map.has(d.rarity)) map.set(d.rarity, new Map());
    const tierMap = map.get(d.rarity)!;
    const arr = tierMap.get(d.tier) ?? [];
    arr.push(d);
    tierMap.set(d.tier, arr);
  }
  return map;
}

function tierLabel(tier: string): string {
  return tier.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

const TIER_DESCRIPTIONS: Record<string, string> = {
  standard:     "Plain d6 — no special effects.",
  lucky:        "Biased toward 1s & 5s. Higher levels push the bias further.",
  weighted:     "Non-scoring faces have a chance to reroll automatically.",
  exploding:    "A 6 triggers a reroll. Higher levels make it guaranteed or chain.",
  wild:         "You declare the face after rolling. One or two uses per turn.",
  odd_bias:     "Favors odd faces (1, 3, 5). Great for scoring 1s and combos.",
  even_bias:    "Favors even faces (2, 4, 6). Good for three-of-a-kind streaks.",
  combo_hunter: "Locks onto a single face value (2, 3, or 4) at ~42% frequency.",
  sniper:       "Heavily biased toward 1. Stacks perfectly with other 1-hunters.",
  precision:    "Heavily biased toward 5. Silent but consistent.",
  healing:      "Restores your HP whenever it contributes to a scoring combo.",
  amplifier:    "Every scoring combo it joins scores ×1.5 or ×2.",
  cursed:       "Carries a bust risk but multiplies combo scores. High risk, high reward.",
  frozen:       "Auto-selects 1s & 5s for you so you never miss a scoring face.",
};

export default function ReferenceGuide() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("dice");
  const [hovered, setHovered] = useState<HoveredItem>(null);

  const allDice = [STANDARD_DIE, ...DIE_CATALOG];
  const grouped = groupByRarityThenTier(allDice);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        style={{
          background: "rgba(255,255,255,0.06)",
          border: "1px solid rgba(255,255,255,0.14)",
          borderRadius: 10,
          color: "rgba(255,255,255,0.75)",
          cursor: "pointer",
          fontSize: 13,
          fontWeight: 600,
          padding: "7px 13px",
          display: "flex",
          alignItems: "center",
          gap: 6,
          transition: "background 0.15s, border-color 0.15s",
        }}
        onMouseEnter={e => {
          (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.1)";
          (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(255,255,255,0.25)";
        }}
        onMouseLeave={e => {
          (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.06)";
          (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(255,255,255,0.14)";
        }}
      >
        📖 Guide
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setOpen(false)}
            style={{
              position: "fixed", inset: 0, zIndex: 9000,
              background: "rgba(0,0,0,0.72)",
              backdropFilter: "blur(6px)",
              display: "flex", alignItems: "center", justifyContent: "center",
              padding: "16px",
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.18 }}
              onClick={e => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: 820,
                maxHeight: "90vh",
                background: "#0f0d1a",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 20,
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                boxShadow: "0 24px 80px rgba(0,0,0,0.8)",
              }}
            >
              {/* Modal header */}
              <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                padding: "18px 22px 0",
                flexShrink: 0,
              }}>
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 900, color: "#fff", letterSpacing: "-0.02em" }}>
                  📖 Reference Guide
                </h2>
                <button
                  onClick={() => setOpen(false)}
                  style={{
                    background: "rgba(255,255,255,0.08)", border: "none", borderRadius: 8,
                    color: "rgba(255,255,255,0.5)", cursor: "pointer",
                    fontSize: 18, width: 32, height: 32, display: "flex",
                    alignItems: "center", justifyContent: "center",
                  }}
                >
                  ×
                </button>
              </div>

              {/* Tabs */}
              <div style={{ display: "flex", gap: 4, padding: "14px 22px 0", flexShrink: 0 }}>
                {(["dice", "powerups"] as Tab[]).map(t => (
                  <button
                    key={t}
                    onClick={() => { setTab(t); setHovered(null); }}
                    style={{
                      background: tab === t ? "rgba(124,58,237,0.22)" : "rgba(255,255,255,0.04)",
                      border: tab === t ? "1px solid rgba(124,58,237,0.6)" : "1px solid rgba(255,255,255,0.1)",
                      borderRadius: 9, color: tab === t ? "#c084fc" : "rgba(255,255,255,0.45)",
                      cursor: "pointer", fontSize: 13, fontWeight: 600,
                      padding: "7px 16px",
                    }}
                  >
                    {t === "dice" ? "🎲 Dice" : "⚡ Power-Ups"}
                  </button>
                ))}
              </div>

              {/* Divider */}
              <div style={{ height: 1, background: "rgba(255,255,255,0.07)", margin: "12px 0 0" }} />

              {/* Scrollable content */}
              <div style={{ flex: 1, overflowY: "auto", padding: "16px 22px", minHeight: 0 }}>

                {/* ── Dice tab ── */}
                {tab === "dice" && RARITY_ORDER.map(rarity => {
                  const tierMap = grouped.get(rarity);
                  if (!tierMap) return null;
                  const color = RARITY_COLOR[rarity];
                  return (
                    <div key={rarity} style={{ marginBottom: 28 }}>
                      {/* Rarity section header */}
                      <div style={{
                        display: "flex", alignItems: "center", gap: 8,
                        marginBottom: 14,
                      }}>
                        <div style={{ width: 3, height: 16, borderRadius: 2, background: color }} />
                        <span style={{ fontSize: 12, fontWeight: 800, color, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                          {RARITY_LABEL[rarity]}
                        </span>
                        <div style={{ flex: 1, height: 1, background: `${color}28` }} />
                      </div>
                      {/* Tier sub-groups */}
                      {Array.from(tierMap.entries()).map(([tier, defs]: [string, DieDef[]]) => (
                        <div key={tier} style={{ marginBottom: 16 }}>
                          <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 8 }}>
                            <span style={{ fontSize: 12, fontWeight: 700, color: "#e2e8f0", letterSpacing: "0.03em" }}>
                              {tierLabel(tier)}
                            </span>
                            <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>
                              {TIER_DESCRIPTIONS[tier] ?? ""}
                            </span>
                          </div>
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                            {defs.map((def: DieDef) => (
                              <DieCard
                                key={`${def.tier}-${def.level}`}
                                def={def}
                                isHovered={hovered?.kind === "die" && hovered.def === def}
                                onMouseEnter={() => setHovered({ kind: "die", def })}
                                onMouseLeave={() => setHovered(null)}
                              />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })}

                {/* ── Power-Ups tab ── */}
                {tab === "powerups" && RARITY_ORDER.map(rarity => {
                  const defs = POWER_UP_DEFS.filter(p => p.rarity === rarity);
                  if (defs.length === 0) return null;
                  const color = RARITY_COLOR[rarity];
                  return (
                    <div key={rarity} style={{ marginBottom: 28 }}>
                      <div style={{
                        display: "flex", alignItems: "center", gap: 8,
                        marginBottom: 14,
                      }}>
                        <div style={{ width: 3, height: 16, borderRadius: 2, background: color }} />
                        <span style={{ fontSize: 12, fontWeight: 800, color, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                          {RARITY_LABEL[rarity]}
                        </span>
                        <div style={{ flex: 1, height: 1, background: `${color}28` }} />
                      </div>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        {defs.map(def => (
                          <PowerUpCard
                            key={def.id}
                            def={def}
                            isHovered={hovered?.kind === "powerup" && hovered.def === def}
                            onMouseEnter={() => setHovered({ kind: "powerup", def })}
                            onMouseLeave={() => setHovered(null)}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Description panel */}
              <div style={{
                flexShrink: 0,
                borderTop: "1px solid rgba(255,255,255,0.07)",
                height: 80,
                padding: "12px 22px",
                display: "flex",
                alignItems: "center",
                overflow: "hidden",
              }}>
                <AnimatePresence mode="wait">
                  {hovered ? (
                    <motion.div
                      key={hovered.kind === "die" ? `${hovered.def.tier}-${hovered.def.level}` : hovered.def.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.12 }}
                      style={{ width: "100%" }}
                    >
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#fff", marginBottom: 3 }}>
                        {hovered.kind === "die"
                          ? `${hovered.def.name} — ${hovered.def.tagline}`
                          : `${hovered.def.icon} ${hovered.def.name} — ${hovered.def.tagline}`}
                      </div>
                      <div style={{ fontSize: 12, color: "rgba(255,255,255,0.55)", lineHeight: 1.5 }}>
                        {hovered.kind === "die" ? hovered.def.description : hovered.def.description}
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="placeholder"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      style={{ fontSize: 12, color: "rgba(255,255,255,0.2)", fontStyle: "italic" }}
                    >
                      Hover over any item to see its description.
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

// ── Sub-components ──────────────────────────────────────────────────────────

function DieCard({
  def, isHovered, onMouseEnter, onMouseLeave,
}: {
  def: DieDef;
  isHovered: boolean;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}) {
  const rarityColor = RARITY_COLOR[def.rarity];
  return (
    <div
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      style={{
        width: 148,
        padding: "11px 12px",
        borderRadius: 12,
        border: `1px solid ${isHovered ? rarityColor : "rgba(255,255,255,0.1)"}`,
        background: isHovered ? `${rarityColor}14` : "rgba(255,255,255,0.03)",
        cursor: "default",
        transition: "border-color 0.13s, background 0.13s",
        display: "flex",
        flexDirection: "column",
        gap: 5,
      }}
    >
      {/* Tier name + level */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: "#fff" }}>{def.name}</span>
        {def.tier !== "standard" && (
          <span style={{
            fontSize: 10, fontWeight: 800, color: "#64748b",
            background: "rgba(255,255,255,0.07)", borderRadius: 5, padding: "1px 5px",
          }}>
            L{def.level}
          </span>
        )}
      </div>
      {/* Tagline */}
      <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", lineHeight: 1.4 }}>
        {def.tagline}
      </div>
      {/* Rarity badge */}
      <div style={{
        fontSize: 10, fontWeight: 700, color: rarityColor,
        background: `${rarityColor}1a`, borderRadius: 5,
        padding: "2px 6px", alignSelf: "flex-start",
        letterSpacing: "0.02em",
      }}>
        {RARITY_LABEL[def.rarity]}
      </div>
    </div>
  );
}

function PowerUpCard({
  def, isHovered, onMouseEnter, onMouseLeave,
}: {
  def: PowerUpDef;
  isHovered: boolean;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}) {
  const rarityColor = RARITY_COLOR[def.rarity as Rarity];
  return (
    <div
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      style={{
        width: 170,
        padding: "11px 12px",
        borderRadius: 12,
        border: `1px solid ${isHovered ? rarityColor : "rgba(255,255,255,0.1)"}`,
        background: isHovered ? `${rarityColor}14` : "rgba(255,255,255,0.03)",
        cursor: "default",
        transition: "border-color 0.13s, background 0.13s",
        display: "flex",
        flexDirection: "column",
        gap: 5,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ fontSize: 16 }}>{def.icon}</span>
        <span style={{ fontSize: 11, fontWeight: 700, color: "#fff" }}>{def.name}</span>
      </div>
      <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", lineHeight: 1.4 }}>
        {def.tagline}
      </div>
      <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
        <div style={{
          fontSize: 10, fontWeight: 700, color: rarityColor,
          background: `${rarityColor}1a`, borderRadius: 5,
          padding: "2px 6px", letterSpacing: "0.02em",
        }}>
          {RARITY_LABEL[def.rarity as Rarity]}
        </div>
        <div style={{
          fontSize: 10, fontWeight: 700,
          color: def.type === "passive" ? "#86efac" : "#fbbf24",
          background: def.type === "passive" ? "rgba(134,239,172,0.12)" : "rgba(251,191,36,0.12)",
          borderRadius: 5, padding: "2px 6px", letterSpacing: "0.02em",
        }}>
          {def.type === "passive" ? "Passive" : "Active"}
        </div>
      </div>
    </div>
  );
}
