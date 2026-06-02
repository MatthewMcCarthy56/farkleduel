"use client";

import dynamic from "next/dynamic";
import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { nanoid } from "nanoid";
import { useCampaign } from "@/lib/campaign/useCampaign";
import { generateDraft } from "@/lib/dice/draft";
import type { AIConfig } from "@/components/game/GameBoard";
import type { CollectedDie } from "@/types/dice";
import type { MapNode } from "@/types/campaign";
import { DIFFICULTY_COLOR } from "@/types/campaign";
import type { PowerUpId, ScoringUpgrades } from "@/types/game";
import { POWER_UP_DEFS, getPowerUpDef } from "@/types/powerups";
import type { Difficulty } from "@/types/campaign";
import { soundEngine } from "@/lib/sound";
import { musicEngine } from "@/lib/music";
import ReferenceGuide from "@/components/ReferenceGuide";
import InventoryModal from "@/components/InventoryModal";
import { MODIFIER_POOL, getModifierDef } from "@/types/runModifiers";
import ModifierPicker from "@/components/modifiers/ModifierPicker";

const AI_SCORING_UPGRADES: Record<Difficulty, ScoringUpgrades> = {
  easy:    {},
  medium:  { single1: 125, single5: 65 },
  hard:    { single1: 150, single5: 75, threeOfAKind: 1.5 },
  extreme: { single1: 200, single5: 100, threeOfAKind: 2, fourOfAKind: 3, fiveOfAKind: 6, sixOfAKind: 12, straight: 2000, threePairs: 2000 },
};

