"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { nanoid } from "nanoid";
import type { CollectedDie } from "@/types/dice";
import { DIE_CATALOG, getDieDef } from "@/types/dice";
import { RARITY_COLOR, RARITY_LABEL, SCORE_UPGRADE_TIERS } from "@/types/game";
import type { Rarity } from "@/types/game";
import type { PowerUpId, ScoringUpgrades } from "@/types/game";
import { POWER_UP_DEFS } from "@/types/powerups";
import DiceFaceDisplay from "@/components/dice/DiceFace";

// ─── Pricing ──────────────────────────────────────────────────────────────────

const DIE_PRICE: Record<string, number> = {
  uncommon:  150,
  rare:      300,
  epic:      600,
  legendary: 1000,
};

const POWERUP_PRICE: Record<PowerUpId, number> = {
  insurance:       200,
  second_chance:   200,
  hot_streak:      250,
  sabotage:        300,
  hex:             275,
  chain_lightning: 350,
  exploit:         300,
  freeze:          400,
  barrier:         250,
  resilience:      200,
  momentum:        350,
  rewind:          225,
  loaded_roll:     175,
  converter:       300,
  jackpot:         350,
  gambler:         150,
  overdrive:       450,
  swap:            200,
};

const TIER_BG: Record<string, string> = {
  standard:      "linear-gradient(135deg,#ffffff,#f1eeff)",
  lucky:         "linear-gradient(135deg,#fffef0,#fef3c7)",
  weighted:      "linear-gradient(135deg,#f0f8ff,#dbeafe)",
  exploding:     "linear-gradient(135deg,#fff5f5,#fee2e2)",
  wild:          "linear-gradient(135deg,#f0fff8,#d1fae5)",
  odd_bias:      "linear-gradient(135deg,#fdf4ff,#d8b4fe)",
  even_bias:     "linear-gradient(135deg,#f0fdfa,#5eead4)",
  combo_hunter:  "linear-gradient(135deg,#fff1f2,#fda4af)",
  sniper:        "linear-gradient(135deg,#fff1f2,#f43f5e)",
  precision:     "linear-gradient(135deg,#fff7ed,#fb923c)",
  healing:       "linear-gradient(135deg,#f0fdf4,#4ade80)",
  amplifier:     "linear-gradient(135deg,#fefce8,#fbbf24)",
  cursed:        "linear-gradient(135deg,#1e1b2e,#4c1d95)",
  frozen:        "linear-gradient(135deg,#e0f7ff,#38bdf8)",
};

const TIER_ICON: Record<string, string> = {
  standard:     "",
  lucky:        "★",
  weighted:     "⚖",
  exploding:    "💥",
  wild:         "✦",
  odd_bias:     "♣",
  even_bias:    "♦",
  combo_hunter: "⊞",
  sniper:       "⊕",
  precision:    "✧",
  healing:      "♥",
  amplifier:    "✕",
  cursed:       "☠",
  frozen:       "❄",
};

const HEAL_OPTIONS = [
  { label: "Minor Potion", amount: 2_000, cost: 150, icon: "🧪" },
  { label: "Major Potion", amount: 5_000, cost: 350, icon: "⚗️" },
  { label: "Full Restore", amount: Infinity, cost: 700, icon: "💊" },
] as const;

type Tab = "dice" | "powerups" | "forge" | "healing";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "dice",    label: "Dice",      icon: "🎲" },
  { id: "powerups",label: "Power-Ups", icon: "⚡" },
  { id: "forge",   label: "Forge",     icon: "⚒️" },
  { id: "healing", label: "Healing",   icon: "❤️" },
];

// ─── Props ────────────────────────────────────────────────────────────────────

interface Props {
  coins: number;
  powerUpCollection: PowerUpId[];
  scoringUpgrades?: ScoringUpgrades;
  playerHp: number;
  playerMaxHp: number;
  onBuyDie: (die: CollectedDie, price: number) => void;
  onBuyPowerUp: (id: PowerUpId, price: number) => void;
  onUpgradeScore: (key: keyof ScoringUpgrades, newValue: number, cost: number) => void;
  onHeal: (amount: number, cost: number) => void;
  onLeave: () => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function ShopView({ coins, powerUpCollection, scoringUpgrades = {}, playerHp, playerMaxHp, onBuyDie, onBuyPowerUp, onUpgradeScore, onHeal, onLeave }: Props) {
  const [bought, setBought] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<Tab>("dice");

  const diceForSale = useMemo<CollectedDie[]>(() => {
    const shuffled = [...DIE_CATALOG].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 4).map(def => ({
      uid: nanoid(8),
      tier: def.tier,
      level: def.level,
      rarity: def.rarity,
    }));
  }, []);

