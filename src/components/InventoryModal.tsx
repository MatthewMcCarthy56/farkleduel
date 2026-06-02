"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { getDieDef } from "@/types/dice";
import { getPowerUpDef } from "@/types/powerups";
import { RARITY_COLOR, RARITY_LABEL, SCORE_UPGRADE_TIERS } from "@/types/game";
import type { CollectedDie } from "@/types/dice";
import type { PowerUpId, ScoringUpgrades } from "@/types/game";
import type { DieDef } from "@/types/dice";
import type { PowerUpDef } from "@/types/powerups";

interface Props {
  collection: CollectedDie[];
  loadout: CollectedDie[];
  playerPowerUp?: PowerUpId;
  coins: number;
  scoringUpgrades: ScoringUpgrades;
  playerHp: number;
  playerMaxHp: number;
}

type Tab = "dice" | "stats";

type HoveredItem =
  | { kind: "die"; def: DieDef; inLoadout: boolean; die: CollectedDie }
  | { kind: "powerup"; def: PowerUpDef }
  | null;

function tierLabel(tier: string) {
  return tier.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

// Group collected dice by tier
function groupCollection(
  collection: CollectedDie[],
  loadoutUids: Set<string>,
): Map<string, Array<{ die: CollectedDie; def: DieDef; inLoadout: boolean }>> {
  const map = new Map<string, Array<{ die: CollectedDie; def: DieDef; inLoadout: boolean }>>();
  for (const die of collection) {
    const def = getDieDef(die.tier, die.level);
    const entry = { die, def, inLoadout: loadoutUids.has(die.uid) };
    const arr = map.get(die.tier) ?? [];
    arr.push(entry);
    map.set(die.tier, arr);
  }
  return map;
}

export default function InventoryModal({
  collection,
  loadout,
  playerPowerUp,
  coins,
  scoringUpgrades,
  playerHp,
  playerMaxHp,
}: Props) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("dice");
  const [hovered, setHovered] = useState<HoveredItem>(null);

  const loadoutUids = new Set(loadout.map(d => d.uid));
  const grouped = groupCollection(collection, loadoutUids);
  const powerUpDef = playerPowerUp ? getPowerUpDef(playerPowerUp) : null;
  const hpPct = Math.max(0, Math.min(1, playerHp / playerMaxHp));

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
        🎒 Inventory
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
              padding: 16,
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
              {/* Header */}
              <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                padding: "18px 22px 0", flexShrink: 0,
              }}>
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 900, color: "#fff", letterSpacing: "-0.02em" }}>
                  🎒 Inventory
                </h2>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  {/* Coins */}
                  <div style={{
                    display: "flex", alignItems: "center", gap: 5,
                    background: "rgba(245,158,11,0.12)", border: "1px solid rgba(245,158,11,0.3)",
                    borderRadius: 9, padding: "5px 10px",
                  }}>
                    <span style={{ fontSize: 14 }}>🪙</span>
                    <span style={{ fontSize: 14, fontWeight: 800, color: "#f59e0b" }}>
                      {coins.toLocaleString()}
                    </span>
                  </div>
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
              </div>

              {/* HP bar */}
              <div style={{ padding: "12px 22px 0", flexShrink: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                  <span style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", fontWeight: 600 }}>HP</span>
                  <span style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", fontWeight: 700 }}>
                    {playerHp.toLocaleString()} / {playerMaxHp.toLocaleString()}
                  </span>
                </div>
                <div style={{ height: 6, background: "rgba(255,255,255,0.08)", borderRadius: 999, overflow: "hidden" }}>
                  <motion.div
                    animate={{ width: `${hpPct * 100}%` }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                    style={{
                      height: "100%", borderRadius: 999,
                      background: hpPct > 0.5 ? "#22c55e" : hpPct > 0.25 ? "#f59e0b" : "#ef4444",
                    }}
                  />
                </div>
              </div>

              {/* Tabs */}
              <div style={{ display: "flex", gap: 4, padding: "14px 22px 0", flexShrink: 0 }}>
                {(["dice", "stats"] as Tab[]).map(t => (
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
                    {t === "dice" ? `🎲 Dice (${collection.length})` : "📊 Stats & Power-Up"}
                  </button>
                ))}
              </div>

              {/* Divider */}
              <div style={{ height: 1, background: "rgba(255,255,255,0.07)", margin: "12px 0 0" }} />

              {/* Scrollable content */}
              <div style={{ flex: 1, overflowY: "auto", padding: "16px 22px", minHeight: 0 }}>

                {/* ── Dice tab ── */}
                {tab === "dice" && (
                  <>
                    {/* Loadout strip */}
                    <div style={{ marginBottom: 22 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.35)", letterSpacing: "0.06em", marginBottom: 8, textTransform: "uppercase" }}>
                        Active Loadout
                      </div>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        {loadout.map((die, i) => {
                          const def = getDieDef(die.tier, die.level);
                          return (
                            <CollectionDieCard
                              key={die.uid + i}
                              def={def}
                              inLoadout
                              isHovered={hovered?.kind === "die" && hovered.def === def && hovered.inLoadout && hovered.die?.uid === die.uid}
                              uid={die.uid}
                              onMouseEnter={() => setHovered({ kind: "die", def, inLoadout: true, die })}
                              onMouseLeave={() => setHovered(null)}
                            />
                          );
                        })}
                      </div>
                    </div>

                    {/* Full collection grouped by tier */}
                    <div style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.35)", letterSpacing: "0.06em", marginBottom: 10, textTransform: "uppercase" }}>
                      Full Collection
                    </div>
                    {Array.from(grouped.entries()).map(([tier, entries]) => (
                      <div key={tier} style={{ marginBottom: 20 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: "#e2e8f0", marginBottom: 8 }}>
                          {tierLabel(tier)}
                          <span style={{ color: "rgba(255,255,255,0.3)", fontWeight: 400, marginLeft: 6 }}>
                            ×{entries.length}
                          </span>
                        </div>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          {entries.map(({ die, def, inLoadout }) => (
                            <CollectionDieCard
                              key={die.uid}
                              def={def}
                              inLoadout={inLoadout}
                              isHovered={hovered?.kind === "die" && hovered.die?.uid === die.uid}
                              uid={die.uid}
                              onMouseEnter={() => setHovered({ kind: "die", def, inLoadout, die })}
                              onMouseLeave={() => setHovered(null)}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </>
                )}

                {/* ── Stats tab ── */}
                {tab === "stats" && (
                  <>
                    {/* Permanent Power-Up */}
                    <div style={{ marginBottom: 24 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.35)", letterSpacing: "0.06em", marginBottom: 10, textTransform: "uppercase" }}>
                        Permanent Power-Up
                      </div>
                      {powerUpDef ? (
                        <div
                          onMouseEnter={() => setHovered({ kind: "powerup", def: powerUpDef })}
                          onMouseLeave={() => setHovered(null)}
                          style={{
                            display: "inline-flex", flexDirection: "column", gap: 6,
                            padding: "12px 16px", borderRadius: 14,
                            border: `1px solid ${hovered?.kind === "powerup" ? powerUpDef.color : "rgba(255,255,255,0.12)"}`,
                            background: hovered?.kind === "powerup" ? `${powerUpDef.color}18` : "rgba(255,255,255,0.04)",
                            cursor: "default", transition: "border-color 0.13s, background 0.13s",
                            minWidth: 200,
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{ fontSize: 22 }}>{powerUpDef.icon}</span>
                            <div>
                              <div style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>{powerUpDef.name}</div>
                              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.45)", marginTop: 1 }}>{powerUpDef.tagline}</div>
                            </div>
                          </div>
                          <div style={{
                            fontSize: 10, fontWeight: 700,
                            color: powerUpDef.type === "passive" ? "#86efac" : "#fbbf24",
                            background: powerUpDef.type === "passive" ? "rgba(134,239,172,0.12)" : "rgba(251,191,36,0.12)",
                            borderRadius: 5, padding: "2px 7px", alignSelf: "flex-start",
                          }}>
                            {powerUpDef.type === "passive" ? "Passive" : "Active"}
                          </div>
                        </div>
                      ) : (
                        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.25)", fontStyle: "italic" }}>
                          No permanent power-up assigned.
                        </div>
                      )}
                    </div>

                    {/* Scoring Upgrades */}
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.35)", letterSpacing: "0.06em", marginBottom: 10, textTransform: "uppercase" }}>
                        Scoring Upgrades
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {(Object.entries(SCORE_UPGRADE_TIERS) as Array<[keyof ScoringUpgrades, typeof SCORE_UPGRADE_TIERS[keyof ScoringUpgrades]]>).map(([key, meta]) => {
                          const current = scoringUpgrades[key] ?? meta.base;
                          const isUpgraded = current !== meta.base;
                          const maxTierValue = meta.tiers[meta.tiers.length - 1].value;
                          const isMaxed = current === maxTierValue;
                          return (
                            <div key={key} style={{
                              display: "flex", alignItems: "center", justifyContent: "space-between",
                              padding: "9px 13px", borderRadius: 10,
                              background: isUpgraded ? "rgba(124,58,237,0.08)" : "rgba(255,255,255,0.03)",
                              border: `1px solid ${isUpgraded ? "rgba(124,58,237,0.3)" : "rgba(255,255,255,0.07)"}`,
                            }}>
                              <div>
                                <div style={{ fontSize: 12, fontWeight: 600, color: "#e2e8f0" }}>{meta.label}</div>
                                <div style={{ fontSize: 10, color: "rgba(255,255,255,0.3)", marginTop: 1 }}>{meta.desc}</div>
                              </div>
                              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                <span style={{
                                  fontSize: 13, fontWeight: 800,
                                  color: isMaxed ? "#f59e0b" : isUpgraded ? "#c084fc" : "rgba(255,255,255,0.5)",
                                }}>
                                  {typeof current === "number" && current < 10
                                    ? `×${current}`
                                    : current.toLocaleString()}
                                </span>
                                {isMaxed && (
                                  <span style={{ fontSize: 10, fontWeight: 700, color: "#f59e0b", background: "rgba(245,158,11,0.15)", borderRadius: 5, padding: "2px 6px" }}>
                                    MAX
                                  </span>
                                )}
                                {isUpgraded && !isMaxed && (
                                  <span style={{ fontSize: 10, fontWeight: 700, color: "#c084fc", background: "rgba(192,132,252,0.12)", borderRadius: 5, padding: "2px 6px" }}>
                                    UPGRADED
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Description panel */}
              <div style={{
                flexShrink: 0,
                borderTop: "1px solid rgba(255,255,255,0.07)",
                minHeight: 74,
                padding: "12px 22px",
                display: "flex",
                alignItems: "center",
              }}>
                <AnimatePresence mode="wait">
                  {hovered ? (
                    <motion.div
                      key={hovered.kind === "die" ? `die-${hovered.die?.uid}` : hovered.def.id}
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
                        {hovered.def.description}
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
                      Hover over a die or power-up to see its description.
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

// ── Sub-component ─────────────────────────────────────────────────────────────

function CollectionDieCard({
  def, inLoadout, isHovered, uid, onMouseEnter, onMouseLeave,
}: {
  def: DieDef;
  inLoadout: boolean;
  isHovered: boolean;
  uid: string;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}) {
  void uid;
  const rarityColor = RARITY_COLOR[def.rarity];
  return (
    <div
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      style={{
        width: 140,
        padding: "10px 11px",
        borderRadius: 12,
        border: `1px solid ${isHovered ? rarityColor : inLoadout ? "rgba(124,58,237,0.45)" : "rgba(255,255,255,0.09)"}`,
        background: isHovered
          ? `${rarityColor}14`
          : inLoadout
            ? "rgba(124,58,237,0.1)"
            : "rgba(255,255,255,0.03)",
        cursor: "default",
        transition: "border-color 0.13s, background 0.13s",
        display: "flex",
        flexDirection: "column",
        gap: 5,
        position: "relative",
      }}
    >
      {inLoadout && (
        <div style={{
          position: "absolute", top: 6, right: 7,
          fontSize: 9, fontWeight: 800, color: "#a78bfa",
          background: "rgba(124,58,237,0.25)", borderRadius: 4, padding: "1px 5px",
          letterSpacing: "0.03em",
        }}>
          EQUIPPED
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingRight: inLoadout ? 52 : 0 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: "#fff", lineHeight: 1.2 }}>{def.name}</span>
        {def.tier !== "standard" && (
          <span style={{
            fontSize: 10, fontWeight: 800, color: "#64748b",
            background: "rgba(255,255,255,0.07)", borderRadius: 5, padding: "1px 5px",
            flexShrink: 0,
          }}>
            L{def.level}
          </span>
        )}
      </div>
      <div style={{ fontSize: 10, color: "rgba(255,255,255,0.38)", lineHeight: 1.4 }}>
        {def.tagline}
      </div>
      <div style={{
        fontSize: 10, fontWeight: 700, color: rarityColor,
        background: `${rarityColor}1a`, borderRadius: 5,
        padding: "2px 6px", alignSelf: "flex-start",
      }}>
        {RARITY_LABEL[def.rarity]}
      </div>
    </div>
  );
}