const AI_LOADOUT_POOLS: Record<Difficulty, CollectedDie[][]> = {
  easy: [
    [
      { uid: "ai-l1", tier: "lucky",    level: 1, rarity: "uncommon" },
      { uid: "ai-l2", tier: "lucky",    level: 1, rarity: "uncommon" },
      { uid: "ai-s1", tier: "standard", level: 1, rarity: "common" },
      { uid: "ai-s2", tier: "standard", level: 1, rarity: "common" },
      { uid: "ai-s3", tier: "standard", level: 1, rarity: "common" },
      { uid: "ai-s4", tier: "standard", level: 1, rarity: "common" },
    ],
    [
      { uid: "ai-o1", tier: "odd_bias", level: 1, rarity: "uncommon" },
      { uid: "ai-o2", tier: "odd_bias", level: 1, rarity: "uncommon" },
      { uid: "ai-s1", tier: "standard", level: 1, rarity: "common" },
      { uid: "ai-s2", tier: "standard", level: 1, rarity: "common" },
      { uid: "ai-s3", tier: "standard", level: 1, rarity: "common" },
      { uid: "ai-s4", tier: "standard", level: 1, rarity: "common" },
    ],
    [
      { uid: "ai-w1", tier: "weighted", level: 1, rarity: "rare" },
      { uid: "ai-s1", tier: "standard", level: 1, rarity: "common" },
      { uid: "ai-s2", tier: "standard", level: 1, rarity: "common" },
      { uid: "ai-s3", tier: "standard", level: 1, rarity: "common" },
      { uid: "ai-s4", tier: "standard", level: 1, rarity: "common" },
      { uid: "ai-s5", tier: "standard", level: 1, rarity: "common" },
    ],
  ],
  medium: [
    [
      { uid: "ai-l1", tier: "lucky",     level: 2, rarity: "rare" },
      { uid: "ai-l2", tier: "lucky",     level: 2, rarity: "rare" },
      { uid: "ai-p1", tier: "precision", level: 1, rarity: "rare" },
      { uid: "ai-p2", tier: "precision", level: 1, rarity: "rare" },
      { uid: "ai-s1", tier: "standard",  level: 1, rarity: "common" },
      { uid: "ai-s2", tier: "standard",  level: 1, rarity: "common" },
    ],
    [
      { uid: "ai-l1", tier: "lucky",   level: 1, rarity: "uncommon" },
      { uid: "ai-l2", tier: "lucky",   level: 1, rarity: "uncommon" },
      { uid: "ai-l3", tier: "lucky",   level: 1, rarity: "uncommon" },
      { uid: "ai-n1", tier: "sniper",  level: 1, rarity: "rare" },
      { uid: "ai-n2", tier: "sniper",  level: 1, rarity: "rare" },
      { uid: "ai-s1", tier: "standard",level: 1, rarity: "common" },
    ],
    [
      { uid: "ai-w1", tier: "weighted",     level: 1, rarity: "rare" },
      { uid: "ai-w2", tier: "weighted",     level: 1, rarity: "rare" },
      { uid: "ai-e1", tier: "even_bias",    level: 1, rarity: "uncommon" },
      { uid: "ai-e2", tier: "even_bias",    level: 1, rarity: "uncommon" },
      { uid: "ai-s1", tier: "standard",     level: 1, rarity: "common" },
      { uid: "ai-s2", tier: "standard",     level: 1, rarity: "common" },
    ],
  ],
  hard: [
    [
      { uid: "ai-w1", tier: "weighted",  level: 2, rarity: "epic" },
      { uid: "ai-w2", tier: "weighted",  level: 2, rarity: "epic" },
      { uid: "ai-n1", tier: "sniper",    level: 2, rarity: "epic" },
      { uid: "ai-n2", tier: "sniper",    level: 2, rarity: "epic" },
      { uid: "ai-a1", tier: "amplifier", level: 1, rarity: "epic" },
      { uid: "ai-l1", tier: "lucky",     level: 2, rarity: "rare" },
    ],
    [
      { uid: "ai-l1", tier: "lucky",     level: 2, rarity: "rare" },
      { uid: "ai-l2", tier: "lucky",     level: 2, rarity: "rare" },
      { uid: "ai-l3", tier: "lucky",     level: 2, rarity: "rare" },
      { uid: "ai-p1", tier: "precision", level: 2, rarity: "epic" },
      { uid: "ai-p2", tier: "precision", level: 2, rarity: "epic" },
      { uid: "ai-x1", tier: "exploding", level: 1, rarity: "rare" },
    ],
    [
      { uid: "ai-x1", tier: "exploding", level: 2, rarity: "epic" },
      { uid: "ai-x2", tier: "exploding", level: 2, rarity: "epic" },
      { uid: "ai-w1", tier: "weighted",  level: 1, rarity: "rare" },
      { uid: "ai-w2", tier: "weighted",  level: 1, rarity: "rare" },
      { uid: "ai-o1", tier: "odd_bias",  level: 2, rarity: "rare" },
      { uid: "ai-o2", tier: "odd_bias",  level: 2, rarity: "rare" },
    ],
  ],
  extreme: [
    [
      { uid: "ai-w1", tier: "weighted",  level: 3, rarity: "legendary" },
      { uid: "ai-w2", tier: "weighted",  level: 3, rarity: "legendary" },
      { uid: "ai-x1", tier: "exploding", level: 2, rarity: "epic" },
      { uid: "ai-x2", tier: "exploding", level: 2, rarity: "epic" },
      { uid: "ai-a1", tier: "amplifier", level: 2, rarity: "legendary" },
      { uid: "ai-l1", tier: "lucky",     level: 3, rarity: "epic" },
    ],
    [
      { uid: "ai-n1", tier: "sniper",    level: 3, rarity: "legendary" },
      { uid: "ai-n2", tier: "sniper",    level: 3, rarity: "legendary" },
      { uid: "ai-n3", tier: "sniper",    level: 3, rarity: "legendary" },
      { uid: "ai-p1", tier: "precision", level: 3, rarity: "legendary" },
      { uid: "ai-p2", tier: "precision", level: 3, rarity: "legendary" },
      { uid: "ai-p3", tier: "precision", level: 3, rarity: "legendary" },
    ],
    [
      { uid: "ai-a1", tier: "amplifier", level: 2, rarity: "legendary" },
      { uid: "ai-a2", tier: "amplifier", level: 2, rarity: "legendary" },
      { uid: "ai-x1", tier: "exploding", level: 3, rarity: "legendary" },
      { uid: "ai-x2", tier: "exploding", level: 3, rarity: "legendary" },
      { uid: "ai-d1", tier: "wild",      level: 1, rarity: "epic" },
      { uid: "ai-w1", tier: "weighted",  level: 3, rarity: "legendary" },
    ],
  ],
};