  const powerUpsForSale = useMemo<PowerUpId[]>(() => {
    const unowned = POWER_UP_DEFS.filter(p => !powerUpCollection.includes(p.id));
    return unowned.sort(() => Math.random() - 0.5).slice(0, 3).map(p => p.id);
  }, [powerUpCollection]);

  function handleBuyDie(die: CollectedDie) {
    const price = DIE_PRICE[die.rarity] ?? 300;
    if (coins < price || bought.has(die.uid)) return;
    onBuyDie(die, price);
    setBought(prev => new Set([...prev, die.uid]));
  }

  function handleBuyPowerUp(id: PowerUpId) {
    const price = POWERUP_PRICE[id];
    const key = `pu-${id}`;
    if (coins < price || bought.has(key)) return;
    onBuyPowerUp(id, price);
    setBought(prev => new Set([...prev, key]));
  }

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
        padding: "20px 16px 16px",
        overflow: "hidden",
        gap: 16,
      }}
    >
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}
        style={{ textAlign: "center", flexShrink: 0 }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
          <span style={{ fontSize: 28 }}>🏪</span>
          <h2 style={{ fontSize: 22, fontWeight: 900, color: "#fff", margin: 0 }}>The Merchant</h2>
          {/* Coin balance */}
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 5,
            marginLeft: 8,
            background: "rgba(245,158,11,0.12)",
            border: "1px solid rgba(245,158,11,0.35)",
            borderRadius: 10, padding: "5px 12px",
          }}>
            <span style={{ fontSize: 15 }}>🪙</span>
            <span style={{ fontSize: 17, fontWeight: 900, color: "#f59e0b" }}>{coins.toLocaleString()}</span>
          </div>
        </div>
      </motion.div>

      {/* Tabs + scrollable content — grouped so tabs sit right above the cards */}
      <div style={{ flex: 1, width: "100%", maxWidth: 800, minHeight: 0, display: "flex", flexDirection: "column", gap: 12 }}>

        {/* Tabs */}
        <div style={{
          display: "flex", gap: 8, flexShrink: 0,
          background: "rgba(255,255,255,0.05)",
          borderRadius: 16, padding: 6,
          alignSelf: "center",
        }}>
          {TABS.map(tab => (
            <button
              key={tab.id}
              className="shop-tab-btn"
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: "10px 22px",
                borderRadius: 12,
                border: "none",
                background: activeTab === tab.id ? "rgba(255,255,255,0.14)" : "transparent",
                color: activeTab === tab.id ? "#fff" : "rgba(255,255,255,0.4)",
                fontWeight: 700, fontSize: 15,
                cursor: "pointer",
                transition: "all 0.15s",
                outline: activeTab === tab.id ? "1px solid rgba(255,255,255,0.15)" : "none",
                whiteSpace: "nowrap",
              }}
            >
              {tab.icon} <span className="shop-tab-text">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Scrollable content — y-offset removed from animation to prevent scrollbar flash */}
        <div className="shop-content" style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            style={{ display: "flex", flexDirection: "column", minHeight: "100%" }}
          >

            {/* ── Dice Tab ── */}
            {activeTab === "dice" && (
              <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center", alignContent: "center", flex: 1 }}>
                {diceForSale.map((cd, i) => {
                  const def   = getDieDef(cd.tier, cd.level);
                  const color = RARITY_COLOR[cd.rarity];
                  const price = DIE_PRICE[cd.rarity] ?? 300;
                  const isBought  = bought.has(cd.uid);
                  const canAfford = coins >= price && !isBought;

                  return (
                    <motion.div
                      key={cd.uid}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.06, type: "spring", stiffness: 280, damping: 22 }}
                      style={{
                        width: 170, borderRadius: 16,
                        background: isBought ? "rgba(34,197,94,0.06)" : "rgba(255,255,255,0.04)",
                        border: `2px solid ${isBought ? "#22c55e55" : canAfford ? `${color}55` : "rgba(255,255,255,0.07)"}`,
                        overflow: "hidden",
                        opacity: isBought ? 0.6 : 1,
                      }}
                    >
                      <div style={{
                        background: `${color}18`, borderBottom: `1px solid ${color}33`,
                        padding: "6px 12px", display: "flex", alignItems: "center", gap: 6,
                      }}>
                        <div style={{ width: 7, height: 7, borderRadius: "50%", background: color,
                          boxShadow: `0 0 6px ${color}`, flexShrink: 0 }} />
                        <span style={{ fontSize: 10, fontWeight: 700, color, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                          {RARITY_LABEL[cd.rarity]}
                        </span>
                      </div>
                      <div style={{ padding: "14px 0 8px", display: "flex", justifyContent: "center" }}>
                        <div style={{
                          width: 60, height: 60, borderRadius: 13,
                          background: TIER_BG[cd.tier] ?? TIER_BG.standard,
                          border: `2.5px solid ${color}`,
                          display: "flex", alignItems: "center", justifyContent: "center",
                          position: "relative",
                          boxShadow: `0 4px 12px rgba(0,0,0,0.4), inset 0 1px 2px rgba(255,255,255,0.7)`,
                        }}>
                          <DiceFaceDisplay face={1} size={44} />
                          {TIER_ICON[cd.tier] && (
                            <span style={{ position: "absolute", bottom: -4, right: -4, fontSize: 14 }}>
                              {TIER_ICON[cd.tier]}
                            </span>
                          )}
                          {cd.level > 1 && (
                            <span style={{
                              position: "absolute", top: -7, left: -7,
                              background: color, color: "#000",
                              fontSize: 8, fontWeight: 900, padding: "2px 4px", borderRadius: 5,
                            }}>
                              L{cd.level}
                            </span>
                          )}
                        </div>
                      </div>
                      <div style={{ padding: "0 12px 12px" }}>
                        <div style={{ fontSize: 13, fontWeight: 800, color: "#fff", marginBottom: 2 }}>{def.name}</div>
                        <div style={{ fontSize: 10, color, fontWeight: 600, marginBottom: 8 }}>{def.tagline}</div>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                          <span style={{ fontSize: 14, fontWeight: 700, color: "#f59e0b" }}>🪙 {price}</span>
                          <button
                            onClick={() => handleBuyDie(cd)}
                            disabled={!canAfford}
                            style={{
                              padding: "5px 12px",
                              background: isBought ? "#22c55e33" : canAfford ? color : "rgba(255,255,255,0.07)",
                              color: isBought ? "#22c55e" : canAfford ? "#fff" : "rgba(255,255,255,0.25)",
                              border: "none", borderRadius: 8,
                              fontWeight: 700, fontSize: 11,
                              cursor: canAfford ? "pointer" : "not-allowed",
                              transition: "all 0.15s",
                            }}
                          >
                            {isBought ? "✓ Bought" : canAfford ? "Buy" : coins < price ? "Can't afford" : "Sold"}
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}

            {/* ── Power-Ups Tab ── */}
            {activeTab === "powerups" && (
              <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap: 12 }}>
                <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center" }}>
                  {powerUpsForSale.map((id, i) => {
                    const def        = POWER_UP_DEFS.find(p => p.id === id)!;
                    const price      = POWERUP_PRICE[id];
                    const key        = `pu-${id}`;
                    const isBought   = bought.has(key);
                    const canAfford  = coins >= price && !isBought;
                    const rarityColor = RARITY_COLOR[def.rarity as Rarity];

                    return (
                      <motion.div
                        key={id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.07, type: "spring", stiffness: 280, damping: 22 }}
                        style={{
                          width: 210, borderRadius: 16,
                          background: isBought ? "rgba(34,197,94,0.06)" : "rgba(255,255,255,0.04)",
                          border: `2px solid ${isBought ? "#22c55e55" : canAfford ? `${rarityColor}66` : "rgba(255,255,255,0.07)"}`,
                          overflow: "hidden",
                          opacity: isBought ? 0.6 : 1,
                        }}
                      >
                        <div style={{
                          background: `${rarityColor}18`, borderBottom: `1px solid ${rarityColor}33`,
                          padding: "6px 14px", display: "flex", alignItems: "center", gap: 6,
                        }}>
                          <div style={{ width: 7, height: 7, borderRadius: "50%", background: rarityColor,
                            boxShadow: `0 0 6px ${rarityColor}`, flexShrink: 0 }} />
                          <span style={{ fontSize: 10, fontWeight: 700, color: rarityColor,
                            textTransform: "uppercase", letterSpacing: "0.08em" }}>
                            {RARITY_LABEL[def.rarity as Rarity]}
                          </span>
                          <span style={{ marginLeft: "auto", fontSize: 10, color: def.color, fontWeight: 700 }}>
                            {def.icon} {def.type === "passive" ? "Passive" : "Active"}
                          </span>
                        </div>
                        <div style={{ padding: "12px 14px" }}>
                          <div style={{ fontSize: 14, fontWeight: 800, color: "#fff", marginBottom: 3 }}>{def.name}</div>
                          <div style={{ fontSize: 10, color: def.color, fontWeight: 600, marginBottom: 6 }}>{def.tagline}</div>
                          <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", lineHeight: 1.5, marginBottom: 10 }}>
                            {def.description}
                          </div>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                            <span style={{ fontSize: 14, fontWeight: 700, color: "#f59e0b" }}>🪙 {price}</span>
                            <button
                              onClick={() => handleBuyPowerUp(id)}
                              disabled={!canAfford}
                              style={{
                                padding: "5px 12px",
                                background: isBought ? "#22c55e33" : canAfford ? rarityColor : "rgba(255,255,255,0.07)",
                                color: isBought ? "#22c55e" : canAfford ? "#fff" : "rgba(255,255,255,0.25)",
                                border: "none", borderRadius: 8,
                                fontWeight: 700, fontSize: 11,
                                cursor: canAfford ? "pointer" : "not-allowed",
                                transition: "all 0.15s",
                              }}
                            >
                              {isBought ? "✓ Equipped" : canAfford ? "Equip" : "Can't afford"}
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
                <p style={{ fontSize: 10, color: "rgba(255,255,255,0.2)", textAlign: "center", margin: 0 }}>
                  Buying a power-up replaces your current one.
                </p>
              </div>
            )}

            {/* ── Forge Tab ── */}
            {activeTab === "forge" && (
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center", alignContent: "center", flex: 1 }}>
                {(Object.keys(SCORE_UPGRADE_TIERS) as Array<keyof ScoringUpgrades>).map((key, i) => {
                  const tierDef = SCORE_UPGRADE_TIERS[key];
                  const currentVal = scoringUpgrades[key] ?? tierDef.base;
                  const currentTierIdx = tierDef.tiers.findIndex(t => t.value === currentVal);
                  const nextTier = currentTierIdx === -1
                    ? tierDef.tiers[0]
                    : tierDef.tiers[currentTierIdx + 1] ?? null;
                  const isMaxed = nextTier === null;
                  const canAfford = !isMaxed && coins >= nextTier!.cost;

                  const isMultiplierKey = (["threeOfAKind", "fourOfAKind", "fiveOfAKind", "sixOfAKind"] as string[]).includes(key);
                  const currentDisplay = isMultiplierKey ? `×${currentVal}` : `${currentVal.toLocaleString()} pts`;

                  return (
                    <motion.div
                      key={key}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.06, type: "spring", stiffness: 280, damping: 22 }}
                      style={{
                        width: 185, borderRadius: 16,
                        background: "rgba(255,255,255,0.04)",
                        border: `2px solid ${isMaxed ? "rgba(253,224,71,0.4)" : canAfford ? "rgba(253,224,71,0.22)" : "rgba(255,255,255,0.07)"}`,
                        padding: "14px 16px",
                      }}
                    >
                      <div style={{ fontSize: 13, fontWeight: 800, color: "#fff", marginBottom: 2 }}>
                        {tierDef.label}
                      </div>
                      <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", marginBottom: 8 }}>{tierDef.desc}</div>
                      <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", marginBottom: 10 }}>
                        {isMaxed
                          ? `★ Maxed — ${currentDisplay}`
                          : `${currentDisplay} → ${nextTier!.display}`}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: isMaxed ? "rgba(253,224,71,0.5)" : "#f59e0b" }}>
                          {isMaxed ? "★ MAX" : `🪙 ${nextTier!.cost}`}
                        </span>
                        {!isMaxed && (
                          <button
                            onClick={() => onUpgradeScore(key, nextTier!.value, nextTier!.cost)}
                            disabled={!canAfford}
                            style={{
                              padding: "5px 12px",
                              background: canAfford ? "#fde047" : "rgba(255,255,255,0.07)",
                              color: canAfford ? "#000" : "rgba(255,255,255,0.25)",
                              border: "none", borderRadius: 8,
                              fontWeight: 700, fontSize: 11,
                              cursor: canAfford ? "pointer" : "not-allowed",
                              transition: "all 0.15s",
                            }}
                          >
                            {canAfford ? "Forge" : "Can't afford"}
                          </button>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}

            {/* ── Healing Tab ── */}
            {activeTab === "healing" && (
              <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap: 16 }}>
                {/* HP bar */}
                <div style={{ maxWidth: 400, margin: "0 auto", width: "100%" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: 11, color: "rgba(255,255,255,0.4)" }}>Current HP</span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: playerHp > playerMaxHp * 0.5 ? "#4ade80" : playerHp > playerMaxHp * 0.25 ? "#fbbf24" : "#f87171" }}>
                      {playerHp.toLocaleString()} / {playerMaxHp.toLocaleString()}
                    </span>
                  </div>
                  <div style={{ height: 8, borderRadius: 4, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
                    <div style={{
                      height: "100%", borderRadius: 4,
                      width: `${(playerHp / playerMaxHp) * 100}%`,
                      background: playerHp > playerMaxHp * 0.5 ? "#4ade80" : playerHp > playerMaxHp * 0.25 ? "#fbbf24" : "#f87171",
                      transition: "width 0.3s ease",
                    }} />
                  </div>
                </div>
                <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center" }}>
                  {HEAL_OPTIONS.map((opt, i) => {
                    const isAtMax = playerHp >= playerMaxHp;
                    const healAmount = Math.min(opt.amount, playerMaxHp - playerHp);
                    const canAfford = coins >= opt.cost && !isAtMax;
                    return (
                      <motion.div
                        key={opt.label}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.06, type: "spring", stiffness: 280, damping: 22 }}
                        style={{
                          width: 170, borderRadius: 16,
                          background: "rgba(255,255,255,0.04)",
                          border: `2px solid ${canAfford ? "rgba(74,222,128,0.35)" : "rgba(255,255,255,0.07)"}`,
                          padding: "14px 16px",
                        }}
                      >
                        <div style={{ fontSize: 28, marginBottom: 6, textAlign: "center" }}>{opt.icon}</div>
                        <div style={{ fontSize: 13, fontWeight: 800, color: "#fff", marginBottom: 2 }}>{opt.label}</div>
                        <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", marginBottom: 8 }}>
                          {opt.amount === Infinity ? "Restores all HP" : `Restores ${opt.amount.toLocaleString()} HP`}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                          <span style={{ fontSize: 14, fontWeight: 700, color: isAtMax ? "rgba(255,255,255,0.2)" : "#f59e0b" }}>
                            {isAtMax ? "Full" : `🪙 ${opt.cost}`}
                          </span>
                          <button
                            onClick={() => { if (canAfford) onHeal(healAmount, opt.cost); }}
                            disabled={!canAfford}
                            style={{
                              padding: "5px 12px",
                              background: canAfford ? "#4ade80" : "rgba(255,255,255,0.07)",
                              color: canAfford ? "#000" : "rgba(255,255,255,0.25)",
                              border: "none", borderRadius: 8,
                              fontWeight: 700, fontSize: 11,
                              cursor: canAfford ? "pointer" : "not-allowed",
                              transition: "all 0.15s",
                            }}
                          >
                            {isAtMax ? "Max HP" : coins < opt.cost ? "Can't afford" : "Heal"}
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            )}

          </motion.div>
        </AnimatePresence>
        </div>
      </div>

      {/* Leave button */}
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        onClick={onLeave}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        style={{
          flexShrink: 0,
          padding: "10px 36px",
          background: "rgba(255,255,255,0.08)",
          color: "rgba(255,255,255,0.7)",
          fontWeight: 700, fontSize: 14,
          border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12,
          cursor: "pointer",
        }}
      >
        Leave Shop →
      </motion.button>
    </motion.div>
  );
}
