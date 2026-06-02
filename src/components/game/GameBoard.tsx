"use client";

import { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { GameState, PlayerState } from "@/types/game";
import type { Difficulty, ChallengeConstraint } from "@/types/campaign";
import type { CollectedDie } from "@/types/dice";
import type { PowerUpId } from "@/types/game";
import { applyUsePowerUp, applyLoadedRoll } from "@/lib/game-engine";
import { soundEngine } from "@/lib/sound";
import PowerUpButton from "@/components/powerups/PowerUpButton";
import { getDieDef } from "@/types/dice";
import { getPowerUpDef } from "@/types/powerups";
import {
  createGameState,
  applyRoll,
  applySelect,
  applyBank,
  applySetWildFace,
  getPlayer,
  getRolledDice,
  canDieScore,
} from "@/lib/game-engine";
import type { DiceFace } from "@/types/game";
import { makeAIDecision } from "@/lib/ai/strategy";
import Die from "@/components/dice/Die";
import ScoreBoard from "./ScoreBoard";
import ScoringHints from "./ScoringHints";
import ScoringReference from "./ScoringReference";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AIConfig {
  playerId: string;
  name: string;
  difficulty: Difficulty;
}

interface Props {
  aiConfig?: AIConfig;
  loadout?: CollectedDie[];
  aiLoadout?: CollectedDie[];
  playerHp?: number;
  playerMaxHp?: number;
  enemyHp?: number;
  playerPowerUps?: PowerUpId[];
  aiPowerUp?: PowerUpId;
  roundLabel?: string;
  scoringUpgrades?: import("@/types/game").ScoringUpgrades;
  aiScoringUpgrades?: import("@/types/game").ScoringUpgrades;
  onGameEnd?: (playerWon: boolean, remainingPlayerHp: number) => void;
  challenge?: ChallengeConstraint;
  bustDamage?: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const ROLL_STAGGER_MS = 45;
const ANIM_CLEAR_MS = 680;

const TIER_PRIORITY = ["exploding", "wild", "lucky", "weighted"] as const;

function dominantTier(dice: GameState["player1"]["dice"]): string | null {
  for (const t of TIER_PRIORITY) {
    if (dice.some(d => d.tier === t)) return t;
  }
  return null;
}

const AI_ROLL_DELAY  = 900;
const AI_THINK_DELAY = 700;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function clearAnimating(state: GameState): GameState {
  const clear = (p: PlayerState): PlayerState => ({
    ...p, dice: p.dice.map(d => ({ ...d, isAnimating: false })),
  });
  return { ...state, player1: clear(state.player1), player2: clear(state.player2) };
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function GameBoard({
  aiConfig,
  loadout,
  aiLoadout,
  playerHp = 10_000,
  playerMaxHp,
  enemyHp  = 10_000,
  playerPowerUps = [],
  aiPowerUp,
  roundLabel,
  scoringUpgrades = {},
  aiScoringUpgrades = {},
  onGameEnd,
  challenge,
  bustDamage = 0,
}: Props) {
  const humanId = aiConfig ? (aiConfig.playerId === "p2" ? "p1" : "p2") : "p1";
  const humanName = "You";
  const aiName = aiConfig?.name ?? "Player 2";

  const resolvedPlayerMaxHp = playerMaxHp ?? playerHp;
  const effectiveMaxDice = challenge?.maxDice ?? 6;
  const effectiveLoadout = loadout ? loadout.slice(0, effectiveMaxDice) : loadout;
  const minRollsBeforeBank = challenge?.minRollsBeforeBank ?? 0;

  const [game, setGame] = useState<GameState>(() =>
    createGameState(
      humanId, humanName,
      aiConfig?.playerId ?? "p2", aiName,
      resolvedPlayerMaxHp, enemyHp,
      effectiveLoadout, playerPowerUps, aiPowerUp, scoringUpgrades, aiScoringUpgrades,
      playerHp, aiLoadout,
      bustDamage > 0 ? { bustDamage } : undefined,
    )
  );
  const gameEndCalledRef = useRef(false);
  const [bustKey, setBustKey] = useState(0);
  const [humanRollCount, setHumanRollCount] = useState(0);
  const [lastHumanBanked, setLastHumanBanked] = useState(0);
  const [lastAiBanked, setLastAiBanked] = useState(0);
  const [hoveredInfo, setHoveredInfo] = useState<{ name: string; description: string; icon: string; color: string } | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [highlightScoringDice, setHighlightScoringDice] = useState(() => {
    try { return localStorage.getItem("farkle-highlight-scoring") !== "false"; }
    catch { return true; }
  });

  useEffect(() => {
    try { localStorage.setItem("farkle-highlight-scoring", String(highlightScoringDice)); }
    catch {}
  }, [highlightScoringDice]);
  const prevHumanScore = useRef<number | null>(null);
  const prevAiScore = useRef<number | null>(null);
  // Ref holds the pending AI timer so we can cancel it if the game state
  // changes before it fires (e.g. component unmounts).
  const aiTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function callOnGameEnd(won: boolean, hp: number) {
    if (gameEndCalledRef.current) return;
    gameEndCalledRef.current = true;
    onGameEnd?.(won, hp);
  }

  // ── AI turn driver ──────────────────────────────────────────────────────────
  // Runs whenever `game` changes. Cancels any pending timer first so we
  // never have two AI actions in flight simultaneously. Uses `game` from the
  // closure (always fresh) so we can compute the next state directly without
  // a setGame-updater-inside-setGame pattern.
  useEffect(() => {
    if (aiTimerRef.current) {
      clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }

    if (!aiConfig) return;
    if (game.status !== "in_progress") return;
    if (game.currentPlayerId !== aiConfig.playerId) return;

    const player = getPlayer(game, aiConfig.playerId);
    if (player.turnPhase !== "rolling" && player.turnPhase !== "selecting") return;

    if (player.turnPhase === "rolling") {
      aiTimerRef.current = setTimeout(() => {
        soundEngine.roll();
        const next = applyRoll(game, aiConfig.playerId);
        const afterRoll = getPlayer(next, aiConfig.playerId);
        if (afterRoll.turnPhase === "busted") {
          setBustKey(k => k + 1);
          setTimeout(() => soundEngine.bust(), 120);
        }
        setGame(next);
        setTimeout(() => setGame(g => clearAnimating(g)), ANIM_CLEAR_MS);
      }, AI_ROLL_DELAY + Math.random() * 300);
    } else {
      // "selecting" — decide which dice to keep and whether to bank
      const decision = makeAIDecision(game, aiConfig.playerId, aiConfig.difficulty);

      aiTimerRef.current = setTimeout(() => {
        // Select all scoring dice
        let next = game;
        for (const id of decision.scoringDieIds) {
          next = applySelect(next, aiConfig.playerId, id);
        }

        if (decision.shouldBank) {
          soundEngine.bank();
          next = applyBank(next, aiConfig.playerId);
          if (next.status === "completed") {
            const won = next.currentPlayerId === humanId;
            setTimeout(() => won ? soundEngine.lose() : soundEngine.win(), 400);
            setTimeout(() => callOnGameEnd(won, getPlayer(next, humanId).hp), 1800);
          }
        } else {
          // Continue rolling: applyRoll locks selected dice and rolls the rest.
          // This produces a new "selecting" state, which re-fires this effect.
          soundEngine.roll();
          next = applyRoll(next, aiConfig.playerId);
          const afterRoll = getPlayer(next, aiConfig.playerId);
          if (afterRoll.turnPhase === "busted") {
            setBustKey(k => k + 1);
            setTimeout(() => soundEngine.bust(), 120);
          }
          setTimeout(() => setGame(g => clearAnimating(g)), ANIM_CLEAR_MS);
        }

        setGame(next);
      }, AI_THINK_DELAY + Math.random() * 400);
    }

    return () => {
      if (aiTimerRef.current) clearTimeout(aiTimerRef.current);
    };
  // `game` as the sole dep means we always use fresh state and the effect
  // re-fires after every AI action, which drives the turn loop forward.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game]);

  // ── Derived state ────────────────────────────────────────────────────────────
  const isGameOver = game.status === "completed";
  const isAITurn = aiConfig ? game.currentPlayerId === aiConfig.playerId : false;
  const humanPlayer = getPlayer(game, humanId);
  const aiPlayer = aiConfig ? getPlayer(game, aiConfig.playerId) : null;

  // Reset roll count when human's turn starts fresh
  useEffect(() => {
    if (game.currentPlayerId === humanId && humanPlayer.turnPhase === "rolling") {
      setHumanRollCount(0);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.currentPlayerId, humanPlayer.turnPhase]);

  // Track last banked amount per player
  useEffect(() => {
    if (prevHumanScore.current !== null) {
      const diff = humanPlayer.totalScore - prevHumanScore.current;
      if (diff > 0) setLastHumanBanked(diff);
    }
    prevHumanScore.current = humanPlayer.totalScore;
  }, [humanPlayer.totalScore]);

  useEffect(() => {
    if (!aiPlayer) return;
    if (prevAiScore.current !== null) {
      const diff = aiPlayer.totalScore - prevAiScore.current;
      if (diff > 0) setLastAiBanked(diff);
    }
    prevAiScore.current = aiPlayer.totalScore;
  }, [aiPlayer?.totalScore]);
  const rolledDice = getRolledDice(humanPlayer);
  const selectedDice = humanPlayer.dice.filter(d => d.isSelected);
  const isBusting = !isAITurn && humanPlayer.turnPhase === "busted";

  const canRoll =
    !isAITurn && !isGameOver &&
    (humanPlayer.turnPhase === "rolling" ||
      (humanPlayer.turnPhase === "selecting" && selectedDice.length > 0));

  const canBank =
    !isAITurn && !isGameOver &&
    humanPlayer.turnPhase === "selecting" && selectedDice.length > 0 &&
    humanRollCount >= Math.max(1, minRollsBeforeBank);

  // ── Human actions ─────────────────────────────────────────────────────────
  function handleRoll() {
    soundEngine.roll();
    setHumanRollCount(prev => prev + 1);
    const tier = dominantTier(humanPlayer.dice);
    if (tier) setTimeout(() => soundEngine.tierEffect(tier), 80);

    const next = applyRoll(game, humanId);
    const afterRoll = getPlayer(next, humanId);
    if (afterRoll.turnPhase === "busted") {
      setBustKey(k => k + 1);
      setTimeout(() => soundEngine.bust(), 120);
    }
    setGame(next);
    setTimeout(() => setGame(prev => clearAnimating(prev)),
      ANIM_CLEAR_MS + 6 * ROLL_STAGGER_MS);
  }

  function handleSelect(dieId: string) {
    soundEngine.select();
    setGame(applySelect(game, humanId, dieId));
  }

  function handleUsePowerUp(id: PowerUpId) {
    setGame(applyUsePowerUp(game, humanId, id));
  }

  function handleLoadedRoll(dieId: string) {
    const next = applyLoadedRoll(game, humanId, dieId);
    setGame(next);
    setTimeout(() => setGame(g => clearAnimating(g)), ANIM_CLEAR_MS);
  }

  function handleSetWildFace(dieId: string, face: DiceFace) {
    setGame(applySetWildFace(game, humanId, dieId, face));
  }

  function handleBank() {
    soundEngine.bank();
    const next = applyBank(game, humanId);
    if (next.status === "completed") {
      const won = next.currentPlayerId === humanId;
      setTimeout(() => won ? soundEngine.win() : soundEngine.lose(), 400);
      setTimeout(() => callOnGameEnd(won, getPlayer(next, humanId).hp), 1800);
    }
    setGame(next);
  }

  // ─── Render ────────────────────────────────────────────────────────────────
  const winner = isGameOver ? getPlayer(game, game.currentPlayerId) : null;
  const loser = isGameOver
    ? getPlayer(game, game.player1.id === winner!.id ? game.player2.id : game.player1.id)
    : null;

  return (
    <div style={{ display: "flex", gap: 14, width: "100%", maxWidth: 1060, margin: "0 auto", padding: "20px 16px", alignItems: "center" }}>
      <ScoringReference upgrades={scoringUpgrades} label="Your Scoring" />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18, flex: 1, minWidth: 0 }}>

      {/* Header */}
      <div style={{ position: "relative", width: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: 28, fontWeight: 900, color: "#fff", margin: 0, letterSpacing: "-0.03em" }}>
            🎲 Farkle
          </h1>
          {roundLabel && (
            <p style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", margin: "2px 0 0" }}>{roundLabel}</p>
          )}
        </div>

        {/* Settings button */}
        <button
          onClick={() => setShowSettings(s => !s)}
          style={{
            position: "absolute", right: 0, top: "50%", transform: "translateY(-50%)",
            background: showSettings ? "rgba(255,255,255,0.1)" : "transparent",
            border: "1px solid rgba(255,255,255,0.15)",
            borderRadius: 8, color: "rgba(255,255,255,0.55)", cursor: "pointer",
            fontSize: 15, padding: "5px 8px", lineHeight: 1, transition: "background 0.15s",
          }}
          title="Settings"
        >
          ⚙️
        </button>

        {/* Settings dropdown */}
        <AnimatePresence>
          {showSettings && (
            <>
              <div
                onClick={() => setShowSettings(false)}
                style={{ position: "fixed", inset: 0, zIndex: 100 }}
              />
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                style={{
                  position: "absolute", right: 0, top: "calc(100% + 8px)", zIndex: 101,
                  background: "rgba(12, 8, 26, 0.97)",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: 12, padding: "12px 16px", minWidth: 230,
                  boxShadow: "0 8px 24px rgba(0,0,0,0.55)",
                }}
              >
                <div style={{ fontSize: 10, fontWeight: 700, color: "rgba(255,255,255,0.35)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 12 }}>
                  Settings
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
                  <div>
                    <div style={{ fontSize: 13, color: "#fff", fontWeight: 600 }}>Highlight Scoring Dice</div>
                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.38)", marginTop: 2 }}>Outline dice that can score</div>
                  </div>
                  <button
                    onClick={() => setHighlightScoringDice(h => !h)}
                    style={{
                      width: 40, height: 22, borderRadius: 11, flexShrink: 0,
                      background: highlightScoringDice ? "#10b981" : "rgba(255,255,255,0.15)",
                      border: "none", cursor: "pointer", position: "relative",
                      transition: "background 0.2s",
                    }}
                  >
                    <span style={{
                      position: "absolute", top: 3,
                      left: highlightScoringDice ? 21 : 3,
                      width: 16, height: 16, borderRadius: "50%",
                      background: "#fff", transition: "left 0.2s", display: "block",
                    }} />
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>

      {/* Scoreboards */}
      <div style={{ display: "flex", gap: 10, width: "100%" }}>
        <div style={{ flex: 1 }}>
          <ScoreBoard player={humanPlayer} isActive={!isAITurn && !isGameOver} label="You" color="#7c3aed" lastBanked={lastHumanBanked} />
        </div>
        <div style={{ flex: 1 }}>
          <ScoreBoard player={aiPlayer ?? game.player2} isActive={isAITurn && !isGameOver} label={aiName} color="#06b6d4" lastBanked={lastAiBanked} />
        </div>
      </div>

      {/* Active power-up status indicators */}
      {!isGameOver && (() => {
        const badges: { label: string; color: string }[] = [];
        if ((humanPlayer.barrierHp ?? 0) > 0)
          badges.push({ label: `🛡️ Barrier ${humanPlayer.barrierHp!.toLocaleString()} HP`, color: "#10b981" });
        if ((humanPlayer.momentumStacks ?? 0) > 0)
          badges.push({ label: `📈 ×${(1 + (humanPlayer.momentumStacks ?? 0) * 0.05).toFixed(2)} momentum`, color: "#f97316" });
        if (humanPlayer.exploitActive)
          badges.push({ label: "💀 Exploit armed", color: "#dc2626" });
        if (humanPlayer.chainLightningActive)
          badges.push({ label: "⚡ Chain Lightning ready", color: "#0ea5e9" });
        if (humanPlayer.gamblerActive)
          badges.push({ label: "🃏 Gambling next bank", color: "#f43f5e" });
        if (humanPlayer.overdriveActive)
          badges.push({ label: "🔥 Overdrive active", color: "#e11d48" });
        if (game.lastSkippedPlayerId === aiConfig?.playerId)
          badges.push({ label: `🧊 ${aiName} frozen — turn skipped!`, color: "#38bdf8" });
        if (badges.length === 0) return null;
        return (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center" }}>
            {badges.map(b => (
              <span key={b.label} style={{
                fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 6,
                background: `${b.color}18`, border: `1px solid ${b.color}44`, color: b.color,
              }}>{b.label}</span>
            ))}
          </div>
        );
      })()}

      {/* Placeholder AnimatePresence to satisfy JSX structure below — final round removed */}
      <AnimatePresence>
        {false && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 0 }} exit={{ opacity: 0 }}
          >
          </motion.div>
        )}
      </AnimatePresence>

      {/* Win screen */}
      <AnimatePresence>
        {isGameOver && winner && loser && (
          <motion.div
            initial={{ opacity: 0, scale: 0.88 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 22 }}
            style={{ width: "100%", textAlign: "center", background: "rgba(234,179,8,0.12)", border: "2px solid rgba(234,179,8,0.5)", borderRadius: 20, padding: "24px 20px" }}
          >
            <motion.div animate={{ rotate: [0, -10, 10, -6, 6, 0], scale: [1, 1.2, 1] }} transition={{ duration: 0.6, delay: 0.3 }} style={{ fontSize: 48, marginBottom: 8 }}>
              {winner.id === humanId ? "🏆" : "💀"}
            </motion.div>
            <div style={{ fontSize: 22, fontWeight: 900, color: winner.id === humanId ? "#fde047" : "#f87171", marginBottom: 4 }}>
              {winner.id === humanId ? "You Win!" : `${aiName} Wins!`}
            </div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", marginBottom: 16 }}>
              {winner.totalScore.toLocaleString()} – {loser.totalScore.toLocaleString()}
            </div>
            {onGameEnd && (
              <button
                onClick={() => callOnGameEnd(winner.id === humanId, getPlayer(game, humanId).hp)}
                style={{ padding: "9px 24px", background: "#7c3aed", color: "#fff", fontWeight: 700, fontSize: 14, border: "none", borderRadius: 10, cursor: "pointer" }}
              >
                {winner.id === humanId ? "Claim Victory →" : "Back to Map"}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Opponent (AI) dice area — always visible ── */}
      {aiConfig && aiPlayer && !isGameOver && (
        <motion.div
          animate={{ opacity: isAITurn ? 1 : 0.55, scale: isAITurn ? 1 : 0.97 }}
          transition={{ duration: 0.3 }}
          style={{ width: "100%", background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 16, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10 }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", fontWeight: 600 }}>
              {aiName}
            </span>
            {isAITurn && aiPlayer.turnPhase === "rolling" && (
              <motion.span
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ duration: 0.9, repeat: Infinity }}
                style={{ fontSize: 11, color: "#a78bfa" }}
              >
                thinking…
              </motion.span>
            )}
            {isAITurn && aiPlayer.turnPhase === "selecting" && (
              <motion.span
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ duration: 0.7, repeat: Infinity }}
                style={{ fontSize: 11, color: "#fde047" }}
              >
                selecting…
              </motion.span>
            )}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
            {aiPlayer.dice.map((die, index) => {
              const dieDef = getDieDef(die.tier, die.level);
              return (
                <div
                  key={die.id}
                  onMouseEnter={() => setHoveredInfo({ name: dieDef.name, description: dieDef.description, icon: die.tier === "standard" ? "🎲" : "", color: "#a78bfa" })}
                  onMouseLeave={() => setHoveredInfo(null)}
                >
                  <Die
                    die={die}
                    canSelect={false}
                    isBusting={isAITurn && aiPlayer.turnPhase === "busted"}
                    rollDelay={index * ROLL_STAGGER_MS}
                    onClick={() => {}}
                  />
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* ── Human dice area ── */}
      {!isGameOver && (
        <div style={{ position: "relative", width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 18, padding: "20px 16px", display: "flex", flexDirection: "column", gap: 14 }}>

          {/* Turn indicator */}
          <AnimatePresence mode="wait">
            <motion.div
              key={isAITurn ? "ai-turn" : "your-turn"}
              initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }}
              style={{ textAlign: "center", fontSize: 12, color: isAITurn ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.6)" }}
            >
              {isAITurn ? `${aiName}'s turn` : "Your turn"}
            </motion.div>
          </AnimatePresence>

          {/* Bust overlay */}
          <AnimatePresence>
            {isBusting && (
              <motion.div
                key={bustKey}
                initial={{ opacity: 0 }} animate={{ opacity: [0, 0.45, 0.45, 0] }} exit={{ opacity: 0 }}
                transition={{ duration: 0.6, times: [0, 0.2, 0.7, 1] }}
                style={{ position: "absolute", inset: 0, borderRadius: 18, background: "#ef4444", pointerEvents: "none", zIndex: 10 }}
              />
            )}
          </AnimatePresence>

          {/* Challenge constraint banner */}
          {challenge && (
            <div style={{
              textAlign: "center", fontSize: 11, fontWeight: 700,
              color: "#fb923c",
              background: "rgba(251,146,60,0.08)", border: "1px solid rgba(251,146,60,0.25)",
              borderRadius: 8, padding: "5px 12px",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
            }}>
              <span>{challenge.icon}</span>
              <span style={{ color: "#fff", opacity: 0.9 }}>{challenge.name}:</span>
              <span style={{ fontWeight: 400, opacity: 0.7 }}>{challenge.description}</span>
              {minRollsBeforeBank > 0 && humanPlayer.turnPhase === "selecting" && humanRollCount < minRollsBeforeBank && (
                <span style={{ color: "#fde047", marginLeft: 4 }}>
                  ({humanRollCount}/{minRollsBeforeBank} rolls)
                </span>
              )}
            </div>
          )}

          {/* Loaded-roll mode banner */}
          {humanPlayer.loadedRollActive && !isAITurn && (
            <motion.div
              initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
              style={{ textAlign: "center", fontSize: 12, fontWeight: 700, color: "#fb923c",
                background: "rgba(251,146,60,0.1)", border: "1px solid rgba(251,146,60,0.3)",
                borderRadius: 8, padding: "5px 12px" }}
            >
              🎯 Click any die to reroll it
            </motion.div>
          )}

          {/* Human dice */}
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 10, opacity: isAITurn ? 0.3 : 1, transition: "opacity 0.3s" }}>
            {humanPlayer.dice.map((die, index) => {
              const inLoadedRollMode = !!humanPlayer.loadedRollActive && !isAITurn &&
                humanPlayer.turnPhase === "selecting" && !die.isLocked;
              const dieDef = getDieDef(die.tier, die.level);
              return (
                <div
                  key={die.id}
                  onMouseEnter={() => setHoveredInfo({ name: dieDef.name, description: dieDef.description, icon: die.tier === "standard" ? "🎲" : "", color: "#7c3aed" })}
                  onMouseLeave={() => setHoveredInfo(null)}
                >
                  <Die
                    die={die}
                    canSelect={
                      inLoadedRollMode ||
                      (!isAITurn &&
                        humanPlayer.turnPhase === "selecting" &&
                        canDieScore(die, rolledDice) &&
                        !die.isLocked)
                    }
                    highlightScoring={highlightScoringDice}
                    isBusting={isBusting}
                    rollDelay={index * ROLL_STAGGER_MS}
                    onClick={() => inLoadedRollMode ? handleLoadedRoll(die.id) : handleSelect(die.id)}
                    onWildFacePick={
                      die.tier === "wild" &&
                      !isAITurn &&
                      humanPlayer.turnPhase === "selecting" &&
                      !die.isLocked &&
                      (die.wildUsesLeft === undefined || die.wildUsesLeft > 0)
                        ? (face) => handleSetWildFace(die.id, face)
                        : undefined
                    }
                  />
                </div>
              );
            })}
          </div>

          {/* Phase messages / scoring hints — fixed height so buttons don't shift */}
          <div style={{ minHeight: 48, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <AnimatePresence mode="wait">
            {isAITurn && (
              <motion.p key="ai-msg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                style={{ textAlign: "center", fontSize: 12, color: "rgba(255,255,255,0.25)", margin: 0 }}>
                Waiting for {aiName}…
              </motion.p>
            )}
            {!isAITurn && humanPlayer.turnPhase === "rolling" && (
              <motion.p key="roll-msg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                style={{ textAlign: "center", fontSize: 12, color: "rgba(255,255,255,0.35)", margin: 0 }}>
                Click Roll to start your turn
              </motion.p>
            )}
            {!isAITurn && humanPlayer.turnPhase === "selecting" && (
              <motion.div key="hints" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <ScoringHints rolledDice={rolledDice} selectedDice={selectedDice} turnScore={humanPlayer.turnScore} scoringUpgrades={humanPlayer.scoringUpgrades} />
              </motion.div>
            )}
            {isBusting && (
              <motion.p key="bust-msg" initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                transition={{ type: "spring", stiffness: 300 }}
                style={{ textAlign: "center", fontSize: 17, fontWeight: 700, color: "#f87171", margin: 0 }}>
                BUST! 💀
              </motion.p>
            )}
          </AnimatePresence>
          </div>
        </div>
      )}

      {/* Action buttons */}
      {!isGameOver && (
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", justifyContent: "center" }}>
          <motion.button
            onClick={handleRoll} disabled={!canRoll}
            whileHover={canRoll ? { scale: 1.04 } : undefined}
            whileTap={canRoll ? { scale: 0.95 } : undefined}
            style={{ padding: "11px 30px", background: canRoll ? "#7c3aed" : "rgba(255,255,255,0.07)", color: canRoll ? "#fff" : "rgba(255,255,255,0.2)", fontWeight: 700, fontSize: 15, border: "none", borderRadius: 11, cursor: canRoll ? "pointer" : "not-allowed", boxShadow: canRoll ? "0 4px 14px rgba(124,58,237,0.45)" : "none", transition: "background 0.2s, box-shadow 0.2s" }}
          >
            🎲 Roll
          </motion.button>
          <motion.button
            onClick={handleBank} disabled={!canBank}
            whileHover={canBank ? { scale: 1.04 } : undefined}
            whileTap={canBank ? { scale: 0.95 } : undefined}
            style={{ padding: "11px 30px", background: canBank ? "#059669" : "rgba(255,255,255,0.07)", color: canBank ? "#fff" : "rgba(255,255,255,0.2)", fontWeight: 700, fontSize: 15, border: "none", borderRadius: 11, cursor: canBank ? "pointer" : "not-allowed", boxShadow: canBank ? "0 4px 14px rgba(5,150,105,0.4)" : "none", transition: "background 0.2s, box-shadow 0.2s" }}
          >
            🏦 Bank
          </motion.button>

          {/* Active power-up buttons */}
          {humanPlayer.powerUps.map(pu => {
            const puDef = getPowerUpDef(pu);
            return (
              <div
                key={pu}
                onMouseEnter={() => setHoveredInfo({ name: puDef.name, description: puDef.description, icon: puDef.icon, color: puDef.color })}
                onMouseLeave={() => setHoveredInfo(null)}
              >
                <PowerUpButton
                  powerUp={pu}
                  used={false}
                  active={
                    (pu === "hot_streak" && humanPlayer.hotStreakActive) ||
                    (pu === "chain_lightning" && !!humanPlayer.chainLightningActive) ||
                    (pu === "exploit" && !!humanPlayer.exploitActive) ||
                    (pu === "gambler" && !!humanPlayer.gamblerActive) ||
                    (pu === "overdrive" && !!humanPlayer.overdriveActive) ||
                    (pu === "loaded_roll" && !!humanPlayer.loadedRollActive)
                  }
                  disabled={isAITurn || isGameOver}
                  onUse={() => handleUsePowerUp(pu)}
                />
              </div>
            );
          })}
          {/* "Used" ghosts for consumed power-ups */}
          {playerPowerUps
            .filter(pu => !humanPlayer.powerUps.includes(pu))
            .map(pu => {
              const puDef = getPowerUpDef(pu);
              return (
                <div
                  key={`used-${pu}`}
                  onMouseEnter={() => setHoveredInfo({ name: puDef.name, description: puDef.description, icon: puDef.icon, color: puDef.color })}
                  onMouseLeave={() => setHoveredInfo(null)}
                >
                  <PowerUpButton powerUp={pu} used={true} active={false} disabled={true} onUse={() => {}} />
                </div>
              );
            })}
        </div>
      )}

      {/* Hover description bar — outer div holds fixed height, inner card is absolute so it never shifts layout */}
      <div style={{ width: "100%", height: 62, position: "relative" }}>
        <AnimatePresence>
          {hoveredInfo && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.15 }}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "10px 14px",
                borderRadius: 12,
                background: `${hoveredInfo.color}14`,
                border: `1px solid ${hoveredInfo.color}30`,
                boxSizing: "border-box",
              }}
            >
              {hoveredInfo.icon && (
                <span style={{ fontSize: 18, flexShrink: 0 }}>{hoveredInfo.icon}</span>
              )}
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: hoveredInfo.color, marginBottom: 1 }}>
                  {hoveredInfo.name}
                </div>
                <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", lineHeight: 1.4 }}>
                  {hoveredInfo.description}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      </div>
      <ScoringReference upgrades={aiScoringUpgrades} label={`${aiName} Scoring`} />
    </div>
  );
}