function pickAILoadout(difficulty: Difficulty): CollectedDie[] {
  const pool = AI_LOADOUT_POOLS[difficulty];
  return pool[Math.floor(Math.random() * pool.length)];
}

const GameBoard       = dynamic(() => import("@/components/game/GameBoard"),                  { ssr: false });
const CampaignMap     = dynamic(() => import("@/components/map/CampaignMap"),                 { ssr: false });
const DiceDraft       = dynamic(() => import("@/components/draft/DiceDraft"),                 { ssr: false });
const DiceLoadout     = dynamic(() => import("@/components/loadout/DiceLoadout"),             { ssr: false });
const PowerUpPicker   = dynamic(() => import("@/components/powerups/PowerUpPicker"),          { ssr: false });
const PowerUpLoadout  = dynamic(() => import("@/components/powerups/PowerUpLoadout"),         { ssr: false });
const ShopView        = dynamic(() => import("@/components/shop/ShopView"),                   { ssr: false });
const UpgradeView     = dynamic(() => import("@/components/upgrade/UpgradeView"),             { ssr: false });

// ─── State machine ────────────────────────────────────────────────────────────

type View =
  | { kind: "map" }
  | { kind: "powerup_pick"; node: MapNode }
  | { kind: "loadout"; node: MapNode; selectedPowerUps: PowerUpId[] }
  | { kind: "game";    node: MapNode; loadout: CollectedDie[]; selectedPowerUps: PowerUpId[] }
  | { kind: "draft";   node: MapNode; options: CollectedDie[] }
  | { kind: "shop";    node: MapNode }
  | { kind: "upgrade"; node: MapNode };

export default function CampaignClient() {
  const {
    state: campaign,
    collection,
    loadout,
    powerUpCollection,
    coins,
    scoringUpgrades,
    playerHp,
    playerMaxHp,
    runModifierId,
    completeNode,
    addToCollection,
    setLoadout,
    setPowerUpCollection,
    addPowerUp,
    earnCoins,
    spendCoins,
    setPlayerHp,
    upgradeDie,
    upgradeScore,
    setRunModifier,
    resetCampaign,
    hydrated,
  } = useCampaign();

  // Run-start setup state
  const [pendingPassive, setPendingPassive] = useState<PowerUpId | null>(null);
  const [modifierOptions] = useState(() =>
    [...MODIFIER_POOL].sort(() => Math.random() - 0.5).slice(0, 3)
  );
  const [passiveOptions] = useState<PowerUpId[]>(() =>
    POWER_UP_DEFS.filter(p => p.type === "passive" && (p.rarity === "common" || p.rarity === "uncommon"))
      .map(p => p.id).sort(() => Math.random() - 0.5).slice(0, 3)
  );
  const [activeOptions] = useState<PowerUpId[]>(() =>
    POWER_UP_DEFS.filter(p => p.type === "active" && (p.rarity === "common" || p.rarity === "uncommon"))
      .map(p => p.id).sort(() => Math.random() - 0.5).slice(0, 3)
  );
  const [view, setView] = useState<View>({ kind: "map" });
  const [lastResult, setLastResult] = useState<{ won: boolean; node: MapNode } | null>(null);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    if (!lastResult) return;
    const t = setTimeout(() => setLastResult(null), 3500);
    return () => clearTimeout(t);
  }, [lastResult]);

  useEffect(() => {
    const track =
      view.kind === "game"    ? "battle" :
      view.kind === "shop"    ? "shop"   :
      view.kind === "upgrade" ? "forge"  : "map";
    musicEngine.play(track);
  }, [view.kind]);

  function resolveNode(nodeId: string): MapNode | undefined {
    return campaign.map.find(n => n.id === nodeId);
  }

  function handleModifierPick(modifierId: string) {
    setRunModifier(modifierId);
    const mod = getModifierDef(modifierId);
    if (mod.startingDieTier) {
      addToCollection({
        uid: nanoid(),
        tier: mod.startingDieTier as import("@/types/game").DiceTier,
        level: 2,
        rarity: (mod.startingDieRarity ?? "rare") as import("@/types/game").Rarity,
      });
    }
  }

  function proceedToBattle(node: MapNode, selectedPowerUps: PowerUpId[]) {
    if (collection.length > 6) {
      setView({ kind: "loadout", node, selectedPowerUps });
    } else {
      setView({ kind: "game", node, loadout, selectedPowerUps });
    }
  }

  function handleSelectNode(nodeId: string) {
    const node = resolveNode(nodeId);
    if (!node) return;
    setLastResult(null);

    if (node.kind === "shop") {
      setView({ kind: "shop", node });
      return;
    }
    if (node.kind === "upgrade") {
      setView({ kind: "upgrade", node });
      return;
    }

    // Battle — check if there are choices to make in the power-up loadout
    const passiveCount = powerUpCollection.filter(id => getPowerUpDef(id).type === "passive").length;
    const activeCount  = powerUpCollection.filter(id => getPowerUpDef(id).type === "active").length;
    const needsLoadout = passiveCount > 1 || activeCount > 1;

    if (needsLoadout) {
      setView({ kind: "powerup_pick", node });
    } else {
      proceedToBattle(node, [...powerUpCollection]);
    }
  }

  function handlePowerUpLoadoutConfirm(selected: PowerUpId[]) {
    const node = (view as { node: MapNode }).node;
    proceedToBattle(node, selected);
  }

  function handleLoadoutConfirm(selected: CollectedDie[]) {
    const v = view as { node: MapNode; selectedPowerUps: PowerUpId[] };
    setLoadout(selected.map(d => d.uid));
    setView({ kind: "game", node: v.node, loadout: selected, selectedPowerUps: v.selectedPowerUps });
  }

  function handleGameEnd(won: boolean, remainingHp: number) {
    const node = (view as { node: MapNode }).node;
    setLastResult({ won, node });

    if (won) {
      setPlayerHp(remainingHp);
      completeNode(node.id);
      const coinReward = Math.round(node.reward * (activeModifier?.coinMultiplier ?? 1));
      earnCoins(coinReward);
      const options = generateDraft(node.difficulty);
      setView({ kind: "draft", node, options });
    } else {
      setPlayerHp(effectivePlayerMaxHp);
      setTimeout(() => setView({ kind: "map" }), 100);
    }
  }

  function handleDraftPick(die: CollectedDie) {
    addToCollection(die);
    setView({ kind: "map" });
  }

  function handleShopLeave() {
    const node = (view as { node: MapNode }).node;
    completeNode(node.id);
    setView({ kind: "map" });
  }

  function handleUpgradeLeave() {
    const node = (view as { node: MapNode }).node;
    completeNode(node.id);
    setView({ kind: "map" });
  }

  if (!hydrated) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center",
        minHeight: "100vh", color: "rgba(255,255,255,0.3)", fontSize: 14 }}>
        Loading…
      </div>
    );
  }

  const currentNode = view.kind !== "map" ? (view as { node: MapNode }).node : null;
  const aiConfig: AIConfig | undefined = (currentNode && currentNode.kind === "battle")
    ? { playerId: "p2", name: currentNode.aiName, difficulty: currentNode.difficulty }
    : undefined;

  function pickAIPowerUp(difficulty: MapNode["difficulty"]): PowerUpId {
    const pools: Record<MapNode["difficulty"], PowerUpId[]> = {
      easy:    ["insurance", "second_chance", "resilience", "loaded_roll", "barrier"],
      medium:  ["insurance", "hot_streak", "second_chance", "resilience", "barrier", "jackpot", "momentum"],
      hard:    ["hot_streak", "sabotage", "second_chance", "barrier", "chain_lightning", "momentum", "exploit", "hex"],
      extreme: ["hot_streak", "sabotage", "chain_lightning", "exploit", "gambler", "overdrive", "freeze", "hex"],
    };
    const pool = pools[difficulty];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // Active run modifier (null if none chosen yet)
  const activeModifier = hydrated && runModifierId ? getModifierDef(runModifierId) : null;
  const effectivePlayerMaxHp = Math.round(playerMaxHp * (activeModifier?.maxHpMultiplier ?? 1));
  const effectivePlayerHp = Math.min(playerHp, effectivePlayerMaxHp);

  // Run-start phases: modifier → passive → active → starting_draft → map
  const needsRunSetup = hydrated && powerUpCollection.length === 0;
  const runSetupPhase = needsRunSetup
    ? (runModifierId === null ? "modifier"
      : pendingPassive === null ? "passive"
      : "active")
    : null;

  return (
    <div style={{ minHeight: "100vh", width: "100%" }}>

      {/* ── Run-start screens ── */}
      {runSetupPhase === "modifier" && (
        <ModifierPicker options={modifierOptions} onPick={handleModifierPick} />
      )}
      {runSetupPhase === "passive" && (
        <PowerUpPicker
          options={passiveOptions}
          onPick={id => setPendingPassive(id)}
          title="Choose Your Passive Power-Up"
          subtitle="Always active — no button required. Yours for the whole run."
          confirmText="Next: Choose Active →"
        />
      )}
      {runSetupPhase === "active" && (
        <PowerUpPicker
          options={activeOptions}
          onPick={id => setPowerUpCollection([pendingPassive!, id])}
          title="Choose Your Active Power-Up"
          subtitle="Activate it at the right moment during battle."
          confirmText="Begin Campaign →"
        />
      )}
      <AnimatePresence mode="wait">

        {/* ── Map ── */}
        {view.kind === "map" && (
          <motion.div key="map"
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.22 }}
          >
            <AnimatePresence>
              {lastResult && (
                <motion.div
                  initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -14 }}
                  style={{
                    position: "fixed", top: 16, left: "50%", transform: "translateX(-50%)",
                    zIndex: 100, padding: "10px 22px", borderRadius: 12,
                    background: lastResult.won ? "rgba(5,150,105,0.92)" : "rgba(220,38,38,0.92)",
                    color: "#fff", fontWeight: 700, fontSize: 13,
                    boxShadow: "0 4px 20px rgba(0,0,0,0.5)",
                    backdropFilter: "blur(8px)", whiteSpace: "nowrap",
                  }}
                >
                  {lastResult.won
                    ? `✅ ${lastResult.node.name} conquered! +${lastResult.node.reward} 🪙`
                    : `💀 Defeated by ${lastResult.node.aiName}`}
                </motion.div>
              )}
            </AnimatePresence>

            <CampaignMap
              campaign={campaign}
              coins={coins}
              collection={collection}
              loadout={loadout}
              powerUpCollection={powerUpCollection}
              scoringUpgrades={scoringUpgrades}
              playerHp={playerHp}
              playerMaxHp={playerMaxHp}
              onSelectNode={handleSelectNode}
              onReset={() => { resetCampaign(); setPendingPassive(null); }}
            />
          </motion.div>
        )}

        {/* ── Pre-battle power-up loadout ── */}
        {view.kind === "powerup_pick" && (
          <motion.div key="powerup_pick"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
          >
            <PowerUpLoadout
              powerUpCollection={powerUpCollection}
              onConfirm={handlePowerUpLoadoutConfirm}
            />
          </motion.div>
        )}

        {/* ── Dice loadout ── */}
        {view.kind === "loadout" && (
          <motion.div key="loadout"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
          >
            <DiceLoadout
              collection={collection}
              currentLoadout={loadout}
              onConfirm={handleLoadoutConfirm}
            />
          </motion.div>
        )}

        {/* ── Game (battle) ── */}
        {view.kind === "game" && currentNode && currentNode.kind === "battle" && (
          <motion.div key={`game-${currentNode.id}`}
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10,
              padding: "12px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)",
              maxWidth: 600, margin: "0 auto" }}>
              <button onClick={() => setView({ kind: "map" })}
                style={{ background: "none", border: "none",
                  color: "rgba(255,255,255,0.4)", cursor: "pointer",
                  fontSize: 13, padding: "4px 8px", borderRadius: 8 }}>
                ← Map
              </button>
              <span style={{ fontSize: 18 }}>{currentNode.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>
                  {currentNode.name}
                </div>
                <div style={{ fontSize: 11, color: DIFFICULTY_COLOR[currentNode.difficulty] }}>
                  vs {currentNode.aiName} · ❤️ {currentNode.hp} HP
                </div>
              </div>
              <ReferenceGuide />
              <InventoryModal
                collection={collection}
                loadout={(view as { loadout?: CollectedDie[] }).loadout ?? loadout}
                playerPowerUp={powerUpCollection.find(id => getPowerUpDef(id).type === "passive")}
                coins={coins}
                scoringUpgrades={scoringUpgrades}
                playerHp={playerHp}
                playerMaxHp={playerMaxHp}
              />
              <motion.button
                onClick={() => { const on = soundEngine.toggleMute(); musicEngine.setMuted(!on); setIsMuted(!on); }}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                title={isMuted ? "Unmute" : "Mute"}
                style={{
                  background: "rgba(255,255,255,0.07)",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: 8,
                  color: isMuted ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.7)",
                  fontSize: 16, width: 32, height: 32,
                  cursor: "pointer", display: "flex",
                  alignItems: "center", justifyContent: "center", flexShrink: 0,
                }}
              >
                {isMuted ? "🔇" : "🔊"}
              </motion.button>
            </div>

            <GameBoard
              aiConfig={aiConfig}
              loadout={(view as { loadout: CollectedDie[] }).loadout}
              aiLoadout={pickAILoadout(currentNode.difficulty)}
              playerHp={playerHp}
              playerMaxHp={playerMaxHp}
              enemyHp={currentNode.hp}
              playerPowerUps={(view as { selectedPowerUps: PowerUpId[] }).selectedPowerUps}
              aiPowerUp={pickAIPowerUp(currentNode.difficulty)}
              roundLabel={`${currentNode.name} · vs ${currentNode.aiName}`}
              scoringUpgrades={scoringUpgrades}
              aiScoringUpgrades={currentNode ? AI_SCORING_UPGRADES[currentNode.difficulty] : undefined}
              onGameEnd={handleGameEnd}
            />
          </motion.div>
        )}

        {/* ── Draft ── */}
        {view.kind === "draft" && currentNode && (
          <motion.div key="draft"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
          >
            <DiceDraft
              options={(view as { options: CollectedDie[] }).options}
              nodeName={currentNode.name}
              onPick={handleDraftPick}
            />
          </motion.div>
        )}

        {/* ── Shop ── */}
        {view.kind === "shop" && (
          <motion.div key={`shop-${(view as { node: MapNode }).node.id}`}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
          >
            <ShopView
              coins={coins}
              powerUpCollection={powerUpCollection}
              scoringUpgrades={scoringUpgrades}
              playerHp={playerHp}
              playerMaxHp={playerMaxHp}
              onBuyDie={(die, price) => { spendCoins(price); addToCollection(die); }}
              onBuyPowerUp={(id, price) => { spendCoins(price); addPowerUp(id); }}
              onUpgradeScore={(key, newValue, cost) => { spendCoins(cost); upgradeScore(key, newValue); }}
              onHeal={(amount, cost) => { spendCoins(cost); setPlayerHp(playerHp + amount); }}
              onLeave={handleShopLeave}
            />
          </motion.div>
        )}

        {/* ── Upgrade (Forge) ── */}
        {view.kind === "upgrade" && (
          <motion.div key={`upgrade-${(view as { node: MapNode }).node.id}`}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
          >
            <UpgradeView
              collection={collection}
              onUpgrade={upgradeDie}
              onLeave={handleUpgradeLeave}
            />
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
